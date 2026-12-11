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

export function renderActionButtonHtml(item: HubLinkItem): string {
  if (!isSafeHttpUrl(item.url)) return "";
  const repo =
    item.kind === "github-repo" ? parseGitHubRepoUrl(item.url) : null;
  const trimmedLabel = item.label.trim();
  const label = trimmedLabel || (repo ? "GitHub" : "Open link");
  const variant = item.variant || "secondary";
  return `<a class="btn ${escapeHtml(variant)}" href="${escapeHtml(item.url)}" data-sub-link-id="${escapeHtml(item.id)}" target="_blank" rel="noopener noreferrer"${repo ? ` aria-label="GitHub repository ${escapeHtml(repo.fullName)}"` : ""}>
      <span class="btn-label">${renderHubIconSvg(item.icon || (repo ? "github" : "link"), "hub-icon", 15)}
        <span class="btn-title">${escapeHtml(label)}${item.sublabel ? `<small>${escapeHtml(item.sublabel)}</small>` : ""}</span>
      </span><span class="arrow" aria-hidden="true">↗</span></a>`;
}

export function renderActionClusterHtml(items: readonly HubLinkItem[]): string {
  const actions = items.map(renderActionButtonHtml).filter(Boolean);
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

  const heading = escapeHtml(
    appearance?.techStackTitle?.trim() || "Highlights",
  );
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
      <span id="hub-stack-heading" class="section-kicker">${heading}</span>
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
      label: item.label?.trim() || "",
      caption: item.caption?.trim() || null,
      fit: item.fit === "contain" ? "contain" : "cover",
      aspectRatio: getCoverAspectCssValue(item.aspectRatio),
      externalUrl: null,
      subLinkId: null,
    });
  }

  return result;
}

function renderGalleryFigureHtml(
  item: UnifiedGalleryCard,
  lightboxIndex: number,
): string {
  const fitClass = item.fit === "contain" ? "fit-contain" : "fit-cover";
  const safeTitle = item.label ? escapeHtml(item.label) : "";
  const safeCaption = item.caption ? escapeHtml(item.caption) : "";
  const safeUrl = escapeHtml(item.imageUrl);
  const safeAlt = escapeHtml(item.imageAlt);
  const zoomLabel = safeTitle
    ? `Inspect full image: ${safeTitle}`
    : "Inspect full image";
  const hasFooter = Boolean(
    safeTitle || safeCaption || (item.externalUrl && item.subLinkId),
  );

  return `<figure class="gallery-card">
        <button
          type="button"
          class="gallery-zoom-btn"
          data-lightbox-open="${lightboxIndex}"
          data-lightbox-src="${safeUrl}"
          data-lightbox-alt="${safeAlt}"
          data-lightbox-title="${safeTitle || safeAlt}"
          data-lightbox-caption="${safeCaption}"
          aria-label="${zoomLabel}"
        >
          <div class="gallery-frame ${fitClass}" style="aspect-ratio:${escapeHtml(item.aspectRatio)}">
            <img class="gallery-media" src="${safeUrl}" alt="${safeAlt}" loading="lazy" decoding="async"${referrerAttrForUrl(item.imageUrl)} data-fallback-img />
            <div class="cover-fallback" data-img-fallback hidden>
              ${renderHubIconSvg("image", "fallback-icon", 20)}
              <span>Image unavailable</span>
            </div>
          </div>
        </button>
        ${
          hasFooter
            ? `<figcaption class="gallery-footer">
          <div class="gallery-caption-wrap">
            ${safeTitle ? `<span class="gallery-label">${safeTitle}</span>` : ""}
            ${safeCaption ? `<span class="gallery-caption">${safeCaption}</span>` : ""}
          </div>
          ${
            item.externalUrl && item.subLinkId
              ? `<a class="gallery-ext-link" href="${escapeHtml(item.externalUrl)}" data-sub-link-id="${escapeHtml(item.subLinkId)}" target="_blank" rel="noopener noreferrer">Open ↗</a>`
              : ""
          }
        </figcaption>`
            : ""
        }
      </figure>`;
}

export function renderInlineImageBlocksHtml(
  items: readonly HubLinkItem[],
  startLightboxIndex: number,
): { html: string; count: number } {
  const cards: UnifiedGalleryCard[] = [];
  for (const block of items) {
    if ((block.kind ?? "button") !== "image") continue;
    if (!isSafeEditorialImageUrl(block.imageUrl)) continue;
    cards.push({
      id: block.id,
      imageUrl: block.imageUrl.trim(),
      imageAlt: block.imageAlt?.trim() || block.label,
      label: block.label.trim(),
      caption: block.caption?.trim() || null,
      fit: block.imageFit === "contain" ? "contain" : "cover",
      aspectRatio: "16 / 9",
      externalUrl: isSafeHttpUrl(block.url) ? block.url! : null,
      subLinkId: isSafeHttpUrl(block.url) ? block.id : null,
    });
  }

  if (cards.length === 0) return { html: "", count: 0 };

  const figuresHtml = cards
    .map((card, idx) => renderGalleryFigureHtml(card, startLightboxIndex + idx))
    .join("\n");

  return {
    html:
      cards.length >= 2
        ? `<div class="img-gallery-grid">${figuresHtml}</div>`
        : figuresHtml,
    count: cards.length,
  };
}

