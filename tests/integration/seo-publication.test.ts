import { readFile } from "node:fs/promises";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { expect, it } from "vitest";
import { handleSlugGet } from "@/app/(public)/[slug]/route";
import { GET as legacyOgGet } from "@/app/api/v1/og/[id]/[revision]/image.png/route";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { SEARCH_FAVICON } from "@/lib/seo-assets";
import * as schema from "@/server/db/schema";
import { createCategoryService } from "@/server/services/category.service";
import { createLinkService } from "@/server/services/link.service";
import { createResolutionService } from "@/server/services/resolution.service";
import { createSettingsService } from "@/server/services/settings.service";

it("allows only hardened card routes and keeps the legacy PNG URL retired", async () => {
  expect(robots().rules).toEqual([
    {
      userAgent: "*",
      allow: [
        "/",
        "/api/v1/og/default/image.png$",
        "/api/v1/og/protected/image.png$",
        "/api/v1/og/published/*/image.png$",
      ],
      disallow: ["/admin", "/admin/", "/login", "/api/"],
    },
  ]);
  const old = legacyOgGet();
  expect(old.status).toBe(404);
  expect(old.headers.get("cache-control")).toBe("private, no-store");
  expect(await old.text()).toBe("");
  const png = await readFile(
    new URL("../../src/app/apple-icon.png", import.meta.url),
  );
  expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([180, 180]);
  expect(SEARCH_FAVICON.sizes).toBe("180x180");
  expect((await sitemap())[0]?.lastModified).toBeUndefined();
});

it("lists all eligible canonical HUBs past the old cutoff, and never lists nonpublic states", async () => {
  const client = createClient({ url: ":memory:" });
  try {
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder: "src/server/db/migrations" });
    const now = new Date("2026-12-01T00:00:00Z");
    const base = {
      type: "HUB",
      title: "Example HUB",
      isPublic: true,
      createdAt: now,
      updatedAt: now,
    } as const;
    for (let i = 0; i <= 200; i += 20) {
      const count = Math.min(20, 201 - i);
      await db.insert(schema.links).values(
        Array.from({ length: count }, (_, j) => ({
          ...base,
          id: `hub-${i + j}`,
          slug: `hub-${i + j}`,
        })),
      );
    }
    await db.insert(schema.links).values([
      {
        ...base,
        id: "future",
        slug: "future",
        startsAt: new Date(now.getTime() + 1),
      },
      { ...base, id: "expired", slug: "expired", expiresAt: now },
      { ...base, id: "unlisted", slug: "unlisted", isPublic: false },
      { ...base, id: "noindex", slug: "noindex", isNoindex: true },
      { ...base, id: "paused", slug: "paused", isActive: false },
      { ...base, id: "capped", slug: "capped", maxClicks: 1, clicksCount: 1 },
      { ...base, id: "cloaked", slug: "cloaked", isCloaked: true },
      {
        ...base,
        id: "protected",
        slug: "protected",
        passwordHash: "fixture-only",
      },
      { ...base, id: "orphan", slug: "orphan", category: "not-in-catalog" },
      {
        ...base,
        id: "direct",
        slug: "direct",
        type: "DIRECT",
        destinationUrl: "https://example.com/destination",
      },
    ]);
    const list = await createLinkService(db).listSitemapHubLinks(now);
    expect(list).toHaveLength(201);
    expect(
      list.every(
        ({ slug, updatedAt }) => slug.startsWith("hub-") && +updatedAt === +now,
      ),
    ).toBe(true);

    const response = await handleSlugGet(
      new Request("https://preview.example.invalid/hub-1?utm_source=demo", {
        headers: { "User-Agent": "Googlebot/2.1" },
      }),
      "hub-1",
      createResolutionService(db),
      createSettingsService(db),
      createCategoryService(db),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("x-robots-tag")).toBeNull();
    const html = await response.text();
    expect(html.match(/rel="canonical"/g)).toHaveLength(1);
    expect(html).toContain('href="https://links.cristianarando.dev/hub-1"');
    expect(html).toContain('rel="icon" href="/apple-icon.png"');
  } finally {
    client.close();
  }
});
