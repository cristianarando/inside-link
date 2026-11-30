import type { ResolvedThemeTokens } from "@/lib/themes";
import type { LinkDTO } from "@/lib/types/link-dto";
import type { GitHubRepoPreview } from "@/server/services/github-repo.service";
import { renderOgMetaTags } from "@/server/services/og-render.service";
import { isSafeHttpUrl } from "./hub-blocks-renderer";
import { renderHubDocumentHtml } from "./hub-document-renderer";

export { isSafeHttpUrl };

export interface HubLandingRenderOptions {
  themeTokens?: ResolvedThemeTokens;
  repoPreviews?: Record<string, GitHubRepoPreview>;
  categoryLabel?: string;
  previewMode?: boolean;
}

export function renderHubLandingHtml(
  link: LinkDTO,
  options: HubLandingRenderOptions = {},
): string {
  return renderHubDocumentHtml(link, {
    ...options,
    extraHeadHtml: renderOgMetaTags(link),
  });
}
