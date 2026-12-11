import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { handleSlugGet } from "@/app/(public)/[slug]/route";
import * as schema from "@/server/db/schema";
import { createAnalyticsService } from "@/server/services/analytics.service";
import { createLinkService } from "@/server/services/link.service";
import { createResolutionService } from "@/server/services/resolution.service";

async function setupEnv() {
  const client = createClient({ url: ":memory:" });
  await client.execute("PRAGMA foreign_keys = ON;");
  const db = drizzle(client, { schema });
  await migrate(db, {
    migrationsFolder: path.resolve(process.cwd(), "src/server/db/migrations"),
  });
  return {
    client,
    db,
    linkService: createLinkService(db),
    resolutionService: createResolutionService(db),
    analyticsService: createAnalyticsService(db),
  };
}

describe("InsideLink Phase 0 Fixes Regression Suite", () => {
  it("isolates overview subLinkId breakdowns per HUB instead of colliding shared button IDs", async () => {
    const { client, linkService, resolutionService, analyticsService } =
      await setupEnv();
    try {
      const hubA = await linkService.createLink({
        slug: "hub-alpha",
        title: "Alpha Project",
        type: "HUB",
        hubLinks: [
          {
            id: "demo",
            kind: "button",
            label: "Alpha Live",
            url: "https://example.com/alpha",
            icon: "globe",
            variant: "primary",
          },
        ],
      });

      const hubB = await linkService.createLink({
        slug: "hub-beta",
        title: "Beta Project",
        type: "HUB",
        hubLinks: [
          {
            id: "demo",
            kind: "button",
            label: "Beta Live",
            url: "https://example.com/beta",
            icon: "globe",
            variant: "primary",
          },
        ],
      });

      const now = new Date("2026-12-10T12:00:00.000Z");
      const headers = new Headers({
        "user-agent": "Mozilla/5.0 Chrome/135.0",
      });

      await resolutionService.recordClickEvent({
        linkId: hubA.id,
        subLinkId: "demo",
        headers,
        now,
      });
      await resolutionService.recordClickEvent({
        linkId: hubA.id,
        subLinkId: "demo",
        headers,
        now,
      });
      await resolutionService.recordClickEvent({
        linkId: hubB.id,
        subLinkId: "demo",
        headers,
        now,
      });

      const overview = await analyticsService.getAnalyticsSummary({
        linkId: "overview",
        range: "7d",
        now,
      });

      expect(overview?.subLinks).toHaveLength(2);
      expect(overview?.subLinks).toEqual([
        {
          subLinkId: "demo",
          linkId: hubA.id,
          linkTitle: "Alpha Project",
          label: "Alpha Project · Alpha Live",
          count: 2,
          percentage: 66.7,
        },
        {
          subLinkId: "demo",
          linkId: hubB.id,
          linkTitle: "Beta Project",
          label: "Beta Project · Beta Live",
          count: 1,
          percentage: 33.3,
        },
      ]);
    } finally {
      client.close();
    }
  });

  it("auto-appends newly created links via MAX(sortOrder) + 10 when sortOrder is omitted", async () => {
    const { client, linkService } = await setupEnv();
    try {
      const a = await linkService.createLink({
        slug: "auto-one",
        title: "One",
        destinationUrl: "https://example.com/1",
      });
      const b = await linkService.createLink({
        slug: "auto-two",
        title: "Two",
        destinationUrl: "https://example.com/2",
      });
      const c = await linkService.createLink({
        slug: "auto-three",
        title: "Three",
        destinationUrl: "https://example.com/3",
      });

      expect(a.sortOrder).toBe(10);
      expect(b.sortOrder).toBe(20);
      expect(c.sortOrder).toBe(30);
    } finally {
      client.close();
    }
  });

  it("detects ogMode changes in dry-run preview and rolls back backup restore transactionally on mid-import error", async () => {
    const { client, linkService } = await setupEnv();
    try {
      await linkService.createLink({
        slug: "existing-og-link",
        title: "Existing OG",
        type: "DIRECT",
        destinationUrl: "https://example.com/existing",
        ogMode: "auto",
      });

      const dryRun = await linkService.importLinksBackup({
        dryRun: true,
        conflictStrategy: "update",
        links: [
          {
            slug: "existing-og-link",
            title: "Existing OG",
            type: "DIRECT",
            destinationUrl: "https://example.com/existing",
            ogMode: "minimal",
          },
        ],
      });
      expect(dryRun.slugsPreview[0]?.overwrittenFields).toContain("ogMode");

      // Inject SQLite trigger that aborts only the second insert so transaction atomicity is proven.
      await client.execute(`
        CREATE TRIGGER fail_second_backup_insert
        BEFORE INSERT ON links
        WHEN NEW.slug = 'rollback-trigger'
        BEGIN
          SELECT RAISE(ABORT, 'simulated failure');
        END;
      `);

      await expect(
        linkService.importLinksBackup({
          dryRun: false,
          conflictStrategy: "update",
          links: [
            {
              slug: "existing-og-link",
              title: "Updated Before Abort",
              type: "DIRECT",
              destinationUrl: "https://example.com/existing",
              ogMode: "minimal",
            },
            {
              slug: "rollback-trigger",
              title: "Should Abort Transaction",
              type: "DIRECT",
              destinationUrl: "https://example.com/abort",
            },
          ],
        }),
      ).rejects.toThrow();

      // The first update must have been rolled back along with the failed insert.
      const intact = await linkService.getLinkBySlug("existing-og-link");
      expect(intact?.title).toBe("Existing OG");
      expect(intact?.ogMode).toBe("auto");
      expect(await linkService.getLinkBySlug("rollback-trigger")).toBeNull();
    } finally {
      client.close();
    }
  });

  it("serves HEAD /[slug] fast-path on HUB without body rendering or click tracking", async () => {
    const { client, linkService, resolutionService } = await setupEnv();
    try {
      const hub = await linkService.createLink({
        slug: "head-fast-hub",
        title: "Head Fast HUB",
        type: "HUB",
        hubLinks: [
          {
            id: "site",
            kind: "button",
            label: "Visit",
            url: "https://example.com",
            icon: "globe",
            variant: "primary",
          },
        ],
      });

      const headRes = await handleSlugGet(
        new Request("https://links.cristianarando.dev/head-fast-hub", {
          method: "HEAD",
          headers: { "user-agent": "Mozilla/5.0 Chrome/135.0" },
        }),
        "head-fast-hub",
        resolutionService,
      );

      expect(headRes.status).toBe(200);
      expect(headRes.headers.get("content-type")).toBe(
        "text/html; charset=utf-8",
      );
      expect(await headRes.text()).toBe("");
      expect((await linkService.getLinkById(hub.id))?.clicksCount).toBe(0);
    } finally {
      client.close();
    }
  });
});
