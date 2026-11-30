import {
  parseGitHubRepoUrl,
  parseSpotifyEmbed,
  parseYouTubeEmbed,
} from "@/lib/embed-parsers";
import {
  getCoverAspectCssValue,
  isHubSectionVisible,
  isSafeEditorialImageUrl,
  type HubAppearance,
  type HubCoverFit,
  type HubGalleryItem,
} from "@/lib/hub-appearance";
import type { HubLinkItem } from "@/lib/validations/link.schema";
import { escapeHtml } from "./hub-html-utils";
import { renderHubIconSvg } from "./hub-icon-svg";

export function isSafeHttpUrl(url: string | null | undefined): url is string {
  return typeof url === "string" && /^https?:\/\//i.test(url);
}

function referrerAttrForUrl(url: string): string {
  return /^https:\/\//i.test(url.trim()) ? ' referrerpolicy="no-referrer"' : "";
}

function resolveCompactRepoLabel(
  rawLabel: string,
  parsedFullName: string | null,
): string {
  const trimmed = rawLabel.trim();
  if (
    !trimmed ||
    /^(?:source(?:\s+code)?|github(?:\s+repo(?:sitory)?)?)$/i.test(trimmed) ||
    (parsedFullName && trimmed.toLowerCase() === parsedFullName.toLowerCase())
  ) {
    return "GitHub";
  }
  return trimmed;
}

export function renderActionClusterHtml(items: readonly HubLinkItem[]): string {
  const actions = items
    .filter((item) => isSafeHttpUrl(item.url))
    .map((item) => {
      const repo =
        item.kind === "github-repo" ? parseGitHubRepoUrl(item.url!) : null;
      const label =
        item.kind === "github-repo"
          ? resolveCompactRepoLabel(item.label, repo?.fullName ?? null)
          : item.label.trim();
      const variant = item.kind === "github-repo" ? "secondary" : item.variant;
      return `<a class="btn ${escapeHtml(variant)}" href="${escapeHtml(item.url!)}" data-sub-link-id="${escapeHtml(item.id)}" target="_blank" rel="noopener noreferrer"${repo ? ` aria-label="GitHub repository ${escapeHtml(repo.fullName)}"` : ""}>
      <span class="btn-label">${renderHubIconSvg(item.icon || (repo ? "github" : "link"), "hub-icon", 15)}
        <span class="btn-title">${escapeHtml(label)}${item.sublabel ? `<small>${escapeHtml(item.sublabel)}</small>` : ""}</span>
      </span><span class="arrow" aria-hidden="true">↗</span></a>`;
    });
  return actions.length
    ? `<div class="cta-cluster">${actions.join("\n")}</div>`
    : "";
}

export function renderTechStackSectionHtml(
  appearance: HubAppearance | null | undefined,
): string {
  const items = appearance?.techStack ?? [];
  if (
    items.length === 0 ||
    !isHubSectionVisible(appearance?.sectionVisibility, "techStack")
  ) {
    return "";
  }

  const cards = items
    .map(
      (tech) => `<div class="tech-card">
        <span class="tech-icon-box" aria-hidden="true">
          ${renderHubIconSvg(tech.icon || "cpu", "hub-icon", 15)}
        </span>
        <div class="tech-copy">
          <div class="tech-name">${escapeHtml(tech.name)}</div>
          <div class="tech-role">${escapeHtml(tech.role)}</div>
        </div>
      </div>`,
    )
    .join("\n");

  return `<section class="hub-section" aria-labelledby="hub-stack-heading">
    <div class="section-kicker-row">
      <span id="hub-stack-heading" class="section-kicker">Architecture &amp; Stack</span>
    </div>
    <div class="tech-grid">
      ${cards}
    </div>
  </section>`;
}

export interface UnifiedGalleryCard {
  id: string;
  imageUrl: string;
  imageAlt: string;
  label: string;
  caption: string | null;
  fit: HubCoverFit;
  aspectRatio: string;
  externalUrl: string | null;
  subLinkId: string | null;
}

