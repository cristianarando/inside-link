"use client";

import React, { useState } from "react";
import {
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  Lock,
  Pin,
  ShieldAlert,
} from "lucide-react";
import { BlurredGatedTeaser } from "@/components/fx/blurred-gated-teaser";
import { KineticSlashCard } from "@/components/fx/kinetic-slash-cards";
import { HeroArtworkThumb } from "@/components/hub/hero-artwork-thumb";
import { LinkIcon } from "@/components/ui/icons";
import { Badge } from "@/components/ui/primitives";
import type { BentoSlotPlan } from "@/lib/bento-packer";
import {
  resolveThemeTokens,
  type DirectoryLayout,
  type ResolvedThemeTokens,
} from "@/lib/themes";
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
      {item.isAgeRestricted ? (
        <Badge variant="danger">
          <ShieldAlert className="h-3 w-3" />
          18+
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
        className="il-chip-idle inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition hover:border-[rgba(var(--il-accent-rgb),0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
      >
        {isCopied ? (
          <Check className="h-3.5 w-3.5 text-[var(--il-accent)]" />
        ) : (
          <Copy className="h-3.5 w-3.5" />
        )}
      </button>
      <ArrowUpRight className="il-text-subtle h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--il-accent-muted)]" />
    </div>
  );
}

function HubVisualMedia({
  item,
  imgFailed,
  onImgError,
  slice = false,
  className = "",
}: {
  item: PublicLinkDTO;
  imgFailed: boolean;
  onImgError: () => void;
  slice?: boolean;
  className?: string;
}) {
  if (item.heroArtwork) {
    return (
      <div
        className={cn(
          "relative aspect-[16/9] w-full overflow-hidden bg-[#04060a]",
          className,
        )}
      >
        <HeroArtworkThumb
          artworkId={item.heroArtwork}
          uid={item.slug}
          slice={slice}
        />
      </div>
    );
  }

  if (item.coverImageUrl && !imgFailed) {
    return (
      <div
        className={cn(
          "relative aspect-[16/9] w-full overflow-hidden",
          item.coverFit === "contain" ? "bg-[#06070b]" : "bg-[#0c0c10]",
          className,
        )}
      >
        <img
          src={item.coverImageUrl}
          alt={item.coverAlt?.trim() || `${item.title} preview`}
          loading="lazy"
          decoding="async"
          referrerPolicy={
            item.coverImageUrl.startsWith("https://")
              ? "no-referrer"
              : undefined
          }
          onError={onImgError}
          className={cn(
            "h-full w-full transition duration-300 group-hover:scale-[1.02]",
            item.coverFit === "contain" ? "object-contain" : "object-cover",
          )}
        />
      </div>
    );
  }

  return null;
}

function buildItemThemeStyle(
  settings: SiteSettingsDTO,
  item: PublicLinkDTO,
): { tokens: ResolvedThemeTokens | null; style?: React.CSSProperties } {
  const tokens = item.theme ? resolveThemeTokens(settings, item.theme) : null;
  if (!tokens) return { tokens: null };
  return {
    tokens,
    style: {
      "--il-accent": tokens.accentHex,
      "--il-accent-rgb": tokens.accentRgb,
      "--il-accent-muted": tokens.accentMutedHex,
    } as React.CSSProperties,
  };
}

