import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { handlePortfolioSyncPost } from "@/app/api/v1/links/sync-preview/route";
import * as schema from "@/server/db/schema";
import { createLinkService } from "@/server/services/link.service";
import {
  createPortfolioSyncService,
  fetchSafePortfolioManifest,
  PortfolioSyncError,
} from "@/server/services/portfolio-sync.service";

const publicLookup = async () => [{ address: "93.184.216.34", family: 4 }];
const privateLookup = async () => [{ address: "127.0.0.1", family: 4 }];

const SAMPLE_MANIFEST = {
  version: "1.0",
  generatedAt: "2026-11-30T00:00:00.000Z",
  canonicalOrigin: "https://cristianarando.dev",
  items: [
    {
      id: "crowdsafe-physics",
      slug: "crowdsafe",
      locale: "en",
      kind: "project",
      linkType: "HUB",
      title: "CrowdSafe Physics",
      description: "Pedestrian dynamics and evacuation research studio.",
      canonicalUrl: "https://cristianarando.dev/en/projects/crowdsafe-physics/",
      repoUrl: "https://github.com/cristianarando/crowdsafe-physics",
      focusNote: "Python, FastAPI, NumPy, WebSockets.",
      category: "project",
      tags: ["python", "simulation"],
      icon: "users",
      isPublic: true,
    },
    {
      id: "onelink-saas",
      slug: "onelink",
      locale: "en",
      kind: "project",
      linkType: "HUB",
      title: "OneLink SaaS",
      description: "High-concurrency creator links platform.",
      canonicalUrl: "https://cristianarando.dev/en/projects/onelink-saas/",
      repoUrl: "https://github.com/cristianarando/onelink-saas",
      demoUrl: "https://onelink-saas.vercel.app/",
      category: "project",
      tags: ["saas", "architecture"],
      icon: "code-2",
      isPublic: true,
    },
  ],
};

