import { hubBackground, heroOverlay } from "@/lib/hub-treatments";
import { formatCategoryFallbackLabel } from "@/lib/categories";
import {
  isHubSectionVisible,
  resolveEffectiveHeroComposition,
  resolveHubLayout,
  resolveHubPreset,
} from "@/lib/hub-appearance";
import {
  themeTokensToInlineStyle,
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

type HubDocumentLink = Pick<
  LinkDTO,
  | "slug"
  | "shortUrl"
  | "title"
  | "description"
  | "category"
  | "tags"
  | "hubLinks"
  | "theme"
  | "hubAppearance"
  | "hasPin"
  | "isPublic"
  | "isNoindex"
>;

/** Client- and server-safe canonical HTML document renderer for compact HUB shortlink cards. */
export function renderHubDocumentHtml(
  link: HubDocumentLink,
  options: HubDocumentRenderOptions = {},
): string {
  const tokens = options.themeTokens ?? resolveThemeTokens(null, link.theme);

  const categoryLabel =
    options.categoryLabel || formatCategoryFallbackLabel(link.category);
  const appearance = link.hubAppearance ?? null;
  const layoutMode = resolveHubLayout(appearance);
  const preset = resolveHubPreset(appearance, link.category);
  const heroComposition = resolveEffectiveHeroComposition(appearance, preset);
  const vis = appearance?.sectionVisibility ?? {};

  const ambient = isValidHexColor(appearance?.secondaryAccentHex)
    ? appearance.secondaryAccentHex
    : tokens.accentHex;
  const background = hubBackground(
    appearance?.backgroundStyle ?? preset.defaultBackgroundStyle,
  );
  const overlay =
    heroOverlay[appearance?.overlayGradient ?? preset.defaultOverlayGradient];
  const cssVars = escapeHtml(
    `${themeTokensToInlineStyle(tokens)};--il-btn-primary:${tokens.accentHex};--il-btn-primary-text:${tokens.accentTextHex};--il-btn-primary-hover:${tokens.accentHoverHex};--il-ambient:${ambient};--il-background:${background};--il-overlay:${overlay}`,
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

  const extraBlocks: HubLinkItem[] = [];
  const showTechStack = isHubSectionVisible(vis, "techStack");

  for (const block of allBlocks) {
    const kind = block.kind ?? "button";
    if (kind === "button") {
      actionButtons.push(block);
    } else if (kind === "github-repo") {
      if (isHubSectionVisible(vis, "repo")) actionButtons.push(block);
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

  const actionClusterHtml = renderActionClusterHtml(actionButtons);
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
  <main class="hub-shell" data-hub-slug="${slug}" data-short-url="${shortUrl}" data-hub-layout="${layoutMode}" data-hub-preset="${escapeHtml(preset.id)}" data-hero-frame="${preset.heroFrameChrome}" data-hero-composition="${escapeHtml(heroComposition)}">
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
