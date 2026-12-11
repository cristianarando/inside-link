import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { handleListPublicLinksGet } from "../../src/app/api/v1/links/public/route";
import type {
  PaginatedResult,
  PublicLinkDTO,
} from "../../src/lib/types/link-dto";
import * as schema from "../../src/server/db/schema";
import { createLinkService } from "../../src/server/services/link.service";
import { createSettingsService } from "../../src/server/services/settings.service";

async function setupEnv() {
  const client = createClient({ url: ":memory:" });
  await client.execute("PRAGMA foreign_keys = ON;");
  const db = drizzle(client, { schema });
  await migrate(db, {
    migrationsFolder: path.resolve(process.cwd(), "src/server/db/migrations"),
  });
  return {
    client,
    linkService: createLinkService(db),
    settingsService: createSettingsService(db),
  };
}

describe("Public Directory (/) & Private/Inactive Link Isolation", () => {
  it("returns only public, active, non-expired links without exposing private fields", async () => {
    const { client, linkService } = await setupEnv();
    try {
      await linkService.createLink({
        slug: "public-project",
        type: "DIRECT",
        destinationUrl: "https://github.com/Crisutf/public-repo",
        title: "Public Project",
        category: "project",
        isPublic: true,
        isActive: true,
      });

      await linkService.createLink({
        slug: "private-link",
        type: "DIRECT",
        destinationUrl: "https://docs.cristianarando.dev/secret",
        title: "Private Link",
        category: "project",
        isPublic: false,
        isActive: true,
      });

      await linkService.createLink({
        slug: "paused-link",
        type: "DIRECT",
        destinationUrl: "https://github.com/Crisutf/paused",
        title: "Paused Link",
        category: "project",
        isPublic: true,
        isActive: false,
      });

      await linkService.createLink({
        slug: "expired-link",
        type: "DIRECT",
        destinationUrl: "https://github.com/Crisutf/expired",
        title: "Expired Link",
        category: "project",
        isPublic: true,
        isActive: true,
        expiresAt: new Date(Date.now() - 60_000).toISOString(),
      });

      const res = await handleListPublicLinksGet(
        new Request(
          "https://cristianarando.dev/api/v1/links/public?category=project",
        ),
        linkService,
      );

      expect(res.status).toBe(200);
      const page = (await res.json()) as PaginatedResult<PublicLinkDTO>;
      expect(page.items).toHaveLength(1);
      expect(page.items[0]?.slug).toBe("public-project");

      // Ensure no sensitive administrative fields leak into the public JSON payload
      const rawJson = JSON.stringify(page.items[0]);
      expect(rawJson).not.toContain("passwordHash");
      expect(rawJson).not.toContain("maxClicks");
    } finally {
      client.close();
    }
  });

  it("exposes coverImageUrl on public project HUBs, redacts PIN-protected covers, and persists showProjectThumbnails", async () => {
    const { client, linkService, settingsService } = await setupEnv();
    try {
      await linkService.createLink({
        slug: "visual-proj",
        type: "HUB",
        title: "Visual Project",
        category: "project",
        isPublic: true,
        isActive: true,
        hubAppearance: {
          layoutPreset: "cinematic",
          heroArtwork: "kerr-black-hole",
          eyebrow: "ASTROPHYSICS / RELATIVITY",
          coverImageUrl: "/covers/kerr-spacetime-workstation.webp",
          coverAlt: "Project visual cover",
          coverTargetUrl: "https://secret-staging.example.com",
          coverFit: "contain",
        },
        hubLinks: [
          {
            id: "demo",
            label: "Open",
            url: "https://example.com",
            icon: "external-link",
            variant: "primary",
          },
        ],
      });

      await linkService.createLink({
        slug: "pin-visual-proj",
        type: "HUB",
        title: "Locked Visual Project",
        category: "project",
        isPublic: true,
        isActive: true,
        pin: "4321",
        hubAppearance: {
          layoutPreset: "scientific-research",
          heroArtwork: "crowdsafe-evacuation",
          eyebrow: "PRIVATE RESEARCH LAB",
          coverImageUrl: "/covers/onelink-saas.webp",
          coverAlt: "Private cover",
        },
        hubLinks: [
          {
            id: "demo",
            label: "Open",
            url: "https://example.com",
            icon: "external-link",
            variant: "primary",
          },
        ],
      });

      const res = await handleListPublicLinksGet(
        new Request(
          "https://links.cristianarando.dev/api/v1/links/public?category=project",
        ),
        linkService,
      );
      expect(res.status).toBe(200);
      const page = (await res.json()) as PaginatedResult<PublicLinkDTO>;

      const publicVisual = page.items.find((i) => i.slug === "visual-proj");
      const lockedVisual = page.items.find((i) => i.slug === "pin-visual-proj");

      expect(publicVisual?.coverImageUrl).toBe(
        "/covers/kerr-spacetime-workstation.webp",
      );
      expect(publicVisual?.coverFit).toBe("contain");
      expect(publicVisual?.heroArtwork).toBe("kerr-black-hole");
      expect(publicVisual?.eyebrow).toBe("ASTROPHYSICS / RELATIVITY");
      expect(publicVisual?.layoutPreset).toBe("cinematic");
      expect(JSON.stringify(publicVisual)).not.toContain(
        "secret-staging.example.com",
      );
      expect(lockedVisual?.coverImageUrl).toBeNull();
      expect(lockedVisual?.heroArtwork).toBeNull();
      expect(lockedVisual?.eyebrow).toBeNull();
      expect(lockedVisual?.layoutPreset).toBeNull();

      const updatedSettings = await settingsService.updateSiteSettings({
        showProjectThumbnails: false,
      });
      expect(updatedSettings.showProjectThumbnails).toBe(false);

      await linkService.createLink({
        slug: "framed-visual-proj",
        type: "HUB",
        title: "Framed Cover Project",
        category: "project",
        isPublic: true,
        isActive: true,
        hubAppearance: {
          heroComposition: "framed",
          heroArtwork: "kerr-black-hole",
          coverImageUrl: "/covers/my-portfolio.webp",
          coverAlt: "Framed portfolio preview",
        },
        hubLinks: [
          {
            id: "demo",
            label: "Open",
            url: "https://example.com",
            icon: "external-link",
            variant: "primary",
          },
        ],
      });

      await linkService.createLink({
        slug: "minimal-text-proj",
        type: "HUB",
        title: "Minimal Text Project",
        category: "project",
        isPublic: true,
        isActive: true,
        hubAppearance: {
          heroComposition: "minimal",
          heroArtwork: "kerr-black-hole",
          coverImageUrl: "/covers/my-portfolio.webp",
          coverAlt: "Hidden in minimal",
        },
        hubLinks: [
          {
            id: "demo",
            label: "Open",
            url: "https://example.com",
            icon: "external-link",
            variant: "primary",
          },
        ],
      });

      const compRes = await handleListPublicLinksGet(
        new Request(
          "https://links.cristianarando.dev/api/v1/links/public?category=project",
        ),
        linkService,
      );
      const compPage = (await compRes.json()) as PaginatedResult<PublicLinkDTO>;
      const framedItem = compPage.items.find(
        (i) => i.slug === "framed-visual-proj",
      );
      const minimalItem = compPage.items.find(
        (i) => i.slug === "minimal-text-proj",
      );
      expect(framedItem?.coverImageUrl).toBe("/covers/my-portfolio.webp");
      expect(framedItem?.heroArtwork).toBeNull();
      expect(minimalItem?.coverImageUrl).toBeNull();
      expect(minimalItem?.heroArtwork).toBeNull();
    } finally {
      client.close();
    }
  });

  it("filters public directory queries in SQL by type and tag", async () => {
    const { client, linkService } = await setupEnv();
    try {
      await linkService.createLink({
        slug: "hub-edge-router",
        type: "HUB",
        title: "Edge Router HUB",
        category: "project",
        tags: ["edge", "nextjs"],
        isPublic: true,
        isActive: true,
        hubLinks: [
          {
            id: "demo",
            label: "Open",
            url: "https://example.com",
            icon: "globe",
            variant: "primary",
          },
        ],
      });
      await linkService.createLink({
        slug: "direct-edge-guide",
        type: "DIRECT",
        destinationUrl: "https://example.com/edge",
        title: "Edge Guide",
        category: "project",
        tags: ["edge"],
        isPublic: true,
        isActive: true,
      });

      const hubOnlyRes = await handleListPublicLinksGet(
        new Request(
          "https://links.cristianarando.dev/api/v1/links/public?type=HUB&tag=edge",
        ),
        linkService,
      );
      expect(hubOnlyRes.status).toBe(200);
      const hubOnlyPage =
        (await hubOnlyRes.json()) as PaginatedResult<PublicLinkDTO>;
      expect(hubOnlyPage.items.map((i) => i.slug)).toEqual(["hub-edge-router"]);

      const directOnlyRes = await handleListPublicLinksGet(
        new Request(
          "https://links.cristianarando.dev/api/v1/links/public?kind=DIRECT&tag=edge",
        ),
        linkService,
      );
      expect(directOnlyRes.status).toBe(200);
      const directOnlyPage =
        (await directOnlyRes.json()) as PaginatedResult<PublicLinkDTO>;
      expect(directOnlyPage.items.map((i) => i.slug)).toEqual([
        "direct-edge-guide",
      ]);
    } finally {
      client.close();
    }
  });
});
