import { isPubliclyDiscoverable } from "@/lib/publication-policy";
import { buildHubJsonLd, serializeJsonLd } from "@/lib/seo-jsonld";
import type { ResolvedThemeTokens } from "@/lib/themes";
import type { LinkDTO } from "@/lib/types/link-dto";
import {
  getCanonicalBaseUrl,
  getPortfolioBaseUrl,
  resolvePublicOg,
} from "@/server/og/presentation";
import {
  escapeHtml,
  renderOgMetaTags,
} from "@/server/services/og-render.service";
import { isSafeHttpUrl } from "./hub-blocks-renderer";
import { renderHubDocumentHtml } from "./hub-document-renderer";

export { isSafeHttpUrl };

export interface HubLandingRenderOptions {
  themeTokens?: ResolvedThemeTokens;
  categoryLabel?: string;
  categoryVisible: boolean;
  authorName?: string;
  previewMode?: boolean;
}

export function renderHubLandingHtml(
  link: LinkDTO,
  options: HubLandingRenderOptions,
): string {
  const indexable =
    !options.previewMode &&
    isPubliclyDiscoverable(link, options.categoryVisible);
  const canonicalBaseUrl = getCanonicalBaseUrl();
  const portfolioUrl = getPortfolioBaseUrl();
  const canonical = indexable
    ? `<link rel="canonical" href="${escapeHtml(link.shortUrl)}" />`
    : "";
  const jsonLdScript = indexable
    ? `<script type="application/ld+json">${serializeJsonLd(
        buildHubJsonLd({
          canonicalUrl: canonicalBaseUrl,
          portfolioUrl,
          link,
          authorName: options.authorName,
          ogImageUrl: resolvePublicOg(link, true).image.url,
        }),
      )}</script>`
    : "";
  return renderHubDocumentHtml(link, {
    ...options,
    authorName: options.authorName,
    portfolioUrl,
    indexable,
    extraHeadHtml: `${canonical}${renderOgMetaTags(link, indexable)}${jsonLdScript}`,
  });
}