export function buildUnifiedGalleryItems(
  appearance: HubAppearance | null | undefined,
  hubLinks: readonly HubLinkItem[],
): UnifiedGalleryCard[] {
  if (!isHubSectionVisible(appearance?.sectionVisibility, "gallery")) {
    return [];
  }

  const result: UnifiedGalleryCard[] = [];
  const seenUrls = new Set<string>();

  for (const item of (appearance?.gallery ?? []) as HubGalleryItem[]) {
    if (!isSafeEditorialImageUrl(item.imageUrl)) continue;
    const cleanUrl = item.imageUrl.trim();
    if (seenUrls.has(cleanUrl)) continue;
    seenUrls.add(cleanUrl);
    result.push({
      id: item.id,
      imageUrl: cleanUrl,
      imageAlt: item.imageAlt.trim(),
      label: item.label?.trim() || "Software capture",
      caption: item.caption?.trim() || null,
      fit: item.fit === "contain" ? "contain" : "cover",
      aspectRatio: getCoverAspectCssValue(item.aspectRatio),
      externalUrl: null,
      subLinkId: null,
    });
  }

  for (const block of hubLinks) {
    if ((block.kind ?? "button") !== "image") continue;
    if (!isSafeEditorialImageUrl(block.imageUrl)) continue;
    const cleanUrl = block.imageUrl.trim();
    if (seenUrls.has(cleanUrl)) continue;
    seenUrls.add(cleanUrl);
    result.push({
      id: block.id,
      imageUrl: cleanUrl,
      imageAlt: block.imageAlt?.trim() || block.label,
      label: block.label,
      caption: block.caption?.trim() || null,
      fit: block.imageFit === "contain" ? "contain" : "cover",
      aspectRatio: "16 / 9",
      externalUrl: isSafeHttpUrl(block.url) ? block.url! : null,
      subLinkId: isSafeHttpUrl(block.url) ? block.id : null,
    });
  }

  return result;
}

export function renderScreenshotGallerySectionHtml(
  items: readonly UnifiedGalleryCard[],
): string {
  if (items.length === 0) return "";

  const cardsHtml = items
    .map((item, idx) => {
      const fitClass = item.fit === "contain" ? "fit-contain" : "fit-cover";
      const safeTitle = escapeHtml(item.label);
      const safeCaption = item.caption ? escapeHtml(item.caption) : "";
      const safeUrl = escapeHtml(item.imageUrl);
      const safeAlt = escapeHtml(item.imageAlt);

      return `<figure class="gallery-card">
        <button
          type="button"
          class="gallery-zoom-btn"
          data-lightbox-open="${idx}"
          data-lightbox-src="${safeUrl}"
          data-lightbox-alt="${safeAlt}"
          data-lightbox-title="${safeTitle}"
          data-lightbox-caption="${safeCaption}"
          aria-label="Inspect full screenshot: ${safeTitle}"
        >
          <div class="gallery-frame ${fitClass}" style="aspect-ratio:${escapeHtml(item.aspectRatio)}">
            <img class="gallery-media" src="${safeUrl}" alt="${safeAlt}" loading="lazy" decoding="async"${referrerAttrForUrl(item.imageUrl)} data-fallback-img />
            <div class="cover-fallback" data-img-fallback hidden>
              ${renderHubIconSvg("image", "fallback-icon", 20)}
              <span>Screenshot unavailable</span>
            </div>
          </div>
        </button>
        <figcaption class="gallery-footer">
          <div class="gallery-caption-wrap">
            <span class="gallery-label">${safeTitle}</span>
            ${safeCaption ? `<span class="gallery-caption">${safeCaption}</span>` : ""}
          </div>
          ${
            item.externalUrl && item.subLinkId
              ? `<a class="gallery-ext-link" href="${escapeHtml(item.externalUrl)}" data-sub-link-id="${escapeHtml(item.subLinkId)}" target="_blank" rel="noopener noreferrer">Open ↗</a>`
              : ""
          }
        </figcaption>
      </figure>`;
    })
    .join("\n");

  return `<section class="hub-section" aria-labelledby="hub-gallery-heading">
    <div class="section-kicker-row">
      <span id="hub-gallery-heading" class="section-kicker">Captures</span>
    </div>
    <div class="img-gallery-grid">
      ${cardsHtml}
    </div>
  </section>`;
}

