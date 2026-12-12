import {
  buildHomeSeoTitle,
  HOME_OG_PATH,
  SITE_BRAND_NAME,
} from "@/lib/seo-assets";
import { buildHomeJsonLd, serializeJsonLd } from "@/lib/seo-jsonld";
import React from "react";
import type { Metadata } from "next";
import { PublicLinkDirectory } from "@/components/public-links/public-link-directory";
import { AmbientParticlesCanvas } from "@/components/fx/ambient-particles-canvas";
import { CategorySlugSchema } from "@/lib/categories";
import { env, getCanonicalUrl } from "@/lib/env";
import { buildDirectoryBackgroundLayers } from "@/lib/hub-treatments";
import type { PublicSiteMetrics } from "@/lib/pro-widgets";
import { resolveThemeTokens, themeTokensToCssVars } from "@/lib/themes";
import type {
  PaginatedResult,
  PublicCategoryDTO,
  PublicLinkDTO,
} from "@/lib/types/link-dto";
import {
  analyticsService,
  categoryService,
  linkService,
} from "@/server/services";
import { getCachedSiteSettings } from "@/server/services/cached-site-settings";

export const dynamic = "force-dynamic";

const FALLBACK_DESCRIPTION =
  "Public directory of software projects, repositories, social profiles, and technical resources by Cristian Arando.";

async function getSafePublicCategories(): Promise<PublicCategoryDTO[]> {
  try {
    return await categoryService.listPublicCategories();
  } catch {
    return [];
  }
}

export async function generateMetadata({
  searchParams,
}: PublicLinksPageProps): Promise<Metadata> {
  const [resolvedParams, settings] = await Promise.all([
    searchParams,
    getCachedSiteSettings(),
  ]);
  const hasFilterParams = Boolean(
    readSingleParam(resolvedParams.q) ||
    readSingleParam(resolvedParams.category) ||
    readSingleParam(resolvedParams.kind) ||
    readSingleParam(resolvedParams.tag),
  );
  const homeTitle = buildHomeSeoTitle(settings.displayName);
  const description = settings.bio?.trim() || FALLBACK_DESCRIPTION;

  return {
    title: {
      absolute: homeTitle,
    },
    description,
    alternates: {
      canonical: "/",
    },
    robots: hasFilterParams
      ? { index: false, follow: true }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        },
    openGraph: {
      type: "website",
      locale: "en_US",
      url: "/",
      siteName: SITE_BRAND_NAME,
      title: homeTitle,
      description,
      images: [
        {
          url: HOME_OG_PATH,
          width: 1200,
          height: 630,
          type: "image/png",
          alt: homeTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: homeTitle,
      description,
      images: [{ url: HOME_OG_PATH, alt: homeTitle }],
    },
  };
}

export interface PublicLinksPageProps {
  searchParams: Promise<{
    q?: string | string[];
    category?: string | string[];
    kind?: string | string[];
    tag?: string | string[];
  }>;
}

function readSingleParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0]?.trim() ?? "";
  return typeof value === "string" ? value.trim() : "";
}