/** Compact sleek card for utility DIRECT links (GitHub, LinkedIn, CV, Portfolio, Reading Paths, etc.). */
export function CompactDirectLinkCard({
  item,
  isCopied,
  fullRow = false,
  className = "",
  onCopy,
}: {
  item: PublicLinkDTO;
  isCopied: boolean;
  fullRow?: boolean;
  className?: string;
  onCopy: (e: React.MouseEvent<HTMLButtonElement>, item: PublicLinkDTO) => void;
}) {
  return (
    <article
      className={cn(
        "il-themed-card group relative flex min-w-0 items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
        fullRow && "col-span-full",
        className,
      )}
    >
      <a className="directory-card-link" href={`/${item.slug}`}>
        <span className="sr-only">{item.title}</span>
      </a>
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <span className="il-icon-box flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition group-hover:border-[rgba(var(--il-accent-rgb),0.45)] group-hover:text-[var(--il-accent-muted)]">
          <LinkIcon name={item.icon} className="h-4 w-4" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <h3 className="il-text-primary line-clamp-1 text-sm font-medium">
              {item.title}
            </h3>
            <span className="il-text-subtle font-mono text-[11px]">
              /{item.slug}
            </span>
            {item.isPinned ? (
              <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--il-accent-muted)]">
                <Pin className="h-2.5 w-2.5" />
                Featured
              </span>
            ) : null}
          </div>
          {item.description ? (
            <p className="il-text-muted mt-0.5 line-clamp-2 text-xs leading-relaxed">
              {item.description}
            </p>
          ) : null}
        </div>
      </div>

      <PublicCardActions item={item} isCopied={isCopied} onCopy={onCopy} />
    </article>
  );
}

