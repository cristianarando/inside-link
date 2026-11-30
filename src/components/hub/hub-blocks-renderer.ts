import {
  parseGitHubRepoUrl,
  parseSpotifyEmbed,
  parseYouTubeEmbed,
} from "@/lib/embed-parsers";
import {
  getCoverAspectCssValue,
  isSafeEditorialImageUrl,
  type HubAppearance,
  type HubCoverFit,
  type HubGalleryItem,
} from "@/lib/hub-appearance";
import type { HubLinkItem } from "@/lib/validations/link.schema";
import type { GitHubRepoPreview } from "@/server/services/github-repo.service";
import { escapeHtml } from "./hub-html-utils";
import { renderHubIconSvg } from "./hub-icon-svg";

export function isSafeHttpUrl(url: string | null | undefined): url is string {
  return typeof url === "string" && /^https?:\/\//i.test(url);
}

function referrerAttrForUrl(url: string): string {
  return /^https:\/\//i.test(url.trim()) ? ' referrerpolicy="no-referrer"' : "";
}

function formatCompactMetric(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(value);
}

export function renderActionClusterHtml(
  buttons: readonly HubLinkItem[],
): string {
  const validButtons = buttons.filter((b) => isSafeHttpUrl(b.url));
  if (validButtons.length === 0) return "";

  const html = validButtons
    .map((item) => {
      const subId = escapeHtml(item.id);
      const label = escapeHtml(item.label);
      const sublabel = item.sublabel ? escapeHtml(item.sublabel) : "";
      const variantClass =
        item.variant === "primary"
          ? "btn primary"
          : item.variant === "secondary"
            ? "btn secondary"
            : "btn outline";

      return `<a
        class="${variantClass}"
        href="${escapeHtml(item.url!)}"
        data-sub-link-id="${subId}"
        target="_blank"
        rel="noopener noreferrer"
      >
        <span class="btn-label">
          ${renderHubIconSvg(item.icon)}
          <span class="btn-text-group">
            <span class="btn-title">${label}</span>
            ${sublabel ? `<span class="btn-sublabel">${sublabel}</span>` : ""}
          </span>
        </span>
        <span class="arrow" aria-hidden="true">↗</span>
      </a>`;
    })
    .join("\n");

  return `<div class="cta-cluster">${html}</div>`;
}

export function renderGitHubRepoCardHtml(
  item: HubLinkItem,
  repoPreviews: Record<string, GitHubRepoPreview>,
): string {
  if (!isSafeHttpUrl(item.url)) return "";
  const parsed = parseGitHubRepoUrl(item.url);
  const preview = repoPreviews[item.id];
  const fullName = preview?.fullName || parsed?.fullName || item.label;
  const slashIdx = fullName.indexOf("/");
  const ownerPart = slashIdx > 0 ? fullName.slice(0, slashIdx) : "";
  const repoPart = slashIdx > 0 ? fullName.slice(slashIdx + 1) : fullName;

  const rawDesc = preview?.description || item.sublabel || "";
  const repoDesc = rawDesc ? escapeHtml(rawDesc) : "";
  const lang = preview?.language ? escapeHtml(preview.language) : "";
  const langColor = escapeHtml(preview?.languageColor || "#10b981");
  const stars =
    typeof preview?.stars === "number" && preview.stars > 0
      ? formatCompactMetric(preview.stars)
      : null;
  const forks =
    typeof preview?.forks === "number" && preview.forks > 0
      ? formatCompactMetric(preview.forks)
      : null;

  const metaParts: string[] = [];
  if (lang) {
    metaParts.push(
      `<span class="repo-stat"><span class="lang-dot" style="background:${langColor}"></span>${lang}</span>`,
    );
  }
  if (stars !== null) {
    metaParts.push(
      `<span class="repo-stat" aria-label="${escapeHtml(stars)} stars">★ ${escapeHtml(stars)}</span>`,
    );
  }
  if (forks !== null) {
    metaParts.push(
      `<span class="repo-stat" aria-label="${escapeHtml(forks)} forks">⑂ ${escapeHtml(forks)}</span>`,
    );
  }
  if (metaParts.length === 0) {
    metaParts.push(
      `<span class="repo-stat">Public Open-Source Repository</span>`,
    );
  }

  return `<section class="hub-section" aria-label="Source repository">
    <a
      class="repo-card"
      href="${escapeHtml(item.url)}"
      data-sub-link-id="${escapeHtml(item.id)}"
      target="_blank"
      rel="noopener noreferrer"
    >
      <div class="repo-top">
        <span class="repo-identity">
          ${renderHubIconSvg("github", "hub-icon", 17)}
          <span>${ownerPart ? `<span class="repo-owner">${escapeHtml(ownerPart)} / </span>` : ""}<span class="repo-name-strong">${escapeHtml(repoPart)}</span></span>
        </span>
        <span class="repo-cta" aria-hidden="true">View on GitHub <span class="arrow">↗</span></span>
      </div>
      ${repoDesc ? `<p class="repo-desc">${repoDesc}</p>` : ""}
      <div class="repo-meta">${metaParts.join("")}</div>
    </a>
  </section>`;
}

export function renderTechStackSectionHtml(
  appearance: HubAppearance | null | undefined,
): string {
  const items = appearance?.techStack ?? [];
  if (
    items.length === 0 ||
    appearance?.sectionVisibility?.techStack === false
  ) {
    return "";
  }

  const colCountClass = `cols-${Math.min(6, items.length)}`;
  const cards = items
    .map(
      (tech) => `<div class="tech-card">
        <span class="tech-icon-box" aria-hidden="true">
          ${renderHubIconSvg(tech.icon || "cpu", "hub-icon", 16)}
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
      <span class="section-count">${items.length} core technologies</span>
    </div>
    <div class="tech-grid ${escapeHtml(colCountClass)}">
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
  if (appearance?.sectionVisibility?.gallery === false) return [];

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

  const isMulti = items.length >= 2;
  const isOddMulti = isMulti && items.length % 2 === 1;
  const gridClass = isMulti ? "img-gallery-grid" : "img-gallery-single";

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
              ${renderHubIconSvg("image", "fallback-icon", 22)}
              <span>Screenshot unavailable</span>
            </div>
            <span class="gallery-expand-chip" aria-hidden="true">${renderHubIconSvg("maximize-2", "hub-icon", 12)} Inspect</span>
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
      <span id="hub-gallery-heading" class="section-kicker">Interface &amp; Captures</span>
      <span class="section-count">${items.length} real ${items.length === 1 ? "capture" : "captures"}</span>
    </div>
    <div class="${gridClass}"${isOddMulti ? ' data-gallery-odd="true"' : ""}>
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
