"use client";

import React, { useState } from "react";
import { ImageOff } from "lucide-react";
import { formatCategoryFallbackLabel } from "@/lib/categories";
import {
  parseGitHubRepoUrl,
  parseSpotifyEmbed,
  parseYouTubeEmbed,
} from "@/lib/embed-parsers";
import {
  getCoverAspectCssValue,
  HUB_COVER_SUB_LINK_ID,
  isSafeEditorialImageUrl,
  partitionHubBlocks,
  resolveHubLayout,
  type HubAppearance,
} from "@/lib/hub-appearance";
import {
  resolveThemeTokens,
  themeTokensToCssVars,
  type ResolvedThemeTokens,
} from "@/lib/themes";
import type { LinkCategory, LinkDTO } from "@/lib/types/link-dto";
import type { HubLinkItem } from "@/lib/validations/link.schema";
import { getCanonicalBaseUrl } from "@/server/og/presentation";
import { getPortfolioBaseUrl } from "@/server/services/og-render.service";
import { isSafeHttpUrl } from "./hub-landing-html";

function HubLinkIcon({ icon }: { icon: string }) {
  switch (icon.trim().toLowerCase()) {
    case "github":
      return (
        <svg
          className="h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
          <path d="M9 18c-4.51 2-5-2-7-2" />
        </svg>
      );
    case "youtube":
      return (
        <svg
          className="h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
          <path d="m10 15 5-3-5-3z" />
        </svg>
      );
    case "code-2":
      return (
        <svg
          className="h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m18 16 4-4-4-4" />
          <path d="m6 8-4 4 4 4" />
          <path d="m14.5 4-5 16" />
        </svg>
      );
    case "play":
      return (
        <svg
          className="h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polygon points="6 3 20 12 6 21 6 3" />
        </svg>
      );
    case "globe":
      return (
        <svg
          className="h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
          <path d="M2 12h20" />
        </svg>
      );
    case "book-open":
      return (
        <svg
          className="h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 7v14" />
          <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
        </svg>
      );
    case "external-link":
    default:
      return (
        <svg
          className="h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M15 3h6v6" />
          <path d="M10 14 21 3" />
          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
        </svg>
      );
  }
}

function EditorialImageBox({
  src,
  alt,
  aspectRatio,
  fit = "cover",
  className = "",
  eager = false,
}: {
  src: string;
  alt: string;
  aspectRatio: string;
  fit?: "cover" | "contain";
  className?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      style={{ aspectRatio }}
      className={`relative w-full overflow-hidden ${
        fit === "contain" ? "bg-[#050507]" : "bg-[#0c0c10]"
      } ${className}`}
    >
      {!failed ? (
        <img
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          referrerPolicy={
            src.startsWith("https://") ? "no-referrer" : undefined
          }
          onError={() => setFailed(true)}
          className={`h-full w-full ${
            fit === "contain" ? "object-contain" : "object-cover"
          }`}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 px-4 text-center text-xs text-zinc-500">
          <ImageOff className="h-5 w-5 opacity-75" />
          <span>Visual preview unavailable</span>
        </div>
      )}
    </div>
  );
}

