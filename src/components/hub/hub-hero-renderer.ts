import {
  getCoverAspectCssValue,
  getCoverPositionCssValue,
  HUB_COVER_SUB_LINK_ID,
  isSafeEditorialImageUrl,
  type HubAppearance,
} from "@/lib/hub-appearance";
import type { HubHeroComposition } from "@/lib/hub-presets";
import { escapeHtml } from "./hub-html-utils";
import { renderHeroArtworkSvg } from "./hero-artworks";
import { renderHubIconSvg } from "./hub-icon-svg";

function isSafeHttpUrl(url: string | null | undefined): url is string {
  return typeof url === "string" && /^https?:\/\//i.test(url);
}

function referrerAttrForUrl(url: string): string {
  return /^https:\/\//i.test(url.trim()) ? ' referrerpolicy="no-referrer"' : "";
}

export interface HeroRenderOptions {
  appearance: HubAppearance | null | undefined;
  composition: HubHeroComposition;
  linkTitle: string;
  slug: string;
}

export function renderHubHeroStageHtml(opts: HeroRenderOptions): string {
  const { appearance, composition, linkTitle, slug } = opts;
  if (composition === "minimal") return "";

  const targetUrl = isSafeHttpUrl(appearance?.coverTargetUrl)
    ? appearance!.coverTargetUrl!
    : null;

  const hasCoverImg = isSafeEditorialImageUrl(appearance?.coverImageUrl);
  const shouldRenderArtwork =
    Boolean(appearance?.heroArtwork) &&
    (composition !== "framed" || !hasCoverImg);

  let mediaInnerHtml = "";

  if (shouldRenderArtwork && appearance?.heroArtwork) {
    const svg = renderHeroArtworkSvg(appearance.heroArtwork, {
      animated: Boolean(appearance.heroAnimated),
      compact: true,
      slice: true,
      uid: `hub-${slug}`,
    });
    mediaInnerHtml = `<div class="hero-media-wrap is-conceptual">${svg}</div>`;
  } else if (hasCoverImg) {
    const coverUrl = appearance!.coverImageUrl!.trim();
    const altText = appearance?.coverAlt?.trim() || `${linkTitle} preview`;
    const positionCss = getCoverPositionCssValue(appearance?.coverPosition);
    const fitClass =
      appearance?.coverFit === "contain" ? "fit-contain" : "fit-cover";

    mediaInnerHtml = `<div class="hero-media-wrap is-framed ${fitClass}" style="aspect-ratio:${getCoverAspectCssValue(appearance?.coverAspectRatio)}">
      <img class="cover-img" src="${escapeHtml(coverUrl)}" alt="${escapeHtml(altText)}" style="object-position:${escapeHtml(positionCss)}" loading="eager" decoding="async" fetchpriority="high"${referrerAttrForUrl(coverUrl)} data-fallback-img />
      <div class="cover-fallback" data-img-fallback hidden>
        ${renderHubIconSvg("image", "fallback-icon", 20)}
        <span>Preview unavailable</span>
      </div>
    </div>`;
  }

  if (!mediaInnerHtml) return "";

  const wrappedStage = targetUrl
    ? `<div class="hero-stage">
        <a class="cover-link" href="${escapeHtml(targetUrl)}" data-sub-link-id="${HUB_COVER_SUB_LINK_ID}" target="_blank" rel="noopener noreferrer" aria-label="Open ${escapeHtml(linkTitle)}">
          ${mediaInnerHtml}
        </a>
      </div>`
    : `<div class="hero-stage">
        ${mediaInnerHtml}
      </div>`;

  return wrappedStage;
}