export default async function PublicLinksPage({
  searchParams,
}: PublicLinksPageProps) {
  const resolvedParams = await searchParams;
  const initialQuery = readSingleParam(resolvedParams.q);
  const rawCategory = readSingleParam(resolvedParams.category).toLowerCase();
  const rawKind = readSingleParam(resolvedParams.kind);
  const initialTag = readSingleParam(resolvedParams.tag);

  const normalizedKind =
    rawKind.toUpperCase() === "DIRECT" || rawKind.toUpperCase() === "HUB"
      ? rawKind.toUpperCase()
      : "";

  const parsedCategory = rawCategory
    ? CategorySlugSchema.safeParse(rawCategory)
    : null;
  const legacyKindAsCategory =
    !normalizedKind && rawKind
      ? CategorySlugSchema.safeParse(rawKind.toLowerCase())
      : null;

  const resolvedCategory: string | "all" = parsedCategory?.success
    ? parsedCategory.data
    : legacyKindAsCategory?.success
      ? legacyKindAsCategory.data
      : "all";

  const [siteSettings, publicCategories] = await Promise.all([
    getCachedSiteSettings(),
    getSafePublicCategories(),
  ]);

  const initialLimit = 50;

  const shouldComputeMetrics =
    siteSettings.proWidgets.metricTile.enabled &&
    siteSettings.proWidgets.metricTile.showLiveStats;

  const [initialPage, publicMetrics] = await Promise.all([
    linkService
      .listPublicLinks({
        limit: initialLimit,
        q: initialQuery || undefined,
        category: resolvedCategory !== "all" ? resolvedCategory : undefined,
        type: normalizedKind || undefined,
        tag: initialTag || undefined,
      })
      .catch(
        (): PaginatedResult<PublicLinkDTO> => ({
          items: [],
          nextCursor: null,
          hasNextPage: false,
        }),
      ),
    shouldComputeMetrics
      ? Promise.all([
          analyticsService.getAnalyticsSummary({
            linkId: "overview",
            range: "7d",
          }),
          linkService.listPublicLinks({ limit: 200 }),
        ])
          .then(([summary, allPublic]): PublicSiteMetrics | undefined => ({
            publicLinksCount: allPublic.items.length,
            hubCount: allPublic.items.filter((i) => i.type === "HUB").length,
            clicks7d: summary?.totalClicksInRange ?? 0,
            dailySeries7d: (summary?.dailySeries ?? [])
              .slice(-7)
              .map((d) => d.clicks),
          }))
          .catch(() => undefined)
      : Promise.resolve(undefined),
  ]);

  const portfolioUrl = env.NEXT_PUBLIC_PORTFOLIO_URL.replace(/\/+$/, "");
  const canonicalUrl = getCanonicalUrl();

  const jsonLd = buildHomeJsonLd({
    canonicalUrl,
    portfolioUrl,
    siteSettings,
    publicLinks: initialPage.items,
  });

  const tokens = siteSettings.resolvedTheme ?? resolveThemeTokens(siteSettings);
  const bgLayers = buildDirectoryBackgroundLayers(tokens);
  const cssVars = themeTokensToCssVars(tokens);

  return (
    <main
      data-surface-mode={tokens.isLight ? "light" : "dark"}
      data-card-style={tokens.cardStyle}
      data-bg-style={tokens.backgroundStyle}
      style={
        {
          ...cssVars,
          ...bgLayers.surfaceStyle,
          "--accent-hex": tokens.accentHex,
          "--accent-rgb": tokens.accentRgb,
          "--surface-bg": tokens.canvasHex,
          "--surface-card": tokens.cardHex,
          "--surface-elevated": tokens.elevatedHex,
          "--glow-alpha": String(tokens.glowAlpha),
          fontFamily: tokens.bodyFontStack,
          color: tokens.foregroundHex,
        } as React.CSSProperties
      }
      className="il-public-root relative min-h-screen overflow-x-clip"
    >
      {bgLayers.wallpaperStyle ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0"
          style={bgLayers.wallpaperStyle}
        />
      ) : null}
      {bgLayers.scrimStyle ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0"
          style={bgLayers.scrimStyle}
        />
      ) : null}
      {tokens.ambientParticles !== "none" ? (
        <AmbientParticlesCanvas
          mode={tokens.ambientParticles}
          accentRgb={tokens.accentRgb}
          accentHex={tokens.accentHex}
          isLight={tokens.isLight}
        />
      ) : null}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(jsonLd),
        }}
      />
      <div className="relative z-10 mx-auto max-w-6xl px-3 py-4 sm:py-8 sm:px-6 lg:px-8 lg:py-14">
        <PublicLinkDirectory
          initialPage={initialPage}
          publicCategories={publicCategories}
          siteSettings={siteSettings}
          publicMetrics={publicMetrics}
          initialQuery={initialQuery}
          initialCategory={resolvedCategory}
          initialKind={normalizedKind || rawKind}
          initialTag={initialTag}
        />
      </div>
    </main>
  );
}
