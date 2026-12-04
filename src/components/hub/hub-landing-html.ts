import type { ResolvedThemeTokens } from "@/lib/themes";
import type { LinkDTO } from "@/lib/types/link-dto";
import { renderOgMetaTags } from "@/server/services/og-render.service";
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
  return renderHubDocumentHtml(link, {
    ...options,
    extraHeadHtml: renderOgMetaTags(
      link,
      options.categoryVisible && !options.previewMode,
    ),
  });
}
