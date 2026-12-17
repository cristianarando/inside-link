import {
  buildHomeSeoTitle,
  HOME_OG_PATH,
  SITE_BRAND_NAME,
} from "@/lib/seo-assets";
import type {
  LinkDTO,
  PublicLinkDTO,
  SiteSettingsDTO,
} from "@/lib/types/link-dto";

const FALLBACK_SOCIAL_SAME_AS = [
  "https://github.com/cristianarando",
  "https://linkedin.com/in/cristianarando",
] as const;

const FALLBACK_HOME_DESCRIPTION =
  "Curated directory of full-stack software projects, interactive micro-landings, open-source repositories, and verified profiles by Cristian Arando.";

const FALLBACK_HUB_DESCRIPTION = "Official project links and resources.";

function stripTrailingSlashes(url: string): string {
  return url.replace(/\/+$/, "");
}

function toSafeHttpsUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function resolveAbsoluteUrl(
  rawUrl: string | null | undefined,
  baseUrl: string,
  fallbackPath: string,
): string {
  const candidate = rawUrl?.trim();
  if (!candidate) return `${baseUrl}${fallbackPath}`;
  if (candidate.startsWith("/") && !candidate.startsWith("//")) {
    return `${baseUrl}${candidate}`;
  }
  return toSafeHttpsUrl(candidate) ?? `${baseUrl}${fallbackPath}`;
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export interface HomeJsonLdInput {
  canonicalUrl: string;
  portfolioUrl: string;
  siteSettings: SiteSettingsDTO;
  publicLinks: readonly PublicLinkDTO[];
}

export function buildHomeJsonLd({
  canonicalUrl,
  portfolioUrl,
  siteSettings,
  publicLinks,
}: HomeJsonLdInput) {
  const cleanCanonical = stripTrailingSlashes(canonicalUrl);
  const cleanPortfolio = stripTrailingSlashes(portfolioUrl);
  const canonicalHost = (() => {
    try {
      return new URL(cleanCanonical).host;
    } catch {
      return "links.cristianarando.dev";
    }
  })();

  const displayName = siteSettings.displayName?.trim() || "Cristian Arando";
  const headline =
    siteSettings.headline?.trim() || "Software & Systems Engineer";
  const description = siteSettings.bio?.trim() || FALLBACK_HOME_DESCRIPTION;
  const websiteId = `${cleanCanonical}/#website`;
  const personId = `${cleanPortfolio}/#person`;
  const webpageId = `${cleanCanonical}/#webpage`;

  const socialSameAs = (siteSettings.socialLinks ?? [])
    .map((item) => toSafeHttpsUrl(item.url))
    .filter((url): url is string => url !== null);

  const sameAsSet = new Set<string>([
    cleanPortfolio,
    cleanCanonical,
    ...(socialSameAs.length > 0 ? socialSameAs : FALLBACK_SOCIAL_SAME_AS),
  ]);

  const itemListElement = publicLinks
    .filter(
      (item) =>
        !item.hasPin &&
        !item.isAgeRestricted &&
        !item.isScheduled &&
        !item.isNoindex &&
        !item.isCloaked,
    )
    .map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: item.shortUrl || `${cleanCanonical}/${item.slug}`,
      name: item.title,
    }));

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: SITE_BRAND_NAME,
        alternateName: [
          "InsideLink",
          `${displayName} — InsideLink`,
          canonicalHost,
        ],
        url: cleanCanonical,
        inLanguage: "en",
        publisher: { "@id": personId },
      },
      {
        "@type": "Person",
        "@id": personId,
        name: displayName,
        jobTitle: headline,
        url: cleanPortfolio,
        image: resolveAbsoluteUrl(
          siteSettings.avatarUrl,
          cleanCanonical,
          "/brand/author-avatar.png",
        ),
        sameAs: Array.from(sameAsSet),
      },
      {
        "@type": ["ProfilePage", "CollectionPage"],
        "@id": webpageId,
        url: cleanCanonical,
        name: buildHomeSeoTitle(displayName),
        description,
        inLanguage: "en",
        isPartOf: { "@id": websiteId },
        mainEntity: { "@id": personId },
        author: { "@id": personId },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: `${cleanCanonical}${HOME_OG_PATH}`,
          width: 1200,
          height: 630,
        },
        ...(itemListElement.length > 0
          ? {
              mainContentOfPage: {
                "@type": "ItemList",
                numberOfItems: itemListElement.length,
                itemListElement,
              },
            }
          : {}),
      },
    ],
  };
}

export interface HubJsonLdInput {
  canonicalUrl: string;
  portfolioUrl: string;
  link: LinkDTO;
  authorName?: string;
  ogImageUrl: string;
}

function isPortfolioOrGitHubHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === "github.com" ||
    host === "cristianarando.dev" ||
    host.endsWith(".cristianarando.dev")
  );
}

export function buildHubJsonLd({
  canonicalUrl,
  portfolioUrl,
  link,
  authorName,
  ogImageUrl,
}: HubJsonLdInput) {
  const cleanCanonical = stripTrailingSlashes(canonicalUrl);
  const cleanPortfolio = stripTrailingSlashes(portfolioUrl);
  const cleanAuthorName = authorName?.trim() || "Cristian Arando";
  const websiteId = `${cleanCanonical}/#website`;
  const personId = `${cleanPortfolio}/#person`;
  const pageUrl = link.shortUrl || `${cleanCanonical}/${link.slug}`;
  const description = link.description?.trim() || FALLBACK_HUB_DESCRIPTION;

  const sameAsSet = new Set<string>();
  for (const block of link.hubLinks ?? []) {
    const safeUrl = toSafeHttpsUrl(block.url);
    if (!safeUrl) continue;
    try {
      const host = new URL(safeUrl).hostname;
      if (isPortfolioOrGitHubHost(host) && safeUrl !== pageUrl) {
        sameAsSet.add(safeUrl);
      }
    } catch {
      // Ignore invalid URL
    }
  }
  const sameAs = Array.from(sameAsSet);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: SITE_BRAND_NAME,
        url: cleanCanonical,
      },
      {
        "@type": "Person",
        "@id": personId,
        name: cleanAuthorName,
        url: cleanPortfolio,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: SITE_BRAND_NAME,
            item: cleanCanonical,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: link.title,
            item: pageUrl,
          },
        ],
      },
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: link.title,
        description,
        inLanguage: "en",
        dateModified: link.updatedAt,
        isPartOf: { "@id": websiteId },
        author: { "@id": personId },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: ogImageUrl,
        },
        ...(link.tags.length > 0 ? { keywords: link.tags.join(", ") } : {}),
        mainEntity: {
          "@type": "CreativeWork",
          name: link.title,
          description,
          url: pageUrl,
          image: ogImageUrl,
          author: { "@id": personId },
          ...(sameAs.length > 0 ? { sameAs } : {}),
        },
      },
    ],
  };
}