export function HubBlockRenderer({
  item,
  onSubLinkClick,
}: {
  item: HubLinkItem;
  onSubLinkClick: (subLinkId: string) => void;
}) {
  const [playing, setPlaying] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const kind = item.kind ?? "button";

  if (kind === "image") {
    if (!isSafeEditorialImageUrl(item.imageUrl)) return null;
    const alt = item.imageAlt?.trim() || item.label;
    const hasTarget = isSafeHttpUrl(item.url);

    return (
      <figure className="m-0 flex min-w-0 flex-col gap-1.5">
        {hasTarget ? (
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onSubLinkClick(item.id)}
            className="group overflow-hidden rounded-xl border border-zinc-800 bg-[var(--il-canvas,#09090b)] transition hover:-translate-y-0.5 hover:border-[rgba(var(--il-accent-rgb),0.55)]"
          >
            <EditorialImageBox
              src={item.imageUrl}
              alt={alt}
              aspectRatio="16 / 9"
              fit={item.imageFit === "contain" ? "contain" : "cover"}
            />
            <div className="flex items-center justify-between gap-2 border-t border-zinc-800/80 px-3.5 py-2.5 text-xs font-medium text-zinc-200">
              <span className="truncate">{item.label}</span>
              <span aria-hidden="true" className="shrink-0 text-zinc-400">
                ↗
              </span>
            </div>
          </a>
        ) : (
          <div className="overflow-hidden rounded-xl border border-zinc-800 bg-[var(--il-canvas,#09090b)]">
            <EditorialImageBox
              src={item.imageUrl}
              alt={alt}
              aspectRatio="16 / 9"
              fit={item.imageFit === "contain" ? "contain" : "cover"}
            />
            <div className="border-t border-zinc-800/80 px-3.5 py-2 text-xs font-medium text-zinc-300">
              <span className="truncate">{item.label}</span>
            </div>
          </div>
        )}
        {item.caption ? (
          <figcaption className="px-0.5 text-[11px] leading-snug text-zinc-400">
            {item.caption}
          </figcaption>
        ) : null}
      </figure>
    );
  }

  if (kind === "github-repo") {
    if (!isSafeHttpUrl(item.url)) return null;
    const repo = parseGitHubRepoUrl(item.url);
    return (
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => onSubLinkClick(item.id)}
        className="flex min-w-0 flex-col gap-1.5 rounded-xl border border-zinc-800 bg-[var(--il-canvas,#09090b)] p-4 text-zinc-100 transition hover:-translate-y-0.5 hover:border-[rgba(var(--il-accent-rgb),0.5)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex min-w-0 items-center gap-2 font-mono text-xs font-semibold">
            <HubLinkIcon icon="github" />
            <span className="truncate">{repo?.fullName ?? item.label}</span>
          </span>
          <span aria-hidden="true" className="text-xs text-zinc-400">
            View repository ↗
          </span>
        </div>
        {item.sublabel ? (
          <p className="text-xs leading-relaxed text-zinc-400">
            {item.sublabel}
          </p>
        ) : null}
      </a>
    );
  }

  if (kind === "youtube") {
    if (!isSafeHttpUrl(item.url)) return null;
    const yt = parseYouTubeEmbed(item.url);
    if (!yt) return null;
    if (playing) {
      return (
        <div className="overflow-hidden rounded-xl border border-zinc-800 bg-black">
          <iframe
            src={yt.embedUrl}
            title={item.label}
            className="aspect-video w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>
      );
    }
    return (
      <button
        type="button"
        onClick={() => {
          onSubLinkClick(item.id);
          setPlaying(true);
        }}
        style={{
          backgroundImage: `linear-gradient(180deg,rgba(9,9,11,.45),rgba(9,9,11,.92)),url('${yt.thumbnailUrl}')`,
        }}
        className="flex min-h-[176px] w-full cursor-pointer flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-950 bg-cover bg-center p-4 text-left text-zinc-100 transition hover:border-zinc-600"
      >
        <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-white/15 bg-zinc-950/80 px-2.5 py-1 font-mono text-[11px] text-zinc-200">
          <HubLinkIcon icon="youtube" />
          <span>YouTube · Click to Play</span>
        </span>
        <div className="mt-6 flex items-end justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">{item.label}</div>
            {item.sublabel ? (
              <div className="mt-0.5 text-xs text-zinc-300">
                {item.sublabel}
              </div>
            ) : null}
          </div>
          <span
            style={{
              backgroundColor: "var(--il-accent, #10b981)",
              color: "var(--il-accent-text, #052e16)",
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold"
          >
            <HubLinkIcon icon="play" />
            <span>Play</span>
          </span>
        </div>
      </button>
    );
  }

  if (kind === "spotify") {
    if (!isSafeHttpUrl(item.url)) return null;
    const sp = parseSpotifyEmbed(item.url);
    if (!sp) return null;
    const height =
      sp.entityType === "track" || sp.entityType === "episode" ? 152 : 352;
    if (playing) {
      return (
        <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
          <iframe
            src={sp.embedUrl}
            title={item.label}
            style={{ height }}
            className="w-full border-0"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          />
        </div>
      );
    }
    return (
      <button
        type="button"
        onClick={() => {
          onSubLinkClick(item.id);
          setPlaying(true);
        }}
        className="flex min-h-[120px] w-full cursor-pointer flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-left text-zinc-100 transition hover:border-zinc-600"
      >
        <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-white/15 bg-zinc-900 px-2.5 py-1 font-mono text-[11px] text-zinc-200">
          <span>Spotify {sp.entityType.toUpperCase()} · Click to Play</span>
        </span>
        <div className="mt-4 flex items-end justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">{item.label}</div>
            {item.sublabel ? (
              <div className="mt-0.5 text-xs text-zinc-400">
                {item.sublabel}
              </div>
            ) : null}
          </div>
          <span
            style={{
              backgroundColor: "var(--il-accent, #10b981)",
              color: "var(--il-accent-text, #052e16)",
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold"
          >
            <HubLinkIcon icon="play" />
            <span>Listen</span>
          </span>
        </div>
      </button>
    );
  }

  if (kind === "code") {
    if (!item.codeText?.trim()) return null;
    const handleCopyCode = async () => {
      onSubLinkClick(item.id);
      if (typeof navigator === "undefined" || !navigator.clipboard) return;
      try {
        await navigator.clipboard.writeText(item.codeText ?? "");
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 1800);
      } catch {
        // Ignore clipboard errors.
      }
    };
    return (
      <div className="overflow-hidden rounded-xl border border-zinc-800 bg-[#070709]">
        <div className="flex items-center justify-between border-b border-zinc-800/80 bg-zinc-900/70 px-3 py-2 text-xs text-zinc-200">
          <span className="inline-flex items-center gap-2 font-medium">
            <HubLinkIcon icon="code-2" />
            <span>{item.label}</span>
            <span className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] uppercase text-zinc-400">
              {item.codeLanguage || "shell"}
            </span>
          </span>
          <button
            type="button"
            onClick={handleCopyCode}
            className="rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 font-mono text-[11px] text-zinc-300 hover:text-white"
          >
            {copiedCode ? "Copied!" : "Copy"}
          </button>
        </div>
        <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-zinc-200">
          <code>{item.codeText}</code>
        </pre>
      </div>
    );
  }

  if (kind === "callout") {
    if (!item.sublabel?.trim()) return null;
    const toneClass =
      item.calloutTone === "warning"
        ? "border-amber-500/35 bg-amber-500/10 text-amber-100"
        : "border-emerald-500/30 bg-emerald-500/10 text-zinc-100";
    return (
      <div className={`rounded-xl border p-3.5 ${toneClass}`}>
        <div className="text-xs font-semibold">{item.label}</div>
        <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-zinc-300">
          {item.sublabel}
        </p>
      </div>
    );
  }

  if (!isSafeHttpUrl(item.url)) return null;
  const isPrimary = item.variant !== "secondary" && item.variant !== "outline";
  const variantClass =
    item.variant === "secondary"
      ? "border border-zinc-700 bg-[var(--il-elevated,#27272a)] text-zinc-100 hover:border-zinc-500"
      : item.variant === "outline"
        ? "border border-zinc-700 bg-transparent text-zinc-200 hover:border-zinc-500"
        : "font-semibold min-h-[46px]";

  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => onSubLinkClick(item.id)}
      style={
        isPrimary
          ? {
              backgroundColor: "var(--il-accent, #10b981)",
              color: "var(--il-accent-text, #052e16)",
            }
          : undefined
      }
      className={`flex min-h-[44px] items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium transition hover:-translate-y-0.5 ${variantClass}`}
    >
      <span className="inline-flex min-w-0 items-center gap-2.5">
        <HubLinkIcon icon={item.icon} />
        <span className="flex min-w-0 flex-col">
          <span className="truncate">{item.label}</span>
          {item.sublabel ? (
            <span className="text-xs font-normal opacity-80">
              {item.sublabel}
            </span>
          ) : null}
        </span>
      </span>
      <span aria-hidden="true">↗</span>
    </a>
  );
}

