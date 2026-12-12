import { SEARCH_FAVICON_TAG } from "@/lib/seo-assets";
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
import {
  buildUnifiedGalleryItems,
  isSafeHttpUrl,
  renderActionClusterHtml,
  renderInlineImageBlocksHtml,
  renderLightboxDialogHtml,
  renderNoteReaderDialogHtml,
  renderRichExtraBlockHtml,
  renderScreenshotGallerySectionHtml,
  renderTechStackSectionHtml,
} from "./hub-blocks-renderer";
import { renderHubClientScript } from "./hub-client-script";
import { renderHubHeroStageHtml } from "./hub-hero-renderer";
import { escapeHtml, getPublicCanonicalBaseUrl } from "./hub-html-utils";
import { renderHubStylesCss } from "./hub-styles";

export { isSafeHttpUrl };

export interface HubDocumentRenderOptions {
  themeTokens?: ResolvedThemeTokens;
  categoryLabel?: string;
  authorName?: string;
  portfolioUrl?: string;
  previewMode?: boolean;
  extraHeadHtml?: string;
  indexable?: boolean;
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
    : tokens.ambientHex;
  const background = hubBackground(
    appearance?.backgroundStyle ?? preset.defaultBackgroundStyle,
  );
  const overlay =
    heroOverlay[appearance?.overlayGradient ?? preset.defaultOverlayGradient];
  const cssVars = escapeHtml(
    `${themeTokensToInlineStyle(tokens)};--il-btn-primary:${tokens.accentHex};--il-btn-primary-text:${tokens.accentTextHex};--il-btn-primary-hover:${tokens.accentHoverHex};--il-ambient:${ambient};--il-background:${background};--il-overlay:${overlay};--il-hub-max-width:${preset.desktopMaxWidthPx}px;--il-hub-gap:${Math.min(20, Math.max(10, Math.round(preset.sectionGapPx / 2.5)))}px`,
  );
  const rawPortfolioUrl = (
    options.portfolioUrl || "https://cristianarando.dev"
  ).replace(/\/+$/, "");
  const safePortfolioUrl = isSafeHttpUrl(rawPortfolioUrl)
    ? rawPortfolioUrl
    : "https://cristianarando.dev";
  const portfolioHost = (() => {
    try {
      return new URL(safePortfolioUrl).host;
    } catch {
      return "cristianarando.dev";
    }
  })();
  const authorName = escapeHtml(
    options.authorName?.trim() || "Cristian Arando",
  );
  const shortUrl = escapeHtml(
    link.shortUrl || `${getPublicCanonicalBaseUrl()}/${link.slug}`,
  );
  const shouldNoindex = options.previewMode || !options.indexable;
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
  const showRepo = isHubSectionVisible(vis, "repo");
  const hubChunks: string[] = [];
  let actionRun: HubLinkItem[] = [];
  let imageRun: HubLinkItem[] = [];
  let lightboxOffset = 0;

  const flushActions = () => {
    if (actionRun.length === 0) return;
    const html = renderActionClusterHtml(actionRun);
    if (html) hubChunks.push(html);
    actionRun = [];
  };

  const flushImages = () => {
    if (imageRun.length === 0) return;
    const rendered = renderInlineImageBlocksHtml(imageRun, lightboxOffset);
    if (rendered.html) {
      hubChunks.push(rendered.html);
      lightboxOffset += rendered.count;
    }
    imageRun = [];
  };

  for (const block of allBlocks) {
    const kind = block.kind ?? "button";
    if (kind === "button" || kind === "github-repo") {
      if (kind === "github-repo" && !showRepo) continue;
      flushImages();
      actionRun.push(block);
    } else if (kind === "image") {
      flushActions();
      imageRun.push(block);
    } else {
      flushActions();
      flushImages();
      const extraHtml = renderRichExtraBlockHtml(block);
      if (extraHtml) hubChunks.push(extraHtml);
    }
  }
  flushActions();
  flushImages();

  const blocksHtml = hubChunks.length
    ? `<div class="hub-blocks">${hubChunks.join("\n")}</div>`
    : "";

  const heroHtml = isHubSectionVisible(vis, "hero")
    ? renderHubHeroStageHtml({
        appearance,
        composition: heroComposition,
        linkTitle: link.title,
        slug: link.slug,
      })
    : "";

  const techStackHtml = renderTechStackSectionHtml(appearance);
  const galleryItems = buildUnifiedGalleryItems(appearance);
  const galleryHtml = renderScreenshotGallerySectionHtml(galleryItems, {
    title: appearance?.galleryTitle,
    startLightboxIndex: lightboxOffset,
  });
  const hasLightboxImages = lightboxOffset + galleryItems.length > 0;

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
        <div class="hub-footer-nav">
          <a href="/">← All links</a>
          <span class="hub-footer-sep" aria-hidden="true">·</span>
          <a href="${escapeHtml(safePortfolioUrl)}" rel="noopener noreferrer me">${escapeHtml(portfolioHost)}</a>
        </div>
        ${
          options.previewMode
            ? `<span class="slug-hint">/${slug}</span>`
            : '<button type="button" id="copy-hub-link" class="copy-btn" aria-label="Copy short link">Copy link</button>'
        }
      </footer>`
    : "";

  const stylesCss = renderHubStylesCss();

  const hasNoteBlocks = allBlocks.some(
    (block) => (block.kind ?? "button") === "note",
  );
  const hasRichGrid = Boolean(
    techStackHtml || galleryHtml || heroComposition === "split",
  );

  return `<!DOCTYPE html>
<html lang="en" class="dark" style="${cssVars}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  ${SEARCH_FAVICON_TAG}
  <title>${title} — ${authorName} | InsideLink</title>
  <meta name="description" content="${description}" />
  ${robotsMetaTag}
  ${options.extraHeadHtml ?? ""}
  ${stylesCss}
</head>
<body>
  <main class="hub-shell" data-hub-slug="${slug}" data-short-url="${shortUrl}" data-hub-layout="${layoutMode}" data-hub-preset="${escapeHtml(preset.id)}" data-hero-frame="${preset.heroFrameChrome}" data-hero-composition="${escapeHtml(heroComposition)}" data-has-rich-grid="${hasRichGrid ? "true" : "false"}">
    ${heroHtml}
    <div class="hub-copy">
      <div class="eyebrow">${escapeHtml(eyebrowText)}</div>
      <h1>${title}</h1>
      <p class="hub-lead">${description}</p>
    </div>
    ${blocksHtml}
    ${techStackHtml}
    ${galleryHtml}
    ${tagsHtml}
    ${footerHtml}
  </main>
  ${hasLightboxImages ? renderLightboxDialogHtml() : ""}
  ${hasNoteBlocks ? renderNoteReaderDialogHtml() : ""}
  ${renderHubClientScript({ previewMode: options.previewMode })}
</body>
</html>`;
}