describe("Portfolio Sync (SSRF + Diff) & Per-Slug Backup Diagnostics", () => {
  it("enforces owner-only auth and rejects SSRF / non-allowlisted / oversized manifests", async () => {
    const anonRes = await handlePortfolioSyncPost(
      new Request(
        "https://links.cristianarando.dev/api/v1/links/sync-preview",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ manifest: SAMPLE_MANIFEST }),
        },
      ),
    );
    expect(anonRes.status).toBe(401);

    await expect(
      fetchSafePortfolioManifest("http://cristianarando.dev/manifest.json", {
        lookupFn: publicLookup,
      }),
    ).rejects.toBeInstanceOf(PortfolioSyncError);

    await expect(
      fetchSafePortfolioManifest("https://evil.example.com/manifest.json", {
        lookupFn: publicLookup,
      }),
    ).rejects.toMatchObject({ code: "SSRF_BLOCKED" });

    await expect(
      fetchSafePortfolioManifest("https://cristianarando.dev/manifest.json", {
        lookupFn: privateLookup,
      }),
    ).rejects.toMatchObject({ code: "SSRF_BLOCKED" });

    // Oversized body check (>256 KB)
    await expect(
      fetchSafePortfolioManifest("https://cristianarando.dev/manifest.json", {
        lookupFn: publicLookup,
        fetchFn: async () =>
          new Response(new Uint8Array(300 * 1024), {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
      }),
    ).rejects.toMatchObject({ status: 413 });
  });

  it("computes diffs, applies only approved slugs, and preserves PINs, clicks, custom blocks, and absent links", async () => {
    const client = createClient({ url: ":memory:" });
    await client.execute("PRAGMA foreign_keys = ON;");
    const db = drizzle(client, { schema });
    await migrate(db, {
      migrationsFolder: path.resolve(process.cwd(), "src/server/db/migrations"),
    });

    const linkService = createLinkService(db);
    const syncService = createPortfolioSyncService(db, {
      lookupFn: publicLookup,
      fetchFn: async () =>
        new Response(JSON.stringify(SAMPLE_MANIFEST), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    });

    try {
      // Pre-create `crowdsafe` with PIN protection, manual custom block, clicks, and pinned state
      const existingCrowdsafe = await linkService.createLink({
        slug: "crowdsafe",
        title: "Old CrowdSafe Title",
        type: "HUB",
        category: "project",
        pin: "4321",
        isPinned: true,
        sortOrder: 40,
        hubLinks: [
          {
            id: "case-study",
            label: "Custom Existing Label",
            url: "https://cristianarando.dev/en/projects/crowdsafe-physics/",
            icon: "file-text",
            variant: "primary",
          },
          {
            id: "custom-paper",
            label: "Dataset Archive",
            url: "https://example.com/dataset",
            icon: "book-open",
            variant: "secondary",
          },
        ],
      });

      await linkService.createLink({
        slug: "unrelated-absent",
        title: "Keep Me",
        type: "DIRECT",
        destinationUrl: "https://example.com/keep",
      });

      // Preview sync
      const preview = await syncService.previewOrApplySync({
        manifestUrl: "https://cristianarando.dev/links-manifest.json",
        apply: false,
      });
      expect(preview.newCount).toBe(1); // onelink
      expect(preview.conflictCount).toBe(1); // crowdsafe

      // Apply ONLY `crowdsafe` (leaving `onelink` unapplied & `unrelated-absent` untouched)
      const applied = await syncService.previewOrApplySync({
        manifestUrl: "https://cristianarando.dev/links-manifest.json",
        apply: true,
        approvedSlugs: ["crowdsafe"],
      });
      expect(applied.appliedUpdatedCount).toBe(1);
      expect(applied.appliedCreatedCount).toBe(0);

      const refreshedCrowdsafe = await linkService.getLinkById(
        existingCrowdsafe.id,
      );
      expect(refreshedCrowdsafe?.title).toBe("CrowdSafe Physics");
      expect(refreshedCrowdsafe?.hasPin).toBe(true); // PIN preserved!
      expect(refreshedCrowdsafe?.isPinned).toBe(true);
      expect(refreshedCrowdsafe?.sortOrder).toBe(40);
      // Preserved custom block & existing `case-study` label
      expect(refreshedCrowdsafe?.hubLinks?.map((b) => b.id)).toContain(
        "custom-paper",
      );
      expect(
        refreshedCrowdsafe?.hubLinks?.find((b) => b.id === "case-study")?.label,
      ).toBe("Custom Existing Label");

      expect(await linkService.getLinkBySlug("onelink")).toBeNull();
      expect(
        await linkService.getLinkBySlug("unrelated-absent"),
      ).not.toBeNull();
    } finally {
      client.close();
    }
  });

  it("reports per-slug dry-run errors cleanly and warns overwrittenFields without touching PINs or clicks", async () => {
    const client = createClient({ url: ":memory:" });
    await client.execute("PRAGMA foreign_keys = ON;");
    const db = drizzle(client, { schema });
    await migrate(db, {
      migrationsFolder: path.resolve(process.cwd(), "src/server/db/migrations"),
    });
    const linkService = createLinkService(db);

    try {
      await linkService.createLink({
        slug: "existing-pin-link",
        title: "Original Title",
        type: "DIRECT",
        destinationUrl: "https://example.com/old",
        pin: "8888",
        category: "project",
      });

      const dryRunInvalid = await linkService.importLinksBackup({
        dryRun: true,
        conflictStrategy: "update",
        links: [
          {
            slug: "existing-pin-link",
            title: "Updated Title",
            type: "DIRECT",
            destinationUrl: "https://example.com/new",
            category: "writing",
          },
          {
            slug: "broken-hub",
            title: "Broken Repo URL",
            type: "HUB",
            category: "project",
            hubLinks: [
              {
                id: "source",
                kind: "github-repo",
                label: "Source",
                url: "https://github.com/cristianarando/Missing spaces repo",
                icon: "github",
                variant: "outline",
              },
            ],
          },
        ],
      });

      expect(dryRunInvalid.toUpdate).toBe(1);
      expect(dryRunInvalid.toError).toBe(1);
      expect(dryRunInvalid.slugsPreview[0]?.overwrittenFields).toEqual(
        expect.arrayContaining(["title", "destinationUrl", "category"]),
      );
      expect(dryRunInvalid.slugsPreview[1]?.operation).toBe("error");
      expect(dryRunInvalid.slugsPreview[1]?.errors?.length).toBeGreaterThan(0);

      // Clean update preserves existing PIN
      const cleanImport = await linkService.importLinksBackup({
        dryRun: false,
        conflictStrategy: "update",
        links: [
          {
            slug: "existing-pin-link",
            title: "Updated Title",
            type: "DIRECT",
            destinationUrl: "https://example.com/new",
            category: "writing",
          },
        ],
      });
      expect(cleanImport.updated).toBe(1);
      const after = await linkService.getLinkBySlug("existing-pin-link");
      expect(after?.title).toBe("Updated Title");
      expect(after?.category).toBe("writing");
      expect(after?.hasPin).toBe(true);
    } finally {
      client.close();
    }
  });

  it("round-trips hubAppearance and image blocks in backups and preserves manual cover overrides on manifest sync", async () => {
    const client = createClient({ url: ":memory:" });
    await client.execute("PRAGMA foreign_keys = ON;");
    const db = drizzle(client, { schema });
    await migrate(db, {
      migrationsFolder: path.resolve(process.cwd(), "src/server/db/migrations"),
    });
    const linkService = createLinkService(db);
    const syncService = createPortfolioSyncService(db);

    try {
      await linkService.createLink({
        slug: "kerr",
        title: "Kerr Workstation",
        type: "HUB",
        category: "project",
        isPublic: true,
        hubAppearance: {
          coverImageUrl: "/covers/kerr-spacetime-workstation.webp",
          coverAlt: "Manual cover override",
          eyebrow: "CUSTOM EYEBROW",
          coverFit: "cover",
          layout: "showcase",
        },
        hubLinks: [
          {
            id: "img-1",
            kind: "image",
            label: "Simulation View",
            imageUrl: "/covers/kerr-spacetime-workstation.webp",
            imageAlt: "Simulation screenshot",
          },
        ],
      });

      const exported = await linkService.exportLinksBackup();
      expect(exported.links[0]?.hubAppearance?.coverImageUrl).toBe(
        "/covers/kerr-spacetime-workstation.webp",
      );

      // Legacy backup item without `hubAppearance` imports cleanly
      const legacyRestore = await linkService.importLinksBackup({
        dryRun: false,
        conflictStrategy: "skip",
        links: [
          {
            slug: "legacy-direct",
            title: "Legacy Link",
            type: "DIRECT",
            destinationUrl: "https://example.com/legacy",
            category: "project",
          },
        ],
      });
      expect(legacyRestore.created).toBe(1);

      // Sync v1.1 manifest: creates new HUB cover when empty, preserves existing manual cover on /kerr, and rejects /src/assets/
      const syncResult = await syncService.previewOrApplySync({
        apply: true,
        approvedSlugs: ["kerr", "fresh-visual"],
        manifest: {
          version: "1.1",
          generatedAt: "2026-11-30T00:00:00.000Z",
          canonicalOrigin: "https://cristianarando.dev",
          items: [
            {
              id: "kerr",
              slug: "kerr",
              linkType: "HUB",
              title: "Kerr Spacetime Workstation",
              canonicalUrl:
                "https://cristianarando.dev/en/projects/kerr-spacetime-workstation/",
              coverImageUrl: "/covers/other-cover.webp",
              eyebrow: "SHOULD NOT OVERWRITE MANUAL COVER",
              category: "project",
            },
            {
              id: "fresh-visual",
              slug: "fresh-visual",
              linkType: "HUB",
              title: "Fresh Visual Project",
              canonicalUrl:
                "https://cristianarando.dev/en/projects/fresh-visual/",
              demoUrl: "https://demo.cristianarando.dev/",
              coverImageUrl: "/covers/onelink-saas.webp",
              coverAlt: "OneLink cover",
              eyebrow: "NEW VISUAL HUB",
              category: "project",
            },
          ],
        },
      });
      expect(syncResult.appliedUpdatedCount).toBe(1);
      expect(syncResult.appliedCreatedCount).toBe(1);

      const kerrAfter = await linkService.getLinkBySlug("kerr");
      expect(kerrAfter?.hubAppearance?.coverImageUrl).toBe(
        "/covers/kerr-spacetime-workstation.webp",
      );
      expect(kerrAfter?.hubAppearance?.eyebrow).toBe("CUSTOM EYEBROW");

      const freshAfter = await linkService.getLinkBySlug("fresh-visual");
      expect(freshAfter?.hubAppearance?.coverImageUrl).toBe(
        "/covers/onelink-saas.webp",
      );
      expect(freshAfter?.hubAppearance?.coverTargetUrl).toBe(
        "https://demo.cristianarando.dev/",
      );

      await expect(
        syncService.previewOrApplySync({
          apply: false,
          manifest: {
            version: "1.1",
            generatedAt: "2026-11-30T00:00:00.000Z",
            canonicalOrigin: "https://cristianarando.dev",
            items: [
              {
                id: "bad-astro-path",
                slug: "bad-astro-path",
                linkType: "HUB",
                title: "Bad Cover Path",
                canonicalUrl: "https://cristianarando.dev/en/projects/bad/",
                coverImageUrl: "/src/assets/images/projects/onelink.webp",
              },
            ],
          },
        }),
      ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    } finally {
      client.close();
    }
  });
});