export function renderRichExtraBlockHtml(item: HubLinkItem): string {
  const kind = item.kind ?? "button";
  const subId = escapeHtml(item.id);
  const label = escapeHtml(item.label);
  const sublabel = item.sublabel ? escapeHtml(item.sublabel) : "";

  if (kind === "youtube") {
    if (!isSafeHttpUrl(item.url)) return "";
    const yt = parseYouTubeEmbed(item.url);
    if (!yt) return "";
    const thumbStyle = `background-image:linear-gradient(180deg,rgba(9,9,11,.45),rgba(9,9,11,.92)),url('${escapeHtml(yt.thumbnailUrl)}')`;

    return `<div class="embed-slot" data-embed-slot>
      <button
        type="button"
        class="embed-facade embed-youtube"
        style="${thumbStyle}"
        data-embed-facade
        data-sub-link-id="${subId}"
        data-embed-kind="youtube"
        data-embed-src="${escapeHtml(yt.embedUrl)}"
        data-embed-title="${label}"
        aria-label="Play YouTube video: ${label}"
      >
        <span class="embed-badge">${renderHubIconSvg("youtube")}<span>YouTube · Click to Play</span></span>
        <div class="embed-bottom">
          <div class="embed-copy">
            <span class="embed-title">${label}</span>
            ${sublabel ? `<span class="embed-sub">${sublabel}</span>` : ""}
          </div>
          <span class="play-pill" aria-hidden="true">${renderHubIconSvg("play")}<span>Play</span></span>
        </div>
      </button>
    </div>`;
  }

  if (kind === "spotify") {
    if (!isSafeHttpUrl(item.url)) return "";
    const sp = parseSpotifyEmbed(item.url);
    if (!sp) return "";
    const compact =
      sp.entityType === "track" || sp.entityType === "episode" ? "152" : "352";

    return `<div class="embed-slot" data-embed-slot>
      <button
        type="button"
        class="embed-facade embed-spotify"
        data-embed-facade
        data-sub-link-id="${subId}"
        data-embed-kind="spotify"
        data-embed-height="${compact}"
        data-embed-src="${escapeHtml(sp.embedUrl)}"
        data-embed-title="${label}"
        aria-label="Play on Spotify: ${label}"
      >
        <span class="embed-badge">${renderHubIconSvg("spotify")}<span>Spotify ${escapeHtml(sp.entityType.toUpperCase())} · Click to Play</span></span>
        <div class="embed-bottom">
          <div class="embed-copy">
            <span class="embed-title">${label}</span>
            ${sublabel ? `<span class="embed-sub">${sublabel}</span>` : ""}
          </div>
          <span class="play-pill" aria-hidden="true">${renderHubIconSvg("play")}<span>Listen</span></span>
        </div>
      </button>
    </div>`;
  }

  if (kind === "code") {
    const codeText = item.codeText ?? "";
    if (!codeText.trim()) return "";
    const codeLang = escapeHtml((item.codeLanguage || "shell").trim());

    return `<div class="code-card">
      <div class="code-header">
        <span class="code-meta">${renderHubIconSvg("code-2")}<span>${label}</span><span class="code-lang">${codeLang}</span></span>
        <button
          type="button"
          class="code-copy-btn"
          data-copy-code
          data-sub-link-id="${subId}"
          aria-label="Copy code snippet"
        >Copy</button>
      </div>
      <pre class="code-pre"><code>${escapeHtml(codeText)}</code></pre>
    </div>`;
  }

  if (kind === "callout") {
    const bodyText = item.sublabel ?? "";
    if (!bodyText.trim()) return "";
    const tone = item.calloutTone === "warning" ? "warning" : "info";
    const toneIcon = tone === "warning" ? "alert-triangle" : "info";

    return `<div class="callout-card callout-${tone}" data-callout-id="${subId}">
      <div class="callout-head">${renderHubIconSvg(toneIcon)}<span>${label}</span></div>
      <p class="callout-body">${escapeHtml(bodyText)}</p>
    </div>`;
  }

  return "";
}

export function renderLightboxDialogHtml(): string {
  return `<dialog class="hub-lightbox" data-hub-lightbox aria-label="Full-resolution screenshot viewer">
    <div class="lb-header">
      <span class="lb-title" data-lb-title>Screenshot preview</span>
      <div class="lb-controls">
        <span class="lb-counter" data-lb-counter>1 / 1</span>
        <button type="button" class="lb-btn" data-lb-prev aria-label="Previous screenshot">←</button>
        <button type="button" class="lb-btn" data-lb-next aria-label="Next screenshot">→</button>
        <button type="button" class="lb-btn" data-lb-close aria-label="Close viewer">Esc</button>
      </div>
    </div>
    <div class="lb-stage">
      <img alt="" data-lb-img hidden />
    </div>
    <p class="lb-caption" data-lb-caption hidden></p>
  </dialog>`;
}
