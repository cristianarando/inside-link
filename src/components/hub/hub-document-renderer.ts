import { formatCategoryFallbackLabel } from "@/lib/categories";
import {
  resolveEffectiveHeroComposition,
  resolveHubLayout,
  resolveHubPreset,
} from "@/lib/hub-appearance";
import {
  hexToRgbString,
  resolveThemeTokens,
  themeTokensToInlineStyle,
  type ResolvedThemeTokens,
} from "@/lib/themes";
import type { LinkDTO } from "@/lib/types/link-dto";
import type { HubLinkItem } from "@/lib/validations/link.schema";
import type { GitHubRepoPreview } from "@/server/services/github-repo.service";
import {
  buildUnifiedGalleryItems,
  isSafeHttpUrl,
  renderActionClusterHtml,
  renderGitHubRepoCardHtml,
  renderLightboxDialogHtml,
  renderRichExtraBlockHtml,
  renderScreenshotGallerySectionHtml,
  renderTechStackSectionHtml,
} from "./hub-blocks-renderer";
import { renderHubClientScript } from "./hub-client-script";
import { renderHubHeroStageHtml } from "./hub-hero-renderer";
import {
  escapeHtml,
  getPublicCanonicalBaseUrl,
  getPublicPortfolioBaseUrl,
} from "./hub-html-utils";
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

/** Client- and server-safe canonical HTML document renderer for HUB micro-landings and 1:1 Admin previews. */
export function renderHubDocumentHtml(
  link: LinkDTO,
  options: HubDocumentRenderOptions = {},
): string {
  const tokens = options.themeTokens ?? resolveThemeTokens(null, link.theme);
  const repoPreviews = options.repoPreviews ?? {};
  const categoryLabel =
    options.categoryLabel || formatCategoryFallbackLabel(link.category);
  const appearance = link.hubAppearance ?? null;
  const layoutMode = resolveHubLayout(appearance);
  const preset = resolveHubPreset(appearance, link.category);
  const heroComposition = resolveEffectiveHeroComposition(appearance, preset);
  const backgroundStyle =
    appearance?.backgroundStyle ?? preset.defaultBackgroundStyle;
  const vis = appearance?.sectionVisibility ?? {};

  const secondaryHex = appearance?.secondaryAccentHex?.trim() || null;
  const secondaryCssVars = secondaryHex
    ? `;--il-accent-2:${secondaryHex};--il-accent-2-rgb:${hexToRgbString(secondaryHex)}`
    : "";
  const cssVars = escapeHtml(
    themeTokensToInlineStyle(tokens) + secondaryCssVars,
  );

  const baseUrl = escapeHtml(getPublicPortfolioBaseUrl());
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
  const hasTechCards =
    (appearance?.techStack?.length ?? 0) > 0 && vis.techStack !== false;

  for (const block of allBlocks) {
    const kind = block.kind ?? "button";
    if (kind === "button") {
      actionButtons.push(block);
    } else if (kind === "github-repo") {
      repoBlocks.push(block);
    } else if (kind === "image") {
      // Unified inside buildUnifiedGalleryItems below.
    } else if (
      kind === "callout" &&
      hasTechCards &&
      (block.id === "overview" ||
        block.label.trim().toLowerCase() === "engineering focus")
    ) {
      // Replaced by structured Technology Cards so dashboard callout does not duplicate stack info.
    } else {
      extraBlocks.push(block);
    }
  }

  const heroHtml = renderHubHeroStageHtml({
    appearance,
    preset,
    composition: heroComposition,
    linkTitle: link.title,
    slug: link.slug,
  });

  const actionClusterHtml = renderActionClusterHtml(actionButtons);
  const repoHtml =
    vis.repo !== false
      ? repoBlocks
          .map((item) => renderGitHubRepoCardHtml(item, repoPreviews))
          .filter(Boolean)
          .join("\n")
      : "";
  const techStackHtml = renderTechStackSectionHtml(appearance);
  const extraHtml = extraBlocks
    .map((item) => renderRichExtraBlockHtml(item))
    .filter(Boolean)
    .join("\n");
  const galleryItems = buildUnifiedGalleryItems(appearance, allBlocks);
  const galleryHtml = renderScreenshotGallerySectionHtml(galleryItems);

  const showTags =
    vis.tags !== undefined ? vis.tags : !hasTechCards && link.tags.length > 0;
  const metadataLabel =
    link.category === "research" || link.category === "security"
      ? "Research Areas"
      : "Topics & Stack";
  const tagsHtml =
    showTags && link.tags.length > 0
      ? `<section class="meta-section" aria-label="${escapeHtml(metadataLabel)}">
          <div class="section-kicker-row">
            <span class="section-kicker">${escapeHtml(metadataLabel)}</span>
          </div>
          <div class="tags">${link.tags
            .map((tag) => `<span class="tag">#${escapeHtml(tag)}</span>`)
            .join("")}</div>
        </section>`
      : "";

  const footerHtml =
    vis.footer !== false
      ? `<footer class="hub-footer">
          <a href="${baseUrl}">Portfolio · cristianarando.dev</a>
          <a href="/">All links →</a>
        </footer>`
      : "";

  const stylesCss = renderHubStylesCss({
    preset,
    heroComposition,
    backgroundStyle,
    tokens,
    hasCustomEyebrow,
  });

  const headerBandClass =
    heroComposition === "split"
      ? "hub-header-band is-split"
      : heroComposition === "minimal" || !heroHtml
        ? "hub-header-band is-minimal"
        : "hub-header-band";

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
  <div class="canvas-substrate" aria-hidden="true"></div>
  <main class="hub-shell" data-hub-slug="${slug}" data-short-url="${shortUrl}" data-hub-layout="${layoutMode}" data-hub-preset="${escapeHtml(preset.id)}" data-hero-composition="${escapeHtml(heroComposition)}">
    <nav class="hub-topbar" aria-label="Directory navigation">
      <a class="topbar-back" href="/">← All links</a>
      <div class="slug-actions">
        <span class="slug-code">/${slug}</span>
        ${
          options.previewMode
            ? ""
            : '<button type="button" id="copy-hub-link" class="copy-btn" aria-label="Copy short link">Copy link</button>'
        }
      </div>
    </nav>

    <header class="${headerBandClass}">
      ${heroHtml}
      <div class="hero-copy-slot">
        <div class="eyebrow"><span class="eyebrow-pip" aria-hidden="true"></span><span>${escapeHtml(eyebrowText)}</span></div>
        <h1>${title}</h1>
        <p class="hub-lead">${description}</p>
        ${actionClusterHtml}
      </div>
    </header>

    ${repoHtml}
    ${techStackHtml}
    ${extraHtml ? `<section class="extra-blocks" aria-label="Technical details">${extraHtml}</section>` : ""}
    ${galleryHtml}
    ${tagsHtml}
    ${footerHtml}
  </main>
  ${renderLightboxDialogHtml()}
  ${renderHubClientScript({ previewMode: options.previewMode })}
</body>
</html>`;
}
