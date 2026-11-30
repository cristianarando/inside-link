import { formatCategoryFallbackLabel } from "@/lib/categories";
import {
  isHubSectionVisible,
  resolveEffectiveHeroComposition,
  resolveHubLayout,
  resolveHubPreset,
} from "@/lib/hub-appearance";
import {
  isThemePresetId,
  isValidHexColor,
  resolveThemeTokens,
  type ResolvedThemeTokens,
} from "@/lib/themes";
import type { LinkDTO } from "@/lib/types/link-dto";
import type { HubLinkItem } from "@/lib/validations/link.schema";
import type { GitHubRepoPreview } from "@/server/services/github-repo.service";
import {
  buildUnifiedGalleryItems,
  isSafeHttpUrl,
  renderActionClusterHtml,
  renderLightboxDialogHtml,
  renderRichExtraBlockHtml,
  renderScreenshotGallerySectionHtml,
  renderTechStackSectionHtml,
} from "./hub-blocks-renderer";
import { renderHubClientScript } from "./hub-client-script";
import { renderHubHeroStageHtml } from "./hub-hero-renderer";
import { escapeHtml, getPublicCanonicalBaseUrl } from "./hub-html-utils";
import { renderHubStylesCss } from "./hub-styles";

export { isSafeHttpUrl };

function getCanonicalHostLabel(): string {
  try {
    return new URL(getPublicCanonicalBaseUrl()).host;
  } catch {
    return "links.cristianarando.dev";
  }
}

export interface HubDocumentRenderOptions {
  themeTokens?: ResolvedThemeTokens;
  repoPreviews?: Record<string, GitHubRepoPreview>;
  categoryLabel?: string;
  previewMode?: boolean;
  extraHeadHtml?: string;
}

