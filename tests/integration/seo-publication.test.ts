import { readFile } from "node:fs/promises";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { expect, it } from "vitest";
import { handleSlugGet } from "@/app/(public)/[slug]/route";
import { GET as legacyOgGet } from "@/app/api/v1/og/[id]/[revision]/image.png/route";
import { GET as homeOgGet } from "@/app/api/v1/og/home/image.png/route";
import manifest from "@/app/manifest";
import { generateMetadata as generateHomeMetadata } from "@/app/page";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { renderHubLandingHtml } from "@/components/hub/hub-landing-html";
import {
  HOME_OG_PATH,
  SEARCH_FAVICON,
  SITE_BRAND_NAME,
} from "@/lib/seo-assets";
import { buildHomeJsonLd } from "@/lib/seo-jsonld";
import type { PublicLinkDTO } from "@/lib/types/link-dto";
import * as schema from "@/server/db/schema";
import {
  buildOgPresentation,
  buildProtectedOgPresentation,
} from "@/server/og/presentation";
import { createCategoryService } from "@/server/services/category.service";
import { createLinkService } from "@/server/services/link.service";
import { createResolutionService } from "@/server/services/resolution.service";
import {
  buildDefaultSiteSettings,
  createSettingsService,
} from "@/server/services/settings.service";