export function renderScreenshotGallerySectionHtml(
  items: readonly UnifiedGalleryCard[],
  options: { title?: string | null; startLightboxIndex?: number } = {},
): string {
  if (items.length === 0) return "";

  const startIdx = options.startLightboxIndex ?? 0;
  const heading = escapeHtml(options.title?.trim() || "Gallery");
  const cardsHtml = items
    .map((item, idx) => renderGalleryFigureHtml(item, startIdx + idx))
    .join("\n");

  return `<section class="hub-section" aria-labelledby="hub-gallery-heading">
    <div class="section-kicker-row">
      <span id="hub-gallery-heading" class="section-kicker">${heading}</span>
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
    const iframeTitle = item.label.trim()
      ? escapeHtml(item.label.trim())
      : `Spotify ${escapeHtml(sp.entityType)}`;

    return `<div class="embed-slot embed-slot-spotify" data-sub-link-id="${subId}">
      <iframe
        class="embed-iframe-sp"
        src="${escapeHtml(sp.embedUrl)}"
        title="${iframeTitle}"
        height="${compact}"
        loading="lazy"
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        referrerpolicy="strict-origin-when-cross-origin"
      ></iframe>${sublabel ? `\n      <p class="embed-caption">${sublabel}</p>` : ""}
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
    const tone =
      item.calloutTone === "warning"
        ? "warning"
        : item.calloutTone === "tip"
          ? "tip"
          : "info";
    const toneIcon =
      tone === "warning"
        ? "alert-triangle"
        : tone === "tip"
          ? "sparkles"
          : "info";

    return `<div class="callout-card callout-${tone}" data-callout-id="${subId}">
      <div class="callout-head">${renderHubIconSvg(toneIcon)}<span>${label}</span></div>
      <p class="callout-body">${escapeHtml(bodyText)}</p>
    </div>`;
  }

  if (kind === "note") {
    const noteBody = (item.noteContent ?? item.sublabel ?? "").trim();
    if (!noteBody) return "";
    const previewText = (item.sublabel ?? noteBody).trim();
    const truncatedPreview =
      previewText.length > 140
        ? `${previewText.slice(0, 137)}...`
        : previewText;

    return `<div class="note-card" data-note-card data-sub-link-id="${subId}">
      <div class="note-head">
        <span class="note-meta">${renderHubIconSvg("file-text", "hub-icon", 14)}<span>${label}</span></span>
        <div class="note-actions">
          <button
            type="button"
            class="note-action-btn"
            data-copy-note
            data-sub-link-id="${subId}"
            data-note-body="${escapeHtml(noteBody)}"
            aria-label="Copy note: ${label}"
          >Copy</button>
          <button
            type="button"
            class="note-action-btn note-read-btn"
            data-note-open
            data-sub-link-id="${subId}"
            data-note-title="${label}"
            data-note-body="${escapeHtml(noteBody)}"
          >Read note</button>
        </div>
      </div>
      <p class="note-preview">${escapeHtml(truncatedPreview)}</p>
    </div>`;
  }

  if (kind === "donation") {
    if (!isSafeHttpUrl(item.url)) return "";
    const donationBadge = item.donationBadge?.trim()
      ? `<span class="donation-badge">${escapeHtml(item.donationBadge.trim())}</span>`
      : "";
    return `<a class="donation-card" href="${escapeHtml(item.url)}" data-sub-link-id="${subId}" target="_blank" rel="noopener noreferrer">
      <div class="donation-main">
        <span class="donation-icon">${renderHubIconSvg(item.icon || "sparkles", "hub-icon", 16)}</span>
        <div class="donation-copy">
          <span class="donation-title">${label}</span>
          ${sublabel ? `<span class="donation-sub">${sublabel}</span>` : ""}
        </div>
      </div>
      <div class="donation-right">
        ${donationBadge}
        <span class="arrow" aria-hidden="true">↗</span>
      </div>
    </a>`;
  }

  return "";
}

export function renderNoteReaderDialogHtml(): string {
  return `<dialog class="hub-note-dialog" data-hub-note-dialog aria-label="Note reader">
    <div class="lb-header">
      <span class="lb-title" data-note-modal-title>Note</span>
      <div class="lb-controls">
        <button type="button" class="lb-btn" data-note-modal-copy>Copy</button>
        <button type="button" class="lb-btn" data-note-modal-close aria-label="Close note">Esc</button>
      </div>
    </div>
    <div class="note-modal-body" data-note-modal-body></div>
  </dialog>`;
}

export function renderLightboxDialogHtml(): string {
  return `<dialog class="hub-lightbox" data-hub-lightbox aria-label="Full-resolution image viewer">
    <div class="lb-header">
      <span class="lb-title" data-lb-title>Image preview</span>
      <div class="lb-controls">
        <span class="lb-counter" data-lb-counter>1 / 1</span>
        <button type="button" class="lb-btn" data-lb-prev aria-label="Previous image">←</button>
        <button type="button" class="lb-btn" data-lb-next aria-label="Next image">→</button>
        <button type="button" class="lb-btn" data-lb-close aria-label="Close viewer">Esc</button>
      </div>
    </div>
    <div class="lb-stage">
      <img alt="" data-lb-img hidden />
    </div>
    <p class="lb-caption" data-lb-caption hidden></p>
  </dialog>`;
}
