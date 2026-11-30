import {
  getCoverAspectCssValue,
  getCoverPositionCssValue,
  HUB_COVER_SUB_LINK_ID,
  isSafeEditorialImageUrl,
  type HubAppearance,
} from "@/lib/hub-appearance";
import type {
  HubHeroComposition,
  HubLayoutPresetDefinition,
  HubOverlayGradient,
} from "@/lib/hub-presets";
import { escapeHtml } from "./hub-html-utils";
import { renderHeroArtworkSvg } from "./hero-artworks";
import { renderHubIconSvg } from "./hub-icon-svg";

function isSafeHttpUrl(url: string | null | undefined): url is string {
  return typeof url === "string" && /^https?:\/\//i.test(url);
}

function referrerAttrForUrl(url: string): string {
  return /^https:\/\//i.test(url.trim()) ? ' referrerpolicy="no-referrer"' : "";
}

function renderChromeBarHtml(
  preset: HubLayoutPresetDefinition,
  slug: string,
  coverTargetUrl: string | null,
): string {
  if (preset.heroFrameChrome === "window") {
    let hostLabel = `links.cristianarando.dev/${slug}`;
    if (coverTargetUrl) {
      try {
        hostLabel = new URL(coverTargetUrl).host;
      } catch {
        // Keep short route label.
      }
    }
    return `<div class="hero-chrome-bar">
      <span class="window-dots" aria-hidden="true">
        <span class="window-dot"></span>
        <span class="window-dot"></span>
        <span class="window-dot"></span>
      </span>
      <span>${escapeHtml(hostLabel)}</span>
      <span class="chrome-status-pill"><span class="chrome-status-dot"></span>LIVE ARCHITECTURE</span>
    </div>`;
  }

  if (preset.heroFrameChrome === "lab") {
    return `<div class="hero-chrome-bar">
      <span>${escapeHtml(preset.figureCodePrefix)} · LABORATORY VIEWPORT</span>
      <span class="chrome-status-pill"><span class="chrome-status-dot"></span>SIMULATION MODEL</span>
    </div>`;
  }

  if (preset.heroFrameChrome === "schematic") {
    return `<div class="hero-chrome-bar">
      <span>${escapeHtml(preset.figureCodePrefix)} · /${escapeHtml(slug)}</span>
      <span class="chrome-status-pill"><span class="chrome-status-dot"></span>ACTIVE TOPOLOGY</span>
    </div>`;
  }

  return "";
}

export interface HeroRenderOptions {
  appearance: HubAppearance | null | undefined;
  preset: HubLayoutPresetDefinition;
  composition: HubHeroComposition;
  linkTitle: string;
  slug: string;
}

export function renderHubHeroStageHtml(opts: HeroRenderOptions): string {
  const { appearance, preset, composition, linkTitle, slug } = opts;
  if (composition === "minimal") return "";

  const targetUrl = isSafeHttpUrl(appearance?.coverTargetUrl)
    ? appearance!.coverTargetUrl!
    : null;
  const overlayMode: HubOverlayGradient =
    appearance?.overlayGradient ?? preset.defaultOverlayGradient;
  const overlayHtml =
    overlayMode !== "none"
      ? `<div class="hero-overlay overlay-${escapeHtml(overlayMode)}" aria-hidden="true"></div>`
      : "";

  const chromeClass = `chrome-${preset.heroFrameChrome}`;
  const chromeBarHtml = renderChromeBarHtml(preset, slug, targetUrl);

  const shouldRenderArtwork =
    Boolean(appearance?.heroArtwork) &&
    (composition === "conceptual" ||
      (composition === "split" && Boolean(appearance?.heroArtwork)) ||
      !isSafeEditorialImageUrl(appearance?.coverImageUrl));

  let mediaInnerHtml = "";

  if (shouldRenderArtwork && appearance?.heroArtwork) {
    const svg = renderHeroArtworkSvg(appearance.heroArtwork, {
      animated: Boolean(appearance.heroAnimated),
      uid: `hub-${slug}`,
    });
    const ratioStyle = appearance.coverAspectRatio
      ? `aspect-ratio:${escapeHtml(getCoverAspectCssValue(appearance.coverAspectRatio))}`
      : "";
    mediaInnerHtml = `<div class="hero-media-wrap is-conceptual"${ratioStyle ? ` style="${ratioStyle}"` : ""}>
      ${svg}
      ${overlayHtml}
    </div>`;
  } else if (isSafeEditorialImageUrl(appearance?.coverImageUrl)) {
    const coverUrl = appearance!.coverImageUrl!.trim();
    const altText = appearance?.coverAlt?.trim() || `${linkTitle} preview`;
    const ratioCss = getCoverAspectCssValue(appearance?.coverAspectRatio);
    const positionCss = getCoverPositionCssValue(appearance?.coverPosition);
    const fitClass =
      appearance?.coverFit === "contain" ? "fit-contain" : "fit-cover";

    mediaInnerHtml = `<div class="hero-media-wrap is-framed ${fitClass}" style="aspect-ratio:${escapeHtml(ratioCss)}">
      <img class="cover-img" src="${escapeHtml(coverUrl)}" alt="${escapeHtml(altText)}" style="object-position:${escapeHtml(positionCss)}" loading="eager" decoding="async" fetchpriority="high"${referrerAttrForUrl(coverUrl)} data-fallback-img />
      <div class="cover-fallback" data-img-fallback hidden>
        ${renderHubIconSvg("image", "fallback-icon", 22)}
        <span>Visual preview unavailable</span>
      </div>
      ${overlayHtml}
    </div>`;
  }

  if (!mediaInnerHtml) return "";

  const targetCueHtml = targetUrl
    ? `<span class="hero-target-cue" aria-hidden="true">Explore live ↗</span>`
    : "";

  const wrappedStage = targetUrl
    ? `<div class="hero-stage ${escapeHtml(chromeClass)}">
        ${chromeBarHtml}
        <a class="cover-link" href="${escapeHtml(targetUrl)}" data-sub-link-id="${HUB_COVER_SUB_LINK_ID}" target="_blank" rel="noopener noreferrer" aria-label="Open ${escapeHtml(linkTitle)}">
          ${mediaInnerHtml}
          ${targetCueHtml}
        </a>
      </div>`
    : `<div class="hero-stage ${escapeHtml(chromeClass)}">
        ${chromeBarHtml}
        ${mediaInnerHtml}
      </div>`;

  return `<div class="hero-visual-slot">${wrappedStage}</div>`;
}