/** Wide horizontal showcase card for Flagship Spotlight project HUBs in Grouped mode. */
function HorizontalSpotlightHubCard({
  item,
  settings,
  isCopied,
  activeTag,
  showThumbnails,
  fullWidth = false,
  onCopy,
  onTagClick,
}: {
  item: PublicLinkDTO;
  settings: SiteSettingsDTO;
  isCopied: boolean;
  activeTag: string;
  showThumbnails: boolean;
  fullWidth?: boolean;
  onCopy: (e: React.MouseEvent<HTMLButtonElement>, item: PublicLinkDTO) => void;
  onTagClick: (e: React.MouseEvent<HTMLButtonElement>, tag: string) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const { tokens, style } = buildItemThemeStyle(settings, item);
  const hasVisual = Boolean(
    showThumbnails &&
    !item.hasPin &&
    !item.isAgeRestricted &&
    !item.isScheduled &&
    (item.heroArtwork || (item.coverImageUrl && !imgFailed)),
  );

  return (
    <article
      style={style}
      className={cn(
        "directory-spotlight il-themed-card group relative grid min-w-0 grid-cols-1 overflow-hidden rounded-2xl border transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)] md:grid-cols-12",
        fullWidth ? "sm:col-span-2 lg:col-span-3" : "sm:col-span-2",
      )}
    >
      <a className="directory-card-link" href={`/${item.slug}`}>
        <span className="sr-only">{item.title}</span>
      </a>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-80 transition group-hover:opacity-100"
        style={{
          background: `radial-gradient(ellipse 75% 75% at 100% 0%, rgba(${tokens?.accentRgb ?? "var(--il-accent-rgb)"}, 0.14), transparent 65%)`,
        }}
      />

      {hasVisual ? (
        <div className="hub-visual-slot relative border-b border-white/[0.07] md:col-span-5 md:border-b-0 md:border-r md:self-center">
          <HubVisualMedia
            item={item}
            imgFailed={imgFailed}
            onImgError={() => setImgFailed(true)}
            className="aspect-[16/9]"
          />
        </div>
      ) : null}

      <div
        className={cn(
          "relative flex min-w-0 flex-col justify-between gap-2 p-3 sm:p-4",
          hasVisual ? "md:col-span-7" : "md:col-span-12",
        )}
      >
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[var(--il-accent-muted)]">
                {item.isPinned ? (
                  <Pin className="h-3 w-3 text-[var(--il-accent)]" />
                ) : (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[var(--il-accent)]"
                    aria-hidden="true"
                  />
                )}
                {item.eyebrow?.trim() || "Featured Engineering HUB"}
              </span>
            </div>
            <PublicCardActions
              item={item}
              isCopied={isCopied}
              onCopy={onCopy}
            />
          </div>

          <div>
            <h3 className="il-display-font il-text-primary text-base font-semibold tracking-tight sm:text-xl">
              {item.title}
            </h3>
            <p className="il-text-subtle mt-0.5 font-mono text-xs">
              /{item.slug}
            </p>
          </div>

          {item.description ? (
            <p className="il-text-muted line-clamp-3 text-sm leading-relaxed">
              {item.description}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {item.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {item.tags.slice(0, 4).map((tag) => {
                const isSelectedTag =
                  activeTag.toLowerCase() === tag.toLowerCase();
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={isSelectedTag}
                    onClick={(e) => onTagClick(e, tag)}
                    className={cn(
                      "cursor-pointer rounded-md border px-2 py-0.5 font-mono text-[10px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
                      isSelectedTag ? "il-accent-pill border" : "il-chip-idle",
                    )}
                  >
                    #{tag}
                  </button>
                );
              })}
            </div>
          ) : (
            <span />
          )}

          <span className="inline-flex items-center gap-1 font-mono text-xs font-medium text-[var(--il-accent-muted)]">
            Open showcase →
          </span>
        </div>
      </div>
    </article>
  );
}

/** Renders an individual public directory card in list, grid, grouped, or bento spotlight mode. */
export function PublicLinkCard({
  item,
  index = 0,
  layout,
  settings,
  canonicalHost,
  isCopied,
  activeTag,
  allowWideBentoSpotlight,
  bentoSlot,
  showThumbnails = true,
  onCopy,
  onTagClick,
}: {
  item: PublicLinkDTO;
  index?: number;
  layout: DirectoryLayout;
  settings: SiteSettingsDTO;
  canonicalHost: string;
  isCopied: boolean;
  activeTag: string;
  allowWideBentoSpotlight: boolean;
  bentoSlot?: BentoSlotPlan;
  showThumbnails?: boolean;
  onCopy: (e: React.MouseEvent<HTMLButtonElement>, item: PublicLinkDTO) => void;
  onTagClick: (e: React.MouseEvent<HTMLButtonElement>, tag: string) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const { tokens, style: cardAccentStyle } = buildItemThemeStyle(
    settings,
    item,
  );
  const effectiveCardStyle =
    settings.resolvedTheme?.cardStyle ?? settings.cardStyle;
  const useKineticCards =
    layout !== "list" &&
    (effectiveCardStyle === "kinetic-slash" || layout === "kinetic");
  const useUniversalTeaser = Boolean(
    settings.proWidgets?.teaser?.enabledEverywhere,
  );
  const teaserTint = settings.proWidgets?.teaser?.tint ?? "accent";

  if (
    (useKineticCards || useUniversalTeaser) &&
    (item.hasPin || item.isAgeRestricted)
  ) {
    return (
      <BlurredGatedTeaser
        item={item}
        isCopied={isCopied}
        isKinetic={useKineticCards}
        tint={teaserTint}
        cardAccentStyle={cardAccentStyle}
        onCopy={onCopy}
        className={cn(
          layout === "kinetic" && index % 2 === 1 && "sm:ml-5",
          layout === "bento" && "lg:row-span-1",
        )}
      />
    );
  }

  if (useKineticCards) {
    return (
      <KineticSlashCard
        item={item}
        index={index}
        isStaggered={layout === "kinetic"}
        bentoSlot={layout === "bento" ? bentoSlot : undefined}
        isCopied={isCopied}
        activeTag={activeTag}
        showThumbnails={showThumbnails}
        scrollAutoActivate={Boolean(
          settings.resolvedTheme?.scrollAutoActivate ??
          settings.scrollAutoActivate,
        )}
        cardAccentStyle={cardAccentStyle}
        accentRgb={tokens?.accentRgb}
        onCopy={onCopy}
        onTagClick={onTagClick}
      />
    );
  }

  if (layout === "list") {
    return (
      <article
        style={cardAccentStyle}
        className="il-themed-card group relative flex min-w-0 flex-col justify-between gap-3 overflow-hidden rounded-2xl border px-4 py-3.5 transition hover:-translate-y-0.5 sm:flex-row sm:items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
      >
        <a className="directory-card-link" href={`/${item.slug}`}>
          <span className="sr-only">{item.title}</span>
        </a>
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <span className="il-icon-box flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition group-hover:border-[rgba(var(--il-accent-rgb),0.45)] group-hover:text-[var(--il-accent-muted)]">
            <LinkIcon name={item.icon} className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="il-text-primary truncate text-sm font-semibold">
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
              <span className="il-text-muted truncate font-mono text-xs">
                {canonicalHost}/{item.slug}
              </span>
              {item.description ? (
                <span className="il-text-muted hidden truncate text-xs md:inline">
                  · {item.description}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end">
          <PublicCardActions item={item} isCopied={isCopied} onCopy={onCopy} />
        </div>
      </article>
    );
  }

  // Tier 3: Utility DIRECT links stay compact and sleek across Bento & Grid
  if (item.type === "DIRECT" && !item.isPinned) {
    return (
      <CompactDirectLinkCard
        item={item}
        isCopied={isCopied}
        className={layout === "bento" ? "lg:row-span-1" : ""}
        onCopy={onCopy}
      />
    );
  }

  const isBentoSpotlight =
    allowWideBentoSpotlight &&
    showThumbnails &&
    Boolean(item.heroArtwork || (item.coverImageUrl && !imgFailed)) &&
    !item.hasPin &&
    !item.isAgeRestricted &&
    !item.isScheduled &&
    item.isPinned &&
    item.type === "HUB";
  const showVisual = Boolean(
    showThumbnails &&
    item.type === "HUB" &&
    !item.hasPin &&
    !item.isAgeRestricted &&
    !item.isScheduled &&
    (item.heroArtwork || (item.coverImageUrl && !imgFailed)),
  );
  const bentoSpanClass =
    layout === "bento"
      ? isBentoSpotlight
        ? "sm:col-span-2 lg:row-span-2"
        : showVisual || bentoSlot?.rowSpan === 2
          ? "lg:row-span-2"
          : "lg:row-span-1"
      : "";

  return (
    <article
      style={cardAccentStyle}
      className={cn(
        "il-themed-card group relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
        bentoSpanClass,
        !showVisual && (isBentoSpotlight ? "p-4" : "p-3 sm:p-4"),
      )}
    >
      <a className="directory-card-link" href={`/${item.slug}`}>
        <span className="sr-only">{item.title}</span>
      </a>
      {isBentoSpotlight ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-85 transition group-hover:opacity-100"
          style={{
            background: `radial-gradient(ellipse 85% 75% at 100% 0%, rgba(${tokens?.accentRgb ?? "var(--il-accent-rgb)"}, 0.14), transparent 65%)`,
          }}
        />
      ) : null}

      {showVisual ? (
        <div className="relative w-full overflow-hidden border-b border-white/[0.07]">
          <HubVisualMedia
            item={item}
            imgFailed={imgFailed}
            onImgError={() => setImgFailed(true)}
            slice={isBentoSpotlight}
            className={
              isBentoSpotlight ? "aspect-[21/9] sm:max-h-64" : "aspect-[16/9]"
            }
          />
        </div>
      ) : null}

      <div
        className={cn(
          "relative flex min-w-0 flex-1 flex-col justify-between",
          showVisual && (isBentoSpotlight ? "p-4" : "p-3 sm:p-4"),
        )}
      >
        <div className="relative min-w-0">
          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0 flex-1 space-y-1">
              {item.eyebrow || item.type === "HUB" ? (
                <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.09em] text-[var(--il-accent-muted)]">
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--il-accent)]"
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {item.eyebrow?.trim() || "Interactive HUB"}
                  </span>
                </div>
              ) : null}
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  className={cn(
                    "il-text-primary truncate font-semibold tracking-tight",
                    isBentoSpotlight ? "il-display-font text-lg" : "text-base",
                  )}
                >
                  {item.title}
                </h3>
                {item.isPinned ? (
                  <span className="il-accent-pill inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-medium">
                    <Pin className="h-2.5 w-2.5" />
                    Featured
                  </span>
                ) : null}
              </div>
              <p className="il-text-subtle truncate font-mono text-[11px]">
                /{item.slug}
              </p>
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
                "il-text-muted mt-2.5 text-xs leading-relaxed",
                isBentoSpotlight ? "line-clamp-3" : "line-clamp-2",
              )}
            >
              {item.description}
            </p>
          ) : null}
        </div>

        {item.tags.length > 0 ? (
          <div className="relative mt-3.5 flex flex-wrap gap-1.5 pt-1">
            {item.tags.slice(0, isBentoSpotlight ? 5 : 3).map((tag) => {
              const isSelectedTag =
                activeTag.toLowerCase() === tag.toLowerCase();
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={isSelectedTag}
                  onClick={(e) => onTagClick(e, tag)}
                  className={cn(
                    "cursor-pointer rounded-md border px-2 py-0.5 font-mono text-[10px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
                    isSelectedTag ? "il-accent-pill border" : "il-chip-idle",
                  )}
                >
                  #{tag}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </article>
  );
}

/** Renders editorial category sections with 3-tier hierarchy when `directoryLayout === "grouped"`. */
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
    <div className="space-y-10">
      {sections.map((section) => {
        const hubItems = section.items.filter((i) => i.type === "HUB");
        const directItems = section.items.filter((i) => i.type === "DIRECT");
        const featuredCandidate =
          hubItems.find((i) => i.isPinned) ??
          (hubItems.length === 1 ? hubItems[0] : undefined);
        const featuredSpotlight =
          showThumbnails &&
          !featuredCandidate?.hasPin &&
          !featuredCandidate?.isAgeRestricted &&
          !featuredCandidate?.isScheduled &&
          (featuredCandidate?.heroArtwork || featuredCandidate?.coverImageUrl)
            ? featuredCandidate
            : undefined;
        const gridHubs = featuredSpotlight
          ? hubItems.filter((i) => i.slug !== featuredSpotlight.slug)
          : hubItems;
        const singleDirectOnly =
          hubItems.length === 0 && directItems.length === 1;

        return (
          <section
            key={section.slug}
            aria-labelledby={`section-heading-${section.slug}`}
            className="space-y-4"
          >
            <div className="il-section-divider flex items-start justify-between gap-2 border-b pb-2 sm:items-center">
              <div className="flex items-center gap-3">
                <span className="il-icon-box flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border text-[var(--il-accent)]">
                  <LinkIcon name={section.icon} className="h-4 w-4" />
                </span>
                <div>
                  <h2
                    id={`section-heading-${section.slug}`}
                    className="il-display-font il-text-primary text-base font-semibold tracking-tight"
                  >
                    {section.label}
                  </h2>
                  {section.description ? (
                    <p className="il-text-muted text-xs">
                      {section.description}
                    </p>
                  ) : null}
                </div>
              </div>
              <span className="il-chip-idle self-start rounded-full border px-2.5 py-0.5 font-mono text-[11px] sm:self-center">
                {section.items.length}{" "}
                {section.items.length === 1 ? "item" : "items"}
              </span>
            </div>

            {hubItems.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {featuredSpotlight ? (
                  <HorizontalSpotlightHubCard
                    key={featuredSpotlight.slug}
                    item={featuredSpotlight}
                    settings={settings}
                    isCopied={copiedSlug === featuredSpotlight.slug}
                    activeTag={activeTag}
                    showThumbnails={showThumbnails}
                    fullWidth={gridHubs.length === 0}
                    onCopy={onCopy}
                    onTagClick={onTagClick}
                  />
                ) : null}
                {gridHubs.map((item) => (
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
            ) : null}

            {directItems.length > 0 ? (
              <div
                className={cn(
                  "grid gap-3",
                  singleDirectOnly
                    ? "grid-cols-1"
                    : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
                )}
              >
                {directItems.map((item) =>
                  settings.proWidgets?.teaser?.enabledEverywhere &&
                  (item.hasPin || item.isAgeRestricted) ? (
                    <BlurredGatedTeaser
                      key={item.slug}
                      item={item}
                      isCopied={copiedSlug === item.slug}
                      isKinetic={false}
                      tint={settings.proWidgets.teaser.tint}
                      onCopy={onCopy}
                      className={singleDirectOnly ? "col-span-full" : undefined}
                    />
                  ) : (
                    <CompactDirectLinkCard
                      key={item.slug}
                      item={item}
                      isCopied={copiedSlug === item.slug}
                      fullRow={singleDirectOnly}
                      onCopy={onCopy}
                    />
                  ),
                )}
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
