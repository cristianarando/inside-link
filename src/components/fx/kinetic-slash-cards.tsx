"use client";

import React, { useState } from "react";
import { ArrowUpRight, Check, Clock, Copy, Pin } from "lucide-react";
import { HeroArtworkThumb } from "@/components/hub/hero-artwork-thumb";
import { LinkIcon } from "@/components/ui/icons";
import { Badge } from "@/components/ui/primitives";
import type { BentoSlotPlan } from "@/lib/bento-packer";
import { useScrollCenterActivation } from "./use-scroll-center-activation";
import type { PublicLinkDTO } from "@/lib/types/link-dto";
import { cn } from "@/lib/utils";

export interface KineticSlashCardProps {
  item: PublicLinkDTO;
  index: number;
  isStaggered?: boolean;
  bentoSlot?: BentoSlotPlan;
  isCopied: boolean;
  activeTag: string;
  showThumbnails: boolean;
  scrollAutoActivate: boolean;
  cardAccentStyle?: React.CSSProperties;
  accentRgb?: string;
  onCopy: (e: React.MouseEvent<HTMLButtonElement>, item: PublicLinkDTO) => void;
  onTagClick: (e: React.MouseEvent<HTMLButtonElement>, tag: string) => void;
}

export function KineticSlashCard({
  item,
  index,
  isStaggered = false,
  bentoSlot,
  isCopied,
  activeTag,
  showThumbnails,
  scrollAutoActivate,
  cardAccentStyle,
  accentRgb,
  onCopy,
  onTagClick,
}: KineticSlashCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const { ref, isCenterActive } =
    useScrollCenterActivation<HTMLElement>(scrollAutoActivate);

  const hasCover = Boolean(
    showThumbnails &&
    item.type === "HUB" &&
    !item.hasPin &&
    !item.isAgeRestricted &&
    !item.isScheduled &&
    (item.heroArtwork || (item.coverImageUrl && !imgFailed)),
  );
  const isSpotlight = Boolean(bentoSlot?.isSpotlight && hasCover);
  const effectiveRgb = accentRgb ?? "var(--il-accent-rgb)";

  return (
    <article
      ref={ref}
      style={cardAccentStyle}
      data-kinetic-active={isCenterActive ? "true" : undefined}
      className={cn(
        "il-themed-card il-kinetic-card group relative flex min-w-0 flex-col justify-between overflow-hidden rounded-sm border border-l-[3px] border-l-[var(--il-accent)] transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
        isStaggered && index % 2 === 1 && "sm:ml-5",
        isSpotlight
          ? "sm:col-span-2 lg:row-span-2"
          : bentoSlot?.rowSpan === 2
            ? "lg:row-span-2"
            : "",
      )}
    >
      <a className="directory-card-link" href={`/${item.slug}`}>
        <span className="sr-only">{item.title}</span>
      </a>

      {hasCover ? (
        <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-white/10 bg-[#05060a]">
          {item.heroArtwork ? (
            <HeroArtworkThumb
              artworkId={item.heroArtwork}
              uid={`ks-${item.slug}`}
            />
          ) : item.coverImageUrl ? (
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
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
            />
          ) : null}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage: `linear-gradient(180deg, transparent 45%, rgba(${effectiveRgb}, 0.16) 100%)`,
            }}
          />
        </div>
      ) : null}

      <div className="relative flex flex-1 flex-col justify-between gap-2.5 p-3.5 sm:p-4">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <span className="il-icon-box flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border transition group-hover:border-[var(--il-accent)] group-hover:text-[var(--il-accent)] group-data-[kinetic-active=true]:border-[var(--il-accent)] group-data-[kinetic-active=true]:text-[var(--il-accent)]">
              <LinkIcon name={item.icon} className="h-4 w-4" />
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {item.eyebrow || item.type === "HUB" ? (
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.09em] text-[var(--il-accent-muted)]">
                    {item.eyebrow?.trim() || "Interactive HUB"}
                  </span>
                ) : null}
                {item.isPinned ? (
                  <span className="il-accent-pill inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-[10px] font-semibold">
                    <Pin className="h-2.5 w-2.5" />
                    Featured
                  </span>
                ) : null}
              </div>

              <h3 className="il-display-font il-text-primary mt-0.5 line-clamp-1 text-base font-semibold tracking-tight">
                {item.title}
              </h3>

              <p className="il-text-subtle truncate font-mono text-[11px]">
                /{item.slug}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => onCopy(e, item)}
              aria-label={`Copy short link for ${item.title}`}
              title="Copy short link"
              className="il-chip-idle inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border transition hover:border-[var(--il-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
            >
              {isCopied ? (
                <Check className="h-3.5 w-3.5 text-[var(--il-accent)]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {item.isScheduled ? (
          <div>
            <Badge variant="sky">
              <Clock className="h-3 w-3" />
              Launching soon
            </Badge>
          </div>
        ) : null}

        {item.description ? (
          <p className="il-text-muted line-clamp-2 text-xs leading-relaxed">
            {item.description}
          </p>
        ) : null}

        {item.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {item.tags.slice(0, 3).map((tag) => {
              const selected = activeTag.toLowerCase() === tag.toLowerCase();
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={selected}
                  onClick={(e) => onTagClick(e, tag)}
                  className={cn(
                    "cursor-pointer rounded-sm border px-2 py-0.5 font-mono text-[10px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
                    selected ? "il-accent-pill border" : "il-chip-idle",
                  )}
                >
                  #{tag}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* Independent bottom slash bar with left-to-right solid accent wipe */}
      <div className="il-kinetic-slash-bar relative overflow-hidden border-t border-white/10 px-3.5 py-2">
        <div className="il-kinetic-slash-bar-label relative z-10 flex items-center justify-between font-mono text-[11px] uppercase tracking-wider">
          <span className="truncate font-semibold">{item.title}</span>
          <span className="inline-flex shrink-0 items-center gap-1">
            {item.type === "HUB" ? "Explore" : "Open"}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </article>
  );
}