/** Client- and server-safe canonical HTML document renderer for compact HUB shortlink cards. */
export function renderHubDocumentHtml(
  link: LinkDTO,
  options: HubDocumentRenderOptions = {},
): string {
  const hasCustomTheme = Boolean(
    link.theme &&
    ((link.theme.preset === "custom" &&
      isValidHexColor(link.theme.accentHex)) ||
      (isThemePresetId(link.theme.preset) &&
        link.theme.preset !== "arctic-mono") ||
      (!link.theme.preset && isValidHexColor(link.theme.accentHex))),
  );
  const tokens = hasCustomTheme
    ? (options.themeTokens ?? resolveThemeTokens(null, link.theme))
    : undefined;

  const categoryLabel =
    options.categoryLabel || formatCategoryFallbackLabel(link.category);
  const appearance = link.hubAppearance ?? null;
  const layoutMode = resolveHubLayout(appearance);
  const preset = resolveHubPreset(appearance, link.category);
  const heroComposition = resolveEffectiveHeroComposition(appearance, preset);
  const vis = appearance?.sectionVisibility ?? {};

  const canvasHex = hasCustomTheme && tokens ? tokens.canvasHex : "#09090b";
  const btnPrimaryHex = hasCustomTheme && tokens ? tokens.accentHex : "#e4e4e7";
  const btnPrimaryTextHex =
    hasCustomTheme && tokens ? tokens.accentTextHex : "#18181b";
  const btnPrimaryHoverHex =
    hasCustomTheme && tokens ? tokens.accentHoverHex : "#f4f4f5";
  const cssVars = escapeHtml(
    `--il-canvas:${canvasHex};--il-btn-primary:${btnPrimaryHex};--il-btn-primary-text:${btnPrimaryTextHex};--il-btn-primary-hover:${btnPrimaryHoverHex}`,
  );

  const canonicalHost = escapeHtml(getCanonicalHostLabel());
  const shortUrl = escapeHtml(
    link.shortUrl || `${getPublicCanonicalBaseUrl()}/${link.slug}`,
  );
  const shouldNoindex =
    !link.isPublic || link.hasPin || Boolean(link.isNoindex);
  const robotsMetaTag = shouldNoindex
    ? '<meta name="robots" content="noindex, nofollow" />'
    : '<meta name="robots" content="index, follow" />';
  const title = escapeHtml(link.title);
  const description = escapeHtml(
    link.description || "Official project links and resources.",
  );
  const slug = escapeHtml(link.slug);

  const hasCustomEyebrow = Boolean(appearance?.eyebrow?.trim());
  const eyebrowText = hasCustomEyebrow
    ? appearance!.eyebrow!.trim()
    : `${categoryLabel} · HUB`;

  const allBlocks = link.hubLinks ?? [];
  const actionButtons: HubLinkItem[] = [];
  const repoBlocks: HubLinkItem[] = [];
  const extraBlocks: HubLinkItem[] = [];
  const showTechStack = isHubSectionVisible(vis, "techStack");

  for (const block of allBlocks) {
    const kind = block.kind ?? "button";
    if (kind === "button") {
      actionButtons.push(block);
    } else if (kind === "github-repo") {
      repoBlocks.push(block);
    } else if (kind === "image") {
      // Unified inside buildUnifiedGalleryItems when gallery visibility is enabled.
    } else if (kind === "callout") {
      if (
        showTechStack &&
        block.id !== "overview" &&
        block.label.trim().toLowerCase() !== "engineering focus"
      ) {
        extraBlocks.push(block);
      }
    } else {
      extraBlocks.push(block);
    }
  }

  const heroHtml = isHubSectionVisible(vis, "hero")
    ? renderHubHeroStageHtml({
        appearance,
        composition: heroComposition,
        linkTitle: link.title,
        slug: link.slug,
      })
    : "";

  const visibleRepos = isHubSectionVisible(vis, "repo") ? repoBlocks : [];
  const actionClusterHtml = renderActionClusterHtml(
    actionButtons,
    visibleRepos,
  );
  const techStackHtml = renderTechStackSectionHtml(appearance);
  const extraHtml = extraBlocks
    .map((item) => renderRichExtraBlockHtml(item))
    .filter(Boolean)
    .join("\n");
  const galleryItems = buildUnifiedGalleryItems(appearance, allBlocks);
  const galleryHtml = renderScreenshotGallerySectionHtml(galleryItems);

  const showTags = isHubSectionVisible(vis, "tags") && link.tags.length > 0;
  const tagsHtml = showTags
    ? `<section class="meta-section" aria-label="Topics">
        <div class="tags">${link.tags
          .map((tag) => `<span class="tag">#${escapeHtml(tag)}</span>`)
          .join("")}</div>
      </section>`
    : "";

  const footerHtml = isHubSectionVisible(vis, "footer")
    ? `<footer class="hub-footer">
        <a href="/">← All links</a>
        ${
          options.previewMode
            ? `<span class="slug-hint">/${slug}</span>`
            : '<button type="button" id="copy-hub-link" class="copy-btn" aria-label="Copy short link">Copy link</button>'
        }
      </footer>`
    : "";

  const stylesCss = renderHubStylesCss();

  return `<!DOCTYPE html>
<html lang="en" class="dark" style="${cssVars}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <link rel="icon" href="/brand/logo-qr.svg" type="image/svg+xml" />
  <title>${title} — ${canonicalHost}</title>
  <meta name="description" content="${description}" />
  ${robotsMetaTag}
  ${options.extraHeadHtml ?? ""}
  ${stylesCss}
</head>
<body>
  <main class="hub-shell" data-hub-slug="${slug}" data-short-url="${shortUrl}" data-hub-layout="${layoutMode}" data-hub-preset="${escapeHtml(preset.id)}" data-hero-composition="${escapeHtml(heroComposition)}">
    ${heroHtml}
    <div class="hub-copy">
      <div class="eyebrow">${escapeHtml(eyebrowText)}</div>
      <h1>${title}</h1>
      <p class="hub-lead">${description}</p>
    </div>
    ${actionClusterHtml}
    ${techStackHtml}
    ${extraHtml ? `<section class="extra-blocks" aria-label="Additional details">${extraHtml}</section>` : ""}
    ${galleryHtml}
    ${tagsHtml}
    ${footerHtml}
  </main>
  ${galleryItems.length > 0 ? renderLightboxDialogHtml() : ""}
  ${renderHubClientScript({ previewMode: options.previewMode })}
</body>
</html>`;
}
