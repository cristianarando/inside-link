import { describe, expect, it } from "vitest";
import {
  allowsRichPreview,
  isPublicDirectoryVisible,
  isPubliclyDiscoverable,
} from "@/lib/publication-policy";
import { buildHomeJsonLd } from "@/lib/seo-jsonld";
import type { LinkDTO, PublicLinkDTO } from "@/lib/types/link-dto";
import type { AppDatabase } from "@/server/services/link-errors";
import { renderOpenGraphHtml } from "@/server/services/og-render.service";
import {
  getCachedPublicSiteMetrics,
  invalidatePublicMetricsCache,
  PUBLIC_METRICS_CACHE_TAG,
  setCachedPublicSiteMetrics,
} from "@/server/services/public-visibility";
import { buildDefaultSiteSettings } from "@/server/services/settings.service";

function makeLinkDto(overrides: Partial<LinkDTO> = {}): LinkDTO {
  return {
    id: "01J00000000000000000000001",
    slug: "public-resource",
    shortUrl: "https://links.cristianarando.dev/public-resource",
    type: "DIRECT",
    destinationUrl: "https://example.com/secret-target",
    redirectStatus: 307,
    forwardQueryParams: false,
    hubLinks: null,
    title: "Public Resource",
    description: "Verified public engineering resource.",
    ogImageUrl: null,
    ogMode: "auto",
    category: "project",
    tags: ["architecture"],
    icon: "link",
    isActive: true,
    isPublic: true,
    isPinned: false,
    sortOrder: 10,
    isNoindex: false,
    hasPin: false,
    isAgeRestricted: false,
    isScheduled: false,
    startsAt: null,
    isExpired: false,
    expiresAt: null,
    expiredRedirectUrl: null,
    maxClicks: null,
    clicksCount: 0,
    isCloaked: false,
    theme: null,
    hubAppearance: null,
    routingRules: [],
    healthStatus: null,
    healthStatusCode: null,
    healthLatencyMs: null,
    healthCheckedAt: null,
    createdAt: "2026-10-01T00:00:00.000Z",
    updatedAt: "2026-10-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("Centralized Visibility Policy & Public Metrics Cache (Unit)", () => {
  it("enforces every visibility predicate in isPublicDirectoryVisible, isPubliclyDiscoverable, and allowsRichPreview", () => {
    const base = makeLinkDto();
    expect(isPublicDirectoryVisible(base, true)).toBe(true);
    expect(isPubliclyDiscoverable(base, true)).toBe(true);
    expect(allowsRichPreview(base, true)).toBe(true);

    // Hidden category
    expect(isPublicDirectoryVisible(base, false)).toBe(false);
    expect(isPubliclyDiscoverable(base, false)).toBe(false);

    // Private / unlisted, paused, expired fail both directory and discoverable tiers
    expect(
      isPublicDirectoryVisible(makeLinkDto({ isPublic: false }), true),
    ).toBe(false);
    expect(isPubliclyDiscoverable(makeLinkDto({ isPublic: false }), true)).toBe(
      false,
    );
    expect(isPubliclyDiscoverable(makeLinkDto({ isActive: false }), true)).toBe(
      false,
    );
    expect(isPubliclyDiscoverable(makeLinkDto({ isExpired: true }), true)).toBe(
      false,
    );

    // Teaser/gated/hidden flags may appear as directory cards when isPublic=true,
    // but MUST fail isPubliclyDiscoverable (metrics, sitemap, rich OG, social bot redirect)
    for (const restricted of [
      makeLinkDto({ hasPin: true }),
      makeLinkDto({ isAgeRestricted: true }),
      makeLinkDto({ isScheduled: true }),
      makeLinkDto({ isNoindex: true }),
      makeLinkDto({ isCloaked: true }),
    ]) {
      expect(isPublicDirectoryVisible(restricted, true)).toBe(true);
      expect(isPubliclyDiscoverable(restricted, true)).toBe(false);
      expect(allowsRichPreview(restricted, true)).toBe(false);
    }

    // Minimal OG mode remains discoverable but suppresses rich card rendering
    const minimalOg = makeLinkDto({ ogMode: "minimal" });
    expect(isPubliclyDiscoverable(minimalOg, true)).toBe(true);
    expect(allowsRichPreview(minimalOg, true)).toBe(false);
  });

  it("never leaks destinationUrl or rich OG cards to social preview bots for 18+ age-restricted links", () => {
    const ageGated = makeLinkDto({
      slug: "mature-drop",
      destinationUrl: "https://private-vault.example.com/18plus-token-xyz",
      title: "Private 18+ Release",
      description: "Confidential mature description",
      isAgeRestricted: true,
    });

    const ogHtml = renderOpenGraphHtml(ageGated, true);
    expect(ogHtml).not.toContain("18plus-token-xyz");
    expect(ogHtml).not.toContain("private-vault.example.com");
    expect(ogHtml).not.toContain("/api/v1/og/published/");
    expect(ogHtml).not.toContain("Confidential mature description");
    expect(ogHtml).toContain("/api/v1/og/default/image.png");
  });

  it("excludes PIN, 18+, scheduled, noindex, and cloaked links from home JSON-LD ItemList", () => {
    const settings = buildDefaultSiteSettings();
    const baseItem: PublicLinkDTO = {
      slug: "clean-public",
      shortUrl: "https://links.cristianarando.dev/clean-public",
      type: "DIRECT",
      title: "Clean Public",
      description: null,
      category: "project",
      tags: [],
      icon: "link",
      isPinned: false,
      sortOrder: 10,
      hasPin: false,
      isAgeRestricted: false,
      isNoindex: false,
      isCloaked: false,
      isScheduled: false,
      startsAt: null,
      theme: null,
    };

    const jsonLd = buildHomeJsonLd({
      canonicalUrl: "https://links.cristianarando.dev",
      portfolioUrl: "https://cristianarando.dev",
      siteSettings: settings,
      publicLinks: [
        baseItem,
        { ...baseItem, slug: "pin-item", hasPin: true },
        { ...baseItem, slug: "age-item", isAgeRestricted: true },
        { ...baseItem, slug: "sched-item", isScheduled: true },
        { ...baseItem, slug: "noindex-item", isNoindex: true },
        { ...baseItem, slug: "cloaked-item", isCloaked: true },
      ],
    });

    const pageNode = jsonLd["@graph"].find((n) =>
      Array.isArray(n["@type"]),
    ) as {
      mainContentOfPage?: {
        numberOfItems: number;
        itemListElement: Array<{ url: string }>;
      };
    };

    expect(pageNode.mainContentOfPage?.numberOfItems).toBe(1);
    expect(pageNode.mainContentOfPage?.itemListElement).toEqual([
      expect.objectContaining({
        url: "https://links.cristianarando.dev/clean-public",
      }),
    ]);
  });

  it("isolates public metrics cache per DB instance, clones arrays defensively, and expires at exact boundaries", () => {
    const dbA = {} as unknown as AppDatabase;
    const dbB = {} as unknown as AppDatabase;

    setCachedPublicSiteMetrics(
      dbA,
      {
        publicLinksCount: 12,
        hubCount: 4,
        clicks7d: 25,
        dailySeries7d: [1, 2, 3, 4, 5, 5, 5],
      },
      1_000,
      5_000,
    );

    // Isolated per DB instance
    expect(getCachedPublicSiteMetrics(dbB, 1_500)).toBeNull();

    // Hit within [1000, 5000) and defensive copy against caller mutation
    const hit = getCachedPublicSiteMetrics(dbA, 2_500);
    expect(hit).toEqual({
      publicLinksCount: 12,
      hubCount: 4,
      clicks7d: 25,
      dailySeries7d: [1, 2, 3, 4, 5, 5, 5],
    });
    hit!.dailySeries7d[0] = 9999;
    expect(getCachedPublicSiteMetrics(dbA, 2_500)?.dailySeries7d[0]).toBe(1);

    // Backward timestamp misses safely
    expect(getCachedPublicSiteMetrics(dbA, 999)).toBeNull();

    // Re-populate and test exact validUntilMs boundary expiration
    setCachedPublicSiteMetrics(
      dbA,
      {
        publicLinksCount: 12,
        hubCount: 4,
        clicks7d: 25,
        dailySeries7d: [1, 2, 3, 4, 5, 5, 5],
      },
      1_000,
      5_000,
    );
    expect(getCachedPublicSiteMetrics(dbA, 4_999)).not.toBeNull();
    expect(getCachedPublicSiteMetrics(dbA, 5_000)).toBeNull();

    // Explicit invalidation evicts immediately
    setCachedPublicSiteMetrics(
      dbA,
      {
        publicLinksCount: 8,
        hubCount: 2,
        clicks7d: 10,
        dailySeries7d: [0, 0, 0, 0, 0, 5, 5],
      },
      5_000,
      9_000,
    );
    expect(PUBLIC_METRICS_CACHE_TAG).toBe("public-site-metrics");
    expect(() => invalidatePublicMetricsCache(dbA)).not.toThrow();
    expect(getCachedPublicSiteMetrics(dbA, 5_100)).toBeNull();
  });

  it("renders untruncated 1,000-link and 7d-click telemetry in ProWidgetsTopRow / MetricPresenceTile via SSR", async () => {
    const React = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { ProWidgetsTopRow } =
      await import("@/components/widgets/pro-widgets-dock");

    const baseSettings = buildDefaultSiteSettings();
    const settings = {
      ...baseSettings,
      proWidgets: {
        ...baseSettings.proWidgets,
        metricTile: {
          ...baseSettings.proWidgets.metricTile,
          enabled: true,
          showLiveStats: true,
        },
      },
    };

    const html = renderToStaticMarkup(
      React.createElement(ProWidgetsTopRow, {
        settings,
        publicMetrics: {
          publicLinksCount: 1000,
          hubCount: 250,
          clicks7d: 1420,
          dailySeries7d: [120, 180, 210, 190, 240, 230, 250],
        },
      }),
    );

    expect(html).toContain("1,420");
    expect(html).toContain("7d Clicks");
    expect(html).toContain(">1000<");
    expect(html).toContain("Active (250 HUB)");
    expect(html).toContain("<svg");
  });
});
