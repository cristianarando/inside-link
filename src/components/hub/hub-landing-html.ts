import { isPubliclyDiscoverable } from "@/lib/publication-policy";
import type { ResolvedThemeTokens } from "@/lib/themes";
import type { LinkDTO } from "@/lib/types/link-dto";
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
  previewMode?: boolean;
}

export function renderHubLandingHtml(
  link: LinkDTO,
  options: HubLandingRenderOptions,
): string {
  const indexable =
    !options.previewMode &&
    isPubliclyDiscoverable(link, options.categoryVisible);
  const canonical = indexable
    ? `<link rel="canonical" href="${escapeHtml(link.shortUrl)}" />`
    : "";
  return renderHubDocumentHtml(link, {
    ...options,
    indexable,
    extraHeadHtml: `${canonical}${renderOgMetaTags(link, indexable)}`,
  });
}
