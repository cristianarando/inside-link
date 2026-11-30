"use client";

import React, { useState } from "react";
import {
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  Lock,
  Pin,
  Sparkles,
} from "lucide-react";
import { LinkIcon } from "@/components/ui/icons";
import { Badge } from "@/components/ui/primitives";
import { resolveThemeTokens, type DirectoryLayout } from "@/lib/themes";
import type { PublicLinkDTO, SiteSettingsDTO } from "@/lib/types/link-dto";
import { cn } from "@/lib/utils";

export interface PublicCategoryGroup {
  slug: string;
  label: string;
  description: string | null;
  icon: string;
  sortOrder: number;
  items: PublicLinkDTO[];
}

function formatLaunchLabel(startsAt: string | null): string {
  if (!startsAt) return "Launching soon";
  try {
    const d = new Date(startsAt);
    if (Number.isNaN(d.getTime())) return "Launching soon";
    const formatted = d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    return `Launching soon · ${formatted}`;
  } catch {
    return "Launching soon";
  }
}

function PublicCardActions({
  item,
  isCopied,
  onCopy,
}: {
  item: PublicLinkDTO;
  isCopied: boolean;
  onCopy: (e: React.MouseEvent<HTMLButtonElement>, item: PublicLinkDTO) => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {item.type === "HUB" ? (
        <Badge variant="violet">
          <Sparkles className="h-3 w-3" />
          HUB
        </Badge>
      ) : null}
      {item.hasPin ? (
        <Badge variant="amber">
          <Lock className="h-3 w-3" />
          PIN
        </Badge>
      ) : null}
      <button
        type="button"
        onClick={(e) => onCopy(e, item)}
        aria-label={`Copy short link for ${item.title}`}
        title="Copy short link"
        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-zinc-800 bg-[var(--il-canvas)]/80 text-zinc-400 transition hover:border-[rgba(var(--il-accent-rgb),0.45)] hover:text-[var(--il-accent-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
      >
        {isCopied ? (
          <Check className="h-3.5 w-3.5 text-[var(--il-accent)]" />
        ) : (
          <Copy className="h-3.5 w-3.5" />
        )}
      </button>
      <ArrowUpRight className="h-4 w-4 text-zinc-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--il-accent-muted)]" />
    </div>
  );
}

/** Renders an individual public directory card in list, grid, grouped, or bento spotlight mode. */
export function PublicLinkCard({
  item,
  layout,
  settings,
  canonicalHost,
  isCopied,
  activeTag,
  allowWideBentoSpotlight,
  showThumbnails = true,
  onCopy,
  onTagClick,
}: {
  item: PublicLinkDTO;
  layout: DirectoryLayout;
  settings: SiteSettingsDTO;
  canonicalHost: string;
  isCopied: boolean;
  activeTag: string;
  allowWideBentoSpotlight: boolean;
  showThumbnails?: boolean;
  onCopy: (e: React.MouseEvent<HTMLButtonElement>, item: PublicLinkDTO) => void;
  onTagClick: (e: React.MouseEvent<HTMLButtonElement>, tag: string) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const isBentoSpotlight = allowWideBentoSpotlight && item.isPinned;
  const itemTokens = item.theme
    ? resolveThemeTokens(settings, item.theme)
    : null;
  const cardAccentStyle = itemTokens
    ? ({
        "--card-accent-rgb": itemTokens.accentRgb,
      } as React.CSSProperties)
    : undefined;
  const showCoverThumb = Boolean(
    showThumbnails &&
    !imgFailed &&
    layout !== "list" &&
    item.type === "HUB" &&
    item.category === "project" &&
    !item.hasPin &&
    !item.isScheduled &&
    item.coverImageUrl,
  );

  if (layout === "list") {
    return (
      <a
        href={`/${item.slug}`}
        style={cardAccentStyle}
        className="il-themed-card group relative flex min-w-0 flex-col justify-between gap-3 overflow-hidden rounded-2xl border px-4 py-3.5 transition hover:-translate-y-0.5 sm:flex-row sm:items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
      >
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-[var(--il-canvas)] text-zinc-200 transition group-hover:border-[rgba(var(--il-accent-rgb),0.45)] group-hover:text-[var(--il-accent-muted)]">
            <LinkIcon name={item.icon} className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-sm font-semibold text-zinc-100 group-hover:text-white">
                {item.title}
              </h3>
              {item.isPinned ? (
                <span className="il-accent-pill inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium">
                  <Pin className="h-2.5 w-2.5" />
                  Featured
                </span>
              ) : null}
              {item.isScheduled ? (
                <Badge variant="sky">
                  <Clock className="h-3 w-3" />
                  Launching soon
                </Badge>
              ) : null}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <span className="truncate font-mono text-xs text-zinc-400">
                {canonicalHost}/{item.slug}
              </span>
              {item.description ? (
                <span className="hidden truncate text-xs text-zinc-400 md:inline">
                  · {item.description}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end">
          <PublicCardActions item={item} isCopied={isCopied} onCopy={onCopy} />
        </div>
      </a>
    );
  }

  return (
    <a
      href={`/${item.slug}`}
      style={cardAccentStyle}
      className={cn(
        "il-themed-card group relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
        showCoverThumb
          ? isBentoSpotlight
            ? "border-[rgba(var(--il-accent-rgb),0.32)] sm:col-span-2"
            : ""
          : isBentoSpotlight
            ? "border-[rgba(var(--il-accent-rgb),0.32)] p-5 sm:col-span-2 sm:p-6"
            : "p-4 sm:p-5",
      )}
    >
      {isBentoSpotlight ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-90 transition group-hover:opacity-100"
          style={{
            background: `radial-gradient(ellipse 85% 75% at 100% 0%, rgba(${itemTokens?.accentRgb ?? "var(--il-accent-rgb)"}, 0.14), transparent 65%)`,
          }}
        />
      ) : null}

      {showCoverThumb ? (
        <div
          className={cn(
            "relative aspect-[16/9] w-full overflow-hidden border-b border-zinc-800/80",
            isBentoSpotlight ? "max-h-60" : "max-h-44",
            item.coverFit === "contain" ? "bg-[#050507]" : "bg-[#0c0c10]",
          )}
        >
          <img
            src={item.coverImageUrl!}
            alt={item.coverAlt?.trim() || `${item.title} preview`}
            loading="lazy"
            decoding="async"
            referrerPolicy={
              item.coverImageUrl!.startsWith("https://")
                ? "no-referrer"
                : undefined
            }
            onError={() => setImgFailed(true)}
            className={cn(
              "h-full w-full transition duration-300 group-hover:scale-[1.02]",
              item.coverFit === "contain" ? "object-contain" : "object-cover",
            )}
          />
        </div>
      ) : null}

      <div
        className={cn(
          "relative flex min-w-0 flex-1 flex-col justify-between",
          showCoverThumb && (isBentoSpotlight ? "p-5 sm:p-6" : "p-4 sm:p-5"),
        )}
      >
        <div className="relative min-w-0">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span
                className={cn(
                  "flex shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-[var(--il-canvas)] text-zinc-200 transition group-hover:border-[rgba(var(--il-accent-rgb),0.45)] group-hover:text-[var(--il-accent-muted)]",
                  isBentoSpotlight ? "h-11 w-11" : "h-10 w-10",
                )}
              >
                <LinkIcon name={item.icon} className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3
                    className={cn(
                      "truncate font-semibold text-zinc-100 group-hover:text-white",
                      isBentoSpotlight ? "text-base" : "text-sm",
                    )}
                  >
                    {item.title}
                  </h3>
                  {item.isPinned ? (
                    <span className="il-accent-pill inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium">
                      <Pin className="h-2.5 w-2.5" />
                      Featured
                    </span>
                  ) : null}
                </div>
                <p className="truncate font-mono text-xs text-zinc-400">
                  /{item.slug}
                </p>
              </div>
            </div>

            <PublicCardActions
              item={item}
              isCopied={isCopied}
              onCopy={onCopy}
            />
          </div>

          {item.isScheduled ? (
            <div className="mt-2.5">
              <Badge variant="sky">
                <Clock className="h-3 w-3" />
                {formatLaunchLabel(item.startsAt)}
              </Badge>
            </div>
          ) : null}

          {item.description ? (
            <p
              className={cn(
                "mt-3 text-xs leading-relaxed text-zinc-300/90",
                isBentoSpotlight ? "line-clamp-3" : "line-clamp-2",
              )}
            >
              {item.description}
            </p>
          ) : null}
        </div>

        {item.tags.length > 0 ? (
          <div className="relative mt-3 flex flex-wrap gap-1.5 pt-2">
            {item.tags.slice(0, isBentoSpotlight ? 6 : 4).map((tag) => {
              const isSelectedTag =
                activeTag.toLowerCase() === tag.toLowerCase();
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={(e) => onTagClick(e, tag)}
                  className={cn(
                    "cursor-pointer rounded-md border px-2 py-0.5 font-mono text-[10px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
                    isSelectedTag
                      ? "il-accent-pill border"
                      : "border-zinc-800/80 bg-[var(--il-canvas)]/80 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200",
                  )}
                >
                  #{tag}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </a>
  );
}

/** Renders editorial category sections when `directoryLayout === "grouped"`. */
export function GroupedCategorySections({
  sections,
  settings,
  canonicalHost,
  copiedSlug,
  activeTag,
  showThumbnails = true,
  onCopy,
  onTagClick,
}: {
  sections: PublicCategoryGroup[];
  settings: SiteSettingsDTO;
  canonicalHost: string;
  copiedSlug: string | null;
  activeTag: string;
  showThumbnails?: boolean;
  onCopy: (e: React.MouseEvent<HTMLButtonElement>, item: PublicLinkDTO) => void;
  onTagClick: (e: React.MouseEvent<HTMLButtonElement>, tag: string) => void;
}) {
  return (
    <div className="space-y-8">
      {sections.map((section) => (
        <section
          key={section.slug}
          aria-labelledby={`section-heading-${section.slug}`}
          className="space-y-3"
        >
          <div className="flex flex-col gap-1 border-b border-zinc-800/70 pb-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-[var(--il-canvas)] text-[var(--il-accent)]">
                <LinkIcon name={section.icon} className="h-3.5 w-3.5" />
              </span>
              <div>
                <h2
                  id={`section-heading-${section.slug}`}
                  className="text-sm font-semibold tracking-tight text-white sm:text-base"
                >
                  {section.label}
                </h2>
                {section.description ? (
                  <p className="text-xs text-zinc-400">{section.description}</p>
                ) : null}
              </div>
            </div>
            <span className="self-start rounded-full border border-zinc-800 bg-[var(--il-canvas)] px-2.5 py-0.5 font-mono text-[11px] text-zinc-400 sm:self-center">
              {section.items.length}{" "}
              {section.items.length === 1 ? "item" : "items"}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {section.items.map((item) => (
              <PublicLinkCard
                key={item.slug}
                item={item}
                layout="grouped"
                settings={settings}
                canonicalHost={canonicalHost}
                isCopied={copiedSlug === item.slug}
                activeTag={activeTag}
                allowWideBentoSpotlight={false}
                showThumbnails={showThumbnails}
                onCopy={onCopy}
                onTagClick={onTagClick}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