it("allows only hardened card routes and keeps the legacy PNG URL retired", async () => {
  expect(robots().rules).toEqual([
    {
      userAgent: "*",
      allow: [
        "/",
        "/api/v1/og/home/image.png$",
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

  expect(buildProtectedOgPresentation().label).toBe("PROTECTED");
  expect(buildOgPresentation().label).toBe("DIRECTORY");

  const homeOgRes = await homeOgGet();
  expect(homeOgRes.status).toBe(200);
  expect(homeOgRes.headers.get("content-type")).toBe("image/png");
  expect(homeOgRes.headers.get("cache-control")).toContain("public");
  expect(homeOgRes.headers.get("cache-control")).toContain("s-maxage=3600");
  const homePng = Buffer.from(await homeOgRes.arrayBuffer());
  expect(homePng.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  expect([homePng.readUInt32BE(16), homePng.readUInt32BE(20)]).toEqual([
    1200, 630,
  ]);

  const webManifest = manifest();
  expect(webManifest.start_url).toBe("/");
  expect(webManifest.icons?.map((i) => i.src)).toEqual(
    expect.arrayContaining(["/apple-icon.png", "/icon.svg"]),
  );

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
    const linkSvc = createLinkService(db);
    const list = await linkSvc.listSitemapHubLinks(now);
    expect(list).toHaveLength(201);
    expect(
      list.every(
        ({ slug, updatedAt }) => slug.startsWith("hub-") && +updatedAt === +now,
      ),
    ).toBe(true);

    const resolutionSvc = createResolutionService(db);
    const settingsSvc = createSettingsService(db);
    const categorySvc = createCategoryService(db);

    for (const ua of [
      "Googlebot/2.1",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.1.1 Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)",
    ]) {
      const response = await handleSlugGet(
        new Request("https://preview.example.invalid/hub-1?utm_source=demo", {
          headers: { "User-Agent": ua },
        }),
        "hub-1",
        resolutionSvc,
        settingsSvc,
        categorySvc,
      );
      expect(response.status).toBe(200);
      expect(response.headers.get("x-robots-tag")).toBeNull();
      const html = await response.text();
      expect(html).toContain('class="hub-shell"');
      expect(html.match(/rel="canonical"/g)).toHaveLength(1);
      expect(html).toContain('href="https://links.cristianarando.dev/hub-1"');
      expect(html).toContain('rel="icon" href="/apple-icon.png"');
      expect(html).toContain('rel="apple-touch-icon" href="/apple-icon.png"');
      expect(html).toContain('property="og:image:type" content="image/png"');
      expect(html).toContain(
        "<title>Example HUB — Cristian Arando | InsideLink</title>",
      );
      expect(html).toContain('rel="noopener noreferrer me"');
      expect(html).toContain("cristianarando.dev");
      expect(html).toContain('type="application/ld+json"');
      expect(html).toContain("BreadcrumbList");
      expect(html).toContain('"WebPage"');
      expect(html).toContain("https://cristianarando.dev/#person");
    }
    expect((await linkSvc.getLinkById("hub-1"))?.clicksCount).toBe(0);

    const unlistedDto = await linkSvc.getLinkById("unlisted");
    const noindexDto = await linkSvc.getLinkById("noindex");
    for (const restrictedDto of [unlistedDto!, noindexDto!]) {
      const restrictedHtml = renderHubLandingHtml(restrictedDto, {
        categoryVisible: true,
      });
      expect(restrictedHtml).not.toContain('rel="canonical"');
      expect(restrictedHtml).not.toContain('type="application/ld+json"');
    }
  } finally {
    client.close();
  }
});

it("builds connected home JSON-LD entity graph and anti-cannibalization home metadata", async () => {
  const settings = buildDefaultSiteSettings();
  const publicLinks: PublicLinkDTO[] = [
    {
      slug: "kerr",
      shortUrl: "https://links.cristianarando.dev/kerr",
      type: "HUB",
      title: "Kerr Spacetime Workstation",
      description: "Relativistic visualization.",
      category: "project",
      tags: ["webgl"],
      icon: "activity",
      isPinned: true,
      sortOrder: 10,
      hasPin: false,
      isAgeRestricted: false,
      isScheduled: false,
      startsAt: null,
      theme: null,
    },
    {
      slug: "secret-vault",
      shortUrl: "https://links.cristianarando.dev/secret-vault",
      type: "HUB",
      title: "Secret Vault",
      description: "Protected.",
      category: "project",
      tags: [],
      icon: "lock",
      isPinned: false,
      sortOrder: 20,
      hasPin: true,
      isAgeRestricted: false,
      isScheduled: false,
      startsAt: null,
      theme: null,
    },
  ];

  const homeLd = buildHomeJsonLd({
    canonicalUrl: "https://links.cristianarando.dev",
    portfolioUrl: "https://cristianarando.dev",
    siteSettings: settings,
    publicLinks,
  });
  const graph = homeLd["@graph"];
  const websiteNode = graph.find((n) => n["@type"] === "WebSite") as
    | Record<string, unknown>
    | undefined;
  const personNode = graph.find((n) => n["@type"] === "Person") as
    | Record<string, unknown>
    | undefined;
  const pageNode = graph.find((n) => Array.isArray(n["@type"])) as
    | {
        "@type": string[];
        mainContentOfPage?: { itemListElement: Array<{ url: string }> };
      }
    | undefined;

  expect(websiteNode?.name).toBe(SITE_BRAND_NAME);
  expect(personNode?.["@id"]).toBe("https://cristianarando.dev/#person");
  expect(personNode?.sameAs).toEqual(
    expect.arrayContaining([
      "https://cristianarando.dev",
      "https://links.cristianarando.dev",
    ]),
  );
  expect(pageNode?.["@type"]).toEqual(["ProfilePage", "CollectionPage"]);
  expect(pageNode?.mainContentOfPage?.itemListElement).toHaveLength(1);
  expect(pageNode?.mainContentOfPage?.itemListElement[0]?.url).toBe(
    "https://links.cristianarando.dev/kerr",
  );

  const unfilteredMeta = await generateHomeMetadata({
    searchParams: Promise.resolve({}),
  });
  expect(unfilteredMeta.title).toEqual({
    absolute: expect.stringContaining(
      "— Official Links & Projects | InsideLink",
    ),
  });
  expect(unfilteredMeta.openGraph?.locale).toBe("en_US");
  expect(unfilteredMeta.openGraph?.siteName).toBe(SITE_BRAND_NAME);
  expect(
    (unfilteredMeta.openGraph?.images as Array<{ url: string }>)?.[0]?.url,
  ).toBe(HOME_OG_PATH);
  expect(unfilteredMeta.robots).toMatchObject({ index: true, follow: true });

  const filteredMeta = await generateHomeMetadata({
    searchParams: Promise.resolve({ q: "test" }),
  });
  expect(filteredMeta.robots).toEqual({ index: false, follow: true });
});
