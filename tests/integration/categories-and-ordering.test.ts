import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { NextRequest } from "next/server";
import { ulid } from "ulidx";
import { describe, expect, it } from "vitest";

import { handleSlugGet } from "@/app/(public)/[slug]/route";
import {
  handleCreateCategoryPost,
  handleListCategoriesGet,
  type CategoryApiDeps,
} from "@/app/api/v1/categories/route";
import {
  handleDeleteCategory,
  handleUpdateCategoryPatch,
} from "@/app/api/v1/categories/[slug]/route";
import { handleReorderCategoriesPost } from "@/app/api/v1/categories/reorder/route";
import { handleReorderLinksPost } from "@/app/api/v1/links/reorder/route";
import { renderHubLandingHtml } from "@/components/hub/hub-landing-html";
import * as schema from "@/server/db/schema";
import { createCategoryService } from "@/server/services/category.service";
import {
  createLinkService,
  LinkServiceError,
} from "@/server/services/link.service";
import { createResolutionService } from "@/server/services/resolution.service";
import { createSettingsService } from "@/server/services/settings.service";

function makeAdminDeps(
  catService: ReturnType<typeof createCategoryService>,
): CategoryApiDeps {
  return {
    service: catService,
    checkAuth: async () => ({
      authorized: true as const,
      session: {
        user: {
          id: "owner_1",
          name: "Cristian Arando",
          email: "owner@example.com",
          emailVerified: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        session: {
          id: "sess_1",
          userId: "owner_1",
          token: "tok_1",
          expiresAt: new Date(Date.now() + 3600_000),
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      },
    }),
  };
}

function splitStatements(sqlFile: string): string[] {
  return sqlFile
    .split("--> statement-breakpoint")
    .map((s) => s.trim())
    .filter(Boolean);
}

describe("Editorial Categories, Non-Destructive 0004 Migration & Ordering", () => {
  it("migrates pre-0004 links with unknown categories without losing links, clicks, PINs, or HUB block IDs", async () => {
    const client = createClient({ url: ":memory:" });
    await client.execute("PRAGMA foreign_keys = ON;");

    try {
      const migrationsDir = path.resolve(
        process.cwd(),
        "src/server/db/migrations",
      );

      // Execute migrations 0000 -> 0003 manually before populating historical rows
      for (const file of [
        "0000_new_gwen_stacy.sql",
        "0001_link_og_mode.sql",
        "0002_analytics_pin_indexes.sql",
        "0003_pro_customization_and_routing.sql",
      ]) {
        const sqlText = fs.readFileSync(path.join(migrationsDir, file), "utf8");
        for (const stmt of splitStatements(sqlText)) {
          await client.execute(stmt);
        }
      }

      const now = Date.now();
      const idPinned = ulid();
      const idUnknown = ulid();
      await client.execute({
        sql: `INSERT INTO links (
          id, slug, type, destination_url, redirect_status, forward_query_params,
          hub_links_json, title, category, tags_json, icon,
          is_active, is_public, is_pinned, password_hash, clicks_count,
          is_cloaked, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          idPinned,
          "inside-link",
          "HUB",
          null,
          307,
          1,
          JSON.stringify([
            {
              id: "repo",
              label: "Repo",
              url: "https://github.com/cristianarando/inside-link",
              icon: "github",
              variant: "primary",
            },
          ]),
          "InsideLink",
          "project",
          "[]",
          "layers",
          1,
          1,
          1,
          "scrypt$salt$hash",
          42,
          0,
          now,
          now,
        ],
      });

      await client.execute({
        sql: `INSERT INTO links (
          id, slug, type, destination_url, redirect_status, forward_query_params,
          title, category, tags_json, icon,
          is_active, is_public, is_pinned, clicks_count,
          is_cloaked, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          idUnknown,
          "legacy-note",
          "DIRECT",
          "https://example.com/legacy",
          307,
          0,
          "Legacy Unknown Category Link",
          "legacy-custom",
          "[]",
          "link",
          1,
          1,
          0,
          7,
          0,
          now,
          now,
        ],
      });

      // Apply 0004 through 0008 additive migrations on top of pre-populated DB
      for (const file of [
        "0004_editorial_categories_and_ordering.sql",
        "0005_first_joshua_kane.sql",
        "0006_visual_studio_v3.sql",
        "0007_kinetic_slash_fx.sql",
        "0008_phase3_selective_features.sql",
      ]) {
        const sqlText = fs.readFileSync(path.join(migrationsDir, file), "utf8");
        for (const stmt of splitStatements(sqlText)) {
          await client.execute(stmt);
        }
      }

      const db = drizzle(client, { schema });
      const categoryService = createCategoryService(db);
      const linkService = createLinkService(db);

      const allCats = await categoryService.listCategories();
      const catSlugs = allCats.map((c) => c.slug);
      expect(catSlugs).toContain("project");
      expect(catSlugs).toContain("professional");
      expect(catSlugs).toContain("research");
      expect(catSlugs).toContain("security");
      expect(catSlugs).toContain("writing");
      expect(catSlugs).toContain("knowledge");
      expect(catSlugs).toContain("credentials");
      expect(catSlugs).toContain("legacy-custom");

      const insideRow = await linkService.findRowById(idPinned);
      const legacyRow = await linkService.findRowById(idUnknown);
      expect(insideRow?.clicksCount).toBe(42);
      expect(insideRow?.passwordHash).toBe("scrypt$salt$hash");
      expect(insideRow?.hubLinksJson).toContain('"id":"repo"');
      expect(insideRow?.hubAppearanceJson).toBeNull();
      expect(legacyRow?.category).toBe("legacy-custom");
      // Deterministic sort_order backfill puts previously pinned item ahead of unpinned
      expect(insideRow!.sortOrder).toBeLessThan(legacyRow!.sortOrder);
    } finally {
      client.close();
    }
  });

  it("enforces owner-only category CRUD, mandatory reassignment on delete, and hidden-category public isolation", async () => {
    const client = createClient({ url: ":memory:" });
    await client.execute("PRAGMA foreign_keys = ON;");
    const db = drizzle(client, { schema });
    await migrate(db, {
      migrationsFolder: path.resolve(process.cwd(), "src/server/db/migrations"),
    });

    const catService = createCategoryService(db);
    const linkService = createLinkService(db);
    const resService = createResolutionService(db);
    const settingsService = createSettingsService(db);
    const deps = makeAdminDeps(catService);

    try {
      // Anonymous request blocked (401)
      const anonRes = await handleListCategoriesGet(
        new NextRequest("https://links.cristianarando.dev/api/v1/categories"),
      );
      expect(anonRes.status).toBe(401);

      // Owner creates custom category
      const createRes = await handleCreateCategoryPost(
        new Request("https://links.cristianarando.dev/api/v1/categories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug: "case-studies",
            label: "Case Studies",
            icon: "file-text",
          }),
        }),
        deps,
      );
      expect(createRes.status).toBe(201);

      // Create public HUB link inside custom category
      const createdLink = await linkService.createLink({
        slug: "study-1",
        title: "Case Study #1",
        type: "HUB",
        category: "case-studies",
        isPublic: true,
        isActive: true,
        hubLinks: [
          {
            id: "read",
            label: "Read",
            url: "https://cristianarando.dev/en/projects/inside-link/",
            icon: "file-text",
            variant: "primary",
          },
        ],
      });

      // Unknown category rejected on link creation
      await expect(
        linkService.createLink({
          slug: "bad-cat-link",
          title: "Bad Category",
          type: "DIRECT",
          destinationUrl: "https://example.com",
          category: "non-existent-cat",
        }),
      ).rejects.toBeInstanceOf(LinkServiceError);

      // Delete non-empty category without reassignTo -> 409 CATEGORY_IN_USE
      const delConflict = await handleDeleteCategory(
        new Request(
          "https://links.cristianarando.dev/api/v1/categories/case-studies",
          { method: "DELETE" },
        ),
        "case-studies",
        deps,
      );
      expect(delConflict.status).toBe(409);

      // Delete historical system category -> 409 SYSTEM_CATEGORY_PROTECTED
      const delSystem = await handleDeleteCategory(
        new Request(
          "https://links.cristianarando.dev/api/v1/categories/project",
          {
            method: "DELETE",
          },
        ),
        "project",
        deps,
      );
      expect(delSystem.status).toBe(409);

      // Hide category -> public directory & sitemap omit link WITHOUT making link private or breaking /slug
      const hideRes = await handleUpdateCategoryPatch(
        new Request(
          "https://links.cristianarando.dev/api/v1/categories/case-studies",
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isVisible: false }),
          },
        ),
        "case-studies",
        deps,
      );
      expect(hideRes.status).toBe(200);

      const publicCats = await catService.listPublicCategories();
      expect(publicCats.map((c) => c.slug)).not.toContain("case-studies");

      const publicFiltered = await linkService.listPublicLinksPaginated({
        category: "case-studies",
      });
      expect(publicFiltered.items).toHaveLength(0);

      const sitemapRows = await linkService.listSitemapHubLinks();
      expect(sitemapRows.map((r) => r.slug)).not.toContain("study-1");

      // DB flag `isPublic` stays true and `/study-1` still resolves 200 OK
      const row = await linkService.findRowById(createdLink.id);
      expect(row?.isPublic).toBe(true);
      const directHit = await handleSlugGet(
        new Request("https://links.cristianarando.dev/study-1"),
        "study-1",
        resService,
        settingsService,
        catService,
      );
      expect(directHit.status).toBe(200);
      expect(directHit.headers.get("x-robots-tag")).toBe("noindex, nofollow");
      const hiddenHtml = await directHit.text();
      expect(hiddenHtml).toContain(
        '<meta name="robots" content="noindex, nofollow" />',
      );
      expect(hiddenHtml).not.toContain('<link rel="canonical"');
      expect(hiddenHtml).not.toContain("/api/v1/og/published/");
      expect(hiddenHtml).toContain("/api/v1/og/default/image.png");

      // Delete custom category WITH explicit `reassignTo: "writing"` moves link safely
      const delReassign = await handleDeleteCategory(
        new Request(
          "https://links.cristianarando.dev/api/v1/categories/case-studies",
          {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reassignTo: "writing" }),
          },
        ),
        "case-studies",
        deps,
      );
      expect(delReassign.status).toBe(200);
      const reassignedLink = await linkService.getLinkById(createdLink.id);
      expect(reassignedLink?.category).toBe("writing");

      // Reorder categories moves `writing` first (`sortOrder = 10`)
      const reorderRes = await handleReorderCategoriesPost(
        new Request(
          "https://links.cristianarando.dev/api/v1/categories/reorder",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderedSlugs: ["writing", "professional"] }),
          },
        ),
        deps,
      );
      expect(reorderRes.status).toBe(200);
      const reorderedCats = await catService.listPublicCategories();
      expect(reorderedCats[0]?.slug).toBe("writing");

      // Link editorial reorder API works cleanly & sitemap excludes noindex HUBs
      const l1 = await linkService.createLink({
        slug: "first-hub",
        title: "First HUB",
        type: "HUB",
        category: "project",
        isPublic: true,
        isNoindex: true,
        hubLinks: [
          {
            id: "cta",
            label: "Open",
            url: "https://cristianarando.dev",
            icon: "globe",
            variant: "primary",
          },
        ],
      });
      await handleReorderLinksPost(
        new Request("https://links.cristianarando.dev/api/v1/links/reorder", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderedIds: [l1.id, createdLink.id] }),
        }),
        {
          service: linkService,
          checkAuth: makeAdminDeps(catService).checkAuth,
        },
      );

      const orderedPage = await linkService.listLinksPaginated({ limit: 12 });
      expect(orderedPage.items[0]?.slug).toBe("first-hub");
      expect(orderedPage.items[1]?.slug).toBe("study-1");

      // Check SEO robots & canonical output in HUB HTML
      const noindexDto = await linkService.getLinkById(l1.id);
      const noindexHtml = renderHubLandingHtml(noindexDto!, {
        categoryVisible: true,
        categoryLabel: "Projects",
      });
      expect(noindexHtml).toContain(
        '<meta name="robots" content="noindex, nofollow" />',
      );
      expect(noindexHtml).not.toContain('<link rel="canonical"');
      expect(noindexHtml).toContain("Projects · HUB");

      const indexableDto = await linkService.getLinkById(createdLink.id);
      const indexableHtml = renderHubLandingHtml(indexableDto!, {
        categoryVisible: true,
        categoryLabel: "Writing",
      });
      expect(indexableHtml).toContain(
        '<meta name="robots" content="index, follow" />',
      );
      expect(indexableHtml).toContain(
        '<link rel="canonical" href="https://links.cristianarando.dev/study-1" />',
      );
      expect(indexableHtml).toContain("Writing · HUB");

      const finalSitemap = await linkService.listSitemapHubLinks();
      expect(finalSitemap.map((s) => s.slug)).toEqual(["study-1"]);

      // Verify `eq` import is clean
      const dbCatCheck = await db
        .select()
        .from(schema.categories)
        .where(eq(schema.categories.slug, "writing"));
      expect(dbCatCheck).toHaveLength(1);
    } finally {
      client.close();
    }
  });
});