export interface HubEditorialCardProps {
  title: string;
  description?: string | null;
  slug?: string;
  shortUrl?: string;
  category: LinkCategory;
  categoryLabel?: string;
  tags: string[];
  hubLinks: HubLinkItem[];
  hubAppearance?: HubAppearance | null;
  tokens: ResolvedThemeTokens;
  compactPreview?: boolean;
  onSubLinkClick?: (subLinkId: string) => void;
}

/** Shared editorial showcase/classic HUB card used by React views and the Admin live preview. */
export function HubEditorialCard({
  title,
  description,
  slug,
  shortUrl,
  category,
  categoryLabel,
  tags,
  hubLinks,
  hubAppearance,
  tokens,
  compactPreview = false,
  onSubLinkClick,
}: HubEditorialCardProps) {
  const [copied, setCopied] = useState(false);
  const cssVars = themeTokensToCssVars(tokens) as React.CSSProperties;
  const layoutMode = resolveHubLayout(hubAppearance);
  const isShowcase = layoutMode === "showcase";
  const coverUrl = isSafeEditorialImageUrl(hubAppearance?.coverImageUrl)
    ? hubAppearance!.coverImageUrl!.trim()
    : null;
  const coverTarget = isSafeHttpUrl(hubAppearance?.coverTargetUrl)
    ? hubAppearance!.coverTargetUrl!
    : null;
  const coverAlt =
    hubAppearance?.coverAlt?.trim() || `${title || "Project"} preview`;
  const ratioCss = getCoverAspectCssValue(hubAppearance?.coverAspectRatio);
  const hasCustomEyebrow = Boolean(hubAppearance?.eyebrow?.trim());
  const eyebrowText = hasCustomEyebrow
    ? hubAppearance!.eyebrow!.trim()
    : `${categoryLabel || formatCategoryFallbackLabel(category)} · HUB`;
  const metadataLabel =
    category === "research" || category === "security"
      ? "Research Areas"
      : "Topics & Stack";
  const segments = partitionHubBlocks(hubLinks);
  const baseUrl = getPortfolioBaseUrl();

  const handleCopy = async () => {
    const value =
      shortUrl ||
      (slug ? `${getCanonicalBaseUrl()}/${slug}` : getCanonicalBaseUrl());
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors.
    }
  };

  return (
    <div
      style={{
        ...cssVars,
        backgroundColor: tokens.cardHex,
      }}
      className={`mx-auto w-full overflow-hidden border border-zinc-800/90 shadow-2xl ${
        isShowcase
          ? "max-w-[680px] rounded-[20px]"
          : "max-w-[520px] rounded-[22px]"
      }`}
    >
      {coverUrl ? (
        coverTarget ? (
          <a
            href={coverTarget}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onSubLinkClick?.(HUB_COVER_SUB_LINK_ID)}
            aria-label={`Open ${title}`}
            className="block border-b border-zinc-800/90"
          >
            <EditorialImageBox
              src={coverUrl}
              alt={coverAlt}
              aspectRatio={ratioCss}
              fit={hubAppearance?.coverFit === "contain" ? "contain" : "cover"}
              eager
            />
          </a>
        ) : (
          <div className="border-b border-zinc-800/90">
            <EditorialImageBox
              src={coverUrl}
              alt={coverAlt}
              aspectRatio={ratioCss}
              fit={hubAppearance?.coverFit === "contain" ? "contain" : "cover"}
              eager
            />
          </div>
        )
      ) : null}

      <div
        className={
          compactPreview
            ? "p-4 sm:p-5"
            : isShowcase
              ? "p-5 sm:p-7"
              : "p-6 sm:p-8"
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          {hasCustomEyebrow ? (
            <span
              style={{ color: tokens.accentMutedHex }}
              className="font-mono text-[11px] font-semibold uppercase tracking-[0.085em]"
            >
              {eyebrowText}
            </span>
          ) : (
            <span
              style={{
                borderColor: `rgba(${tokens.accentRgb}, 0.35)`,
                backgroundColor: `rgba(${tokens.accentRgb}, 0.1)`,
                color: tokens.accentMutedHex,
              }}
              className="inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider"
            >
              {eyebrowText}
            </span>
          )}

          <div className="flex items-center gap-2">
            {slug ? (
              <span className="font-mono text-[11px] text-zinc-500">
                /{slug}
              </span>
            ) : null}
            {!compactPreview && (
              <button
                type="button"
                onClick={handleCopy}
                className="rounded-full border border-zinc-800 bg-[var(--il-canvas,#09090b)] px-3 py-1 font-mono text-xs text-zinc-400 transition hover:border-[rgba(var(--il-accent-rgb),0.5)] hover:text-[var(--il-accent-muted)]"
              >
                {copied ? "Copied!" : "Copy link"}
              </button>
            )}
          </div>
        </div>

        <h1
          className={
            compactPreview
              ? "mt-3 text-xl font-semibold tracking-tight text-white"
              : "mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl"
          }
        >
          {title || "Untitled HUB"}
        </h1>
        {description ? (
          <p className="mt-2 text-sm leading-relaxed text-zinc-400 sm:text-[15px]">
            {description}
          </p>
        ) : null}

        <div className="mt-5 flex flex-col gap-2.5">
          {segments.map((segment, segIdx) => {
            if (segment.type === "gallery") {
              return (
                <div
                  key={`gallery-${segIdx}`}
                  className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                >
                  {segment.items.map((block) => (
                    <HubBlockRenderer
                      key={block.id}
                      item={block}
                      onSubLinkClick={(id) => onSubLinkClick?.(id)}
                    />
                  ))}
                </div>
              );
            }
            return (
              <HubBlockRenderer
                key={segment.item.id}
                item={segment.item}
                onSubLinkClick={(id) => onSubLinkClick?.(id)}
              />
            );
          })}
        </div>

        {tags.length > 0 ? (
          <div className="mt-5 border-t border-white/[0.07] pt-4">
            <div className="mb-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.09em] text-zinc-500">
              {metadataLabel}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-lg border border-zinc-800 bg-[var(--il-canvas,#09090b)] px-2.5 py-0.5 font-mono text-[11px] text-zinc-400"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {!compactPreview && (
          <footer className="mt-5 flex items-center justify-between border-t border-zinc-800 pt-4 text-xs text-zinc-500">
            <a href={baseUrl} className="hover:text-zinc-300">
              Portfolio
            </a>
            <a href="/" className="hover:text-zinc-300">
              All links →
            </a>
          </footer>
        )}
      </div>
    </div>
  );
}

export function HubLandingView({ link }: { link: LinkDTO }) {
  const shortUrl = link.shortUrl || `${getCanonicalBaseUrl()}/${link.slug}`;
  const tokens = resolveThemeTokens(null, link.theme);
  const cssVars = themeTokensToCssVars(tokens) as React.CSSProperties;

  const handleSubLinkClick = (subLinkId: string) => {
    const url = `/api/v1/slug/${encodeURIComponent(link.slug)}/hub-click`;
    const body = JSON.stringify({ subLinkId });
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.sendBeacon === "function"
    ) {
      navigator.sendBeacon(url, new Blob([body], { type: "application/json" }));
      return;
    }
    void fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => undefined);
  };

  return (
    <main
      style={{
        ...cssVars,
        backgroundColor: tokens.canvasHex,
        backgroundImage: `radial-gradient(ellipse 80% 45% at 50% -10%, rgba(${tokens.accentRgb}, ${tokens.glowAlpha}), transparent 70%)`,
      }}
      className="flex min-h-screen flex-col items-center justify-center px-3 py-6 text-zinc-50 sm:px-4 sm:py-10"
    >
      <HubEditorialCard
        title={link.title}
        description={link.description}
        slug={link.slug}
        shortUrl={shortUrl}
        category={link.category}
        tags={link.tags}
        hubLinks={link.hubLinks ?? []}
        hubAppearance={link.hubAppearance}
        tokens={tokens}
        onSubLinkClick={handleSubLinkClick}
      />
    </main>
  );
}
