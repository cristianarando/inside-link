"use client";

import React, { useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  BarChart3,
  CalendarClock,
  Check,
  Clock,
  Copy,
  CopyPlus,
  ExternalLink,
  EyeOff,
  GitBranch,
  Globe,
  GripVertical,
  Layers,
  Lock,
  MonitorCheck,
  Pencil,
  Pin,
  QrCode,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { HeroArtworkThumb } from "@/components/hub/hero-artwork-thumb";
import { LinkIcon } from "@/components/ui/icons";
import { Badge, Switch } from "@/components/ui/primitives";
import { formatCategoryFallbackLabel } from "@/lib/categories";
import { getCanonicalHost } from "@/lib/env";
import {
  isSafeEditorialImageUrl,
  resolveEffectiveHeroComposition,
  resolveHubPreset,
} from "@/lib/hub-appearance";
import type { AdminViewMode, LinkDTO } from "@/lib/types/link-dto";
import { cn, formatShortDate } from "@/lib/utils";

export interface LinkCardProps {
  link: LinkDTO;
  categoryLabel?: string;
  viewMode?: AdminViewMode;
  showThumbnails?: boolean;
  activeTag?: string;
  onTagClick?: (tag: string) => void;
  selected?: boolean;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onMoveOrder?: (link: LinkDTO, direction: -1 | 1) => void;
  draggableEnabled?: boolean;
  isDragging?: boolean;
  isDropTarget?: boolean;
  onDragStartLink?: (link: LinkDTO) => void;
  onDragOverLink?: (e: React.DragEvent<HTMLElement>, link: LinkDTO) => void;
  onDragLeaveLink?: (link: LinkDTO) => void;
  onDropLink?: (e: React.DragEvent<HTMLElement>, link: LinkDTO) => void;
  onDragEndLink?: () => void;
  onToggleSelect?: (link: LinkDTO) => void;
  onEdit: (link: LinkDTO) => void;
  onDuplicate?: (link: LinkDTO) => void;
  onDelete: (link: LinkDTO) => void;
  onResetClicks?: (link: LinkDTO) => void;
  onToggleFlags: (
    link: LinkDTO,
    patch: { isActive?: boolean; isPinned?: boolean },
  ) => void;
  onOpenQr?: (link: LinkDTO) => void;
  onOpenAnalytics?: (link: LinkDTO) => void;
}

function renderHealthBadge(link: LinkDTO) {
  if (!link.healthStatus) return null;
  const latencySuffix =
    link.healthLatencyMs !== null ? ` · ${link.healthLatencyMs}ms` : "";

  switch (link.healthStatus) {
    case "healthy":
      return (
        <Badge variant="emerald">
          <Activity className="h-3 w-3" />
          Healthy {link.healthStatusCode ?? 200}
          {latencySuffix}
        </Badge>
      );
    case "redirect":
      return (
        <Badge variant="amber">
          <Activity className="h-3 w-3" />
          Redirect {link.healthStatusCode ?? 302}
          {latencySuffix}
        </Badge>
      );
    case "timeout":
      return (
        <Badge variant="danger">
          <Activity className="h-3 w-3" />
          Timeout
        </Badge>
      );
    case "broken":
    default:
      return (
        <Badge variant="danger">
          <Activity className="h-3 w-3" />
          Broken{link.healthStatusCode ? ` ${link.healthStatusCode}` : ""}
        </Badge>
      );
  }
}

export function LinkCard({
  link,
  categoryLabel,
  viewMode = "grid",
  showThumbnails = true,
  activeTag = "",
  onTagClick,
  selected = false,
  canMoveUp = false,
  canMoveDown = false,
  onMoveOrder,
  draggableEnabled = false,
  isDragging = false,
  isDropTarget = false,
  onDragStartLink,
  onDragOverLink,
  onDragLeaveLink,
  onDropLink,
  onDragEndLink,
  onToggleSelect,
  onEdit,
  onDuplicate,
  onDelete,
  onResetClicks,
  onToggleFlags,
  onOpenQr,
  onOpenAnalytics,
}: LinkCardProps) {
  const [copied, setCopied] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const canonicalHost = getCanonicalHost();
  const resolvedCategoryLabel =
    categoryLabel || formatCategoryFallbackLabel(link.category);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(link.shortUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback
    }
  };

  const maxClicksPct =
    link.maxClicks !== null
      ? Math.min(
          100,
          Math.round((link.clicksCount / Math.max(1, link.maxClicks)) * 100),
        )
      : null;

  const preset =
    link.type === "HUB"
      ? resolveHubPreset(link.hubAppearance, link.category)
      : null;
  const effectiveHero =
    link.type === "HUB"
      ? resolveEffectiveHeroComposition(link.hubAppearance, preset ?? undefined)
      : "minimal";
  const hasArtwork = Boolean(
    link.type === "HUB" &&
    link.hubAppearance?.heroArtwork &&
    (effectiveHero === "conceptual" || effectiveHero === "split"),
  );
  const hasCoverImage = Boolean(
    link.type === "HUB" &&
    link.hubAppearance?.coverImageUrl &&
    isSafeEditorialImageUrl(link.hubAppearance.coverImageUrl) &&
    effectiveHero !== "minimal" &&
    !imgFailed,
  );
  const showVisual =
    showThumbnails &&
    viewMode !== "list" &&
    link.type === "HUB" &&
    (hasArtwork || hasCoverImage);

  const actionControls = (
    <div className="flex items-center gap-0.5">
      {onMoveOrder && (
        <>
          <button
            type="button"
            onClick={() => onMoveOrder(link, -1)}
            disabled={!canMoveUp}
            title="Move earlier in editorial order"
            aria-label={`Move /${link.slug} up`}
            className="cursor-pointer rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-white disabled:pointer-events-none disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onMoveOrder(link, 1)}
            disabled={!canMoveDown}
            title="Move later in editorial order"
            aria-label={`Move /${link.slug} down`}
            className="cursor-pointer rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-white disabled:pointer-events-none disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
        </>
      )}

      <button
        type="button"
        onClick={() => onToggleFlags(link, { isPinned: !link.isPinned })}
        title={link.isPinned ? "Unpin from top" : "Pin to top"}
        aria-label={link.isPinned ? "Unpin link" : "Pin link"}
        className={cn(
          "cursor-pointer rounded-lg p-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
          link.isPinned
            ? "bg-amber-500/15 text-amber-300"
            : "text-zinc-400 hover:bg-zinc-800 hover:text-white",
        )}
      >
        <Pin className="h-3.5 w-3.5" />
      </button>

      {onOpenQr && (
        <button
          type="button"
          onClick={() => onOpenQr(link)}
          title="Generate and download QR code"
          aria-label={`QR code for ${link.slug}`}
          className="cursor-pointer rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
        >
          <QrCode className="h-3.5 w-3.5" />
        </button>
      )}

      {onResetClicks && (
        <button
          type="button"
          onClick={() => onResetClicks(link)}
          title="Reset click telemetry"
          aria-label={`Reset clicks for ${link.slug}`}
          className="cursor-pointer rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      )}

      {onDuplicate && (
        <button
          type="button"
          onClick={() => onDuplicate(link)}
          title="Duplicate link"
          aria-label={`Duplicate ${link.slug}`}
          className="cursor-pointer rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
        >
          <CopyPlus className="h-3.5 w-3.5" />
        </button>
      )}

      <button
        type="button"
        onClick={() => onEdit(link)}
        title="Edit link"
        aria-label={`Edit ${link.slug}`}
        className="cursor-pointer rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={() => onDelete(link)}
        title="Delete link"
        aria-label={`Delete ${link.slug}`}
        className="cursor-pointer rounded-lg p-1.5 text-zinc-400 transition hover:bg-red-950/60 hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );

  const statusBadges = (
    <div className="flex flex-wrap items-center gap-1.5">
      {link.type === "HUB" ? (
        <Badge variant="violet">
          <Layers className="h-3 w-3" />
          HUB ({link.hubLinks?.length ?? 0})
        </Badge>
      ) : (
        <Badge variant="default">DIRECT {link.redirectStatus}</Badge>
      )}

      {viewMode !== "grouped" && (
        <Badge variant="default">{resolvedCategoryLabel}</Badge>
      )}

      {link.isPublic ? (
        <span className="il-accent-pill inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium">
          <Globe className="h-3 w-3" />
          Public /
        </span>
      ) : (
        <Badge variant="default">
          <EyeOff className="h-3 w-3" />
          Unlisted
        </Badge>
      )}

      {link.isNoindex && <Badge variant="amber">noindex</Badge>}
      {link.isPinned && (
        <Badge variant="amber">
          <Pin className="h-3 w-3" />
          Pinned
        </Badge>
      )}
      {link.hasPin && (
        <Badge variant="warning">
          <Lock className="h-3 w-3" />
          PIN
        </Badge>
      )}
      {link.isAgeRestricted && (
        <Badge variant="danger">
          <ShieldAlert className="h-3 w-3" />
          18+
        </Badge>
      )}
      {link.isCloaked && (
        <Badge variant="violet">
          <MonitorCheck className="h-3 w-3" />
          Cloaked
        </Badge>
      )}
      {link.routingRules.length > 0 && (
        <Badge variant="sky">
          <GitBranch className="h-3 w-3" />
          Routing ({link.routingRules.length})
        </Badge>
      )}
      {link.isScheduled && link.startsAt && (
        <Badge variant="sky">
          <CalendarClock className="h-3 w-3" />
          Launches {formatShortDate(link.startsAt)}
        </Badge>
      )}
      {renderHealthBadge(link)}
      {link.isExpired ? (
        <Badge variant="danger">
          <Clock className="h-3 w-3" />
          Expired
        </Badge>
      ) : link.expiresAt ? (
        <Badge variant="default">
          <Clock className="h-3 w-3" />
          Expires {formatShortDate(link.expiresAt)}
        </Badge>
      ) : null}
    </div>
  );

  const tagChips =
    link.tags.length > 0 ? (
      <div className="flex flex-wrap gap-1.5">
        {link.tags.slice(0, 4).map((tag) => {
          const isSelectedTag =
            activeTag.trim().toLowerCase() === tag.toLowerCase();
          return (
            <button
              key={tag}
              type="button"
              aria-pressed={isSelectedTag}
              onClick={() => onTagClick?.(tag)}
              className={cn(
                "cursor-pointer rounded-md border px-2 py-0.5 font-mono text-[10px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
                isSelectedTag
                  ? "il-accent-pill border"
                  : "border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:border-zinc-700 hover:text-zinc-200",
              )}
            >
              #{tag}
            </button>
          );
        })}
      </div>
    ) : null;

  if (viewMode === "list") {
    return (
      <article
        draggable={draggableEnabled}
        onDragStart={(e) => {
          if (!draggableEnabled) return;
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", link.id);
          onDragStartLink?.(link);
        }}
        onDragOver={(e) => onDragOverLink?.(e, link)}
        onDragLeave={() => onDragLeaveLink?.(link)}
        onDrop={(e) => onDropLink?.(e, link)}
        onDragEnd={() => onDragEndLink?.()}
        className={cn(
          "il-themed-card group relative flex min-w-0 flex-col justify-between gap-3 rounded-2xl border px-4 py-3.5 transition lg:flex-row lg:items-center",
          selected
            ? "border-[rgba(var(--il-accent-rgb),0.75)] ring-1 ring-[rgba(var(--il-accent-rgb),0.45)]"
            : isDropTarget
              ? "border-[var(--il-accent)] ring-2 ring-[rgba(var(--il-accent-rgb),0.55)]"
              : link.isPinned
                ? "border-[rgba(var(--il-accent-rgb),0.3)]"
                : "hover:border-[rgba(var(--il-accent-rgb),0.45)]",
          isDragging && "opacity-45",
          (!link.isActive || link.isExpired) && "opacity-75",
        )}
      >
        <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
          {draggableEnabled && (
            <span
              className="mt-1 shrink-0 cursor-grab text-zinc-600 transition group-hover:text-zinc-300 active:cursor-grabbing sm:mt-0"
              title="Drag to reorder"
              aria-hidden="true"
            >
              <GripVertical className="h-4 w-4" />
            </span>
          )}
          {onToggleSelect && (
            <input
              type="checkbox"
              checked={selected}
              onChange={() => onToggleSelect(link)}
              aria-label={`Select /${link.slug}`}
              className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-zinc-700 bg-[var(--il-canvas)] accent-[var(--il-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)] sm:mt-0"
            />
          )}
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-[var(--il-canvas)] text-zinc-200 transition group-hover:border-[rgba(var(--il-accent-rgb),0.45)] group-hover:text-[var(--il-accent-muted)]">
            <LinkIcon name={link.icon} className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-sm font-semibold text-white">
                {link.title}
              </h3>
              <button
                type="button"
                onClick={handleCopy}
                title="Copy short link"
                aria-label={`Copy short link ${canonicalHost}/${link.slug}`}
                className="inline-flex min-w-0 cursor-pointer items-center gap-1 rounded font-mono text-xs text-zinc-400 hover:text-[var(--il-accent-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
              >
                <span className="truncate">/{link.slug}</span>
                {copied ? (
                  <Check className="h-3 w-3 shrink-0 text-[var(--il-accent)]" />
                ) : (
                  <Copy className="h-3 w-3 shrink-0 text-zinc-500" />
                )}
              </button>
              <a
                href={`/${link.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                title="Open link in new tab"
                aria-label={`Open /${link.slug} in new tab`}
                className="shrink-0 text-zinc-500 hover:text-[var(--il-accent-muted)]"
              >
                <ExternalLink className="h-3 w-3" />
              </a>
              <span className="font-mono text-[10.5px] text-zinc-500">
                #{link.sortOrder}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {statusBadges}
              {tagChips}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-2.5 lg:border-t-0 lg:pt-0">
          <button
            type="button"
            onClick={() => onOpenAnalytics?.(link)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
            title="View link analytics"
          >
            <BarChart3 className="h-3.5 w-3.5 text-[var(--il-accent)]" />
            <span>
              {link.clicksCount.toLocaleString("en-US")}
              {link.maxClicks !== null
                ? ` / ${link.maxClicks.toLocaleString("en-US")}`
                : ""}{" "}
              clicks
            </span>
          </button>

          <Switch
            checked={link.isActive}
            onCheckedChange={(checked) =>
              onToggleFlags(link, { isActive: checked })
            }
            ariaLabel={`Toggle active state for ${link.slug}`}
          />

          {actionControls}
        </div>
      </article>
    );
  }

  return (
    <article
      draggable={draggableEnabled}
      onDragStart={(e) => {
        if (!draggableEnabled) return;
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", link.id);
        onDragStartLink?.(link);
      }}
      onDragOver={(e) => onDragOverLink?.(e, link)}
      onDragLeave={() => onDragLeaveLink?.(link)}
      onDrop={(e) => onDropLink?.(e, link)}
      onDragEnd={() => onDragEndLink?.()}
      className={cn(
        "il-themed-card group relative flex min-w-0 max-w-full flex-col justify-between overflow-hidden rounded-2xl border transition",
        selected
          ? "border-[rgba(var(--il-accent-rgb),0.75)] ring-1 ring-[rgba(var(--il-accent-rgb),0.45)]"
          : isDropTarget
            ? "border-[var(--il-accent)] ring-2 ring-[rgba(var(--il-accent-rgb),0.55)]"
            : link.isPinned
              ? "border-[rgba(var(--il-accent-rgb),0.32)] shadow-lg"
              : "hover:border-[rgba(var(--il-accent-rgb),0.45)]",
        isDragging && "opacity-45",
        (!link.isActive || link.isExpired) && "opacity-75",
      )}
    >
      {showVisual && (
        <div
          className={cn(
            "relative aspect-[16/9] w-full overflow-hidden border-b border-white/[0.07]",
            link.hubAppearance?.coverFit === "contain"
              ? "bg-[#06070b]"
              : "bg-[#09090b]",
          )}
        >
          {hasArtwork && link.hubAppearance?.heroArtwork ? (
            <HeroArtworkThumb
              artworkId={link.hubAppearance.heroArtwork}
              uid={`admin-${link.slug}`}
            />
          ) : (
            <img
              src={link.hubAppearance!.coverImageUrl!}
              alt={
                link.hubAppearance?.coverAlt?.trim() || `${link.title} preview`
              }
              loading="lazy"
              decoding="async"
              referrerPolicy={
                link.hubAppearance!.coverImageUrl!.startsWith("https://")
                  ? "no-referrer"
                  : undefined
              }
              onError={() => setImgFailed(true)}
              className={cn(
                "h-full w-full transition duration-300 group-hover:scale-[1.02]",
                link.hubAppearance?.coverFit === "contain"
                  ? "object-contain"
                  : "object-cover",
              )}
            />
          )}
        </div>
      )}

      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="min-w-0">
          <div className="flex min-w-0 items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              {draggableEnabled && (
                <span
                  className="shrink-0 cursor-grab text-zinc-600 transition group-hover:text-zinc-300 active:cursor-grabbing"
                  title="Drag to reorder"
                  aria-hidden="true"
                >
                  <GripVertical className="h-4 w-4" />
                </span>
              )}
              {onToggleSelect && (
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={() => onToggleSelect(link)}
                  aria-label={`Select /${link.slug}`}
                  className="h-4 w-4 shrink-0 cursor-pointer rounded border-zinc-700 bg-[var(--il-canvas)] accent-[var(--il-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
                />
              )}
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-[var(--il-canvas)] text-zinc-200 transition group-hover:border-[rgba(var(--il-accent-rgb),0.45)] group-hover:text-[var(--il-accent-muted)]">
                <LinkIcon name={link.icon} className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-center gap-1.5">
                  <h3 className="truncate text-sm font-semibold text-white">
                    {link.title}
                  </h3>
                  {link.isPinned && (
                    <Pin
                      className="h-3.5 w-3.5 shrink-0 text-amber-400"
                      aria-label="Pinned link"
                    />
                  )}
                </div>
                <div className="mt-0.5 flex min-w-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopy}
                    title="Copy short link"
                    aria-label={`Copy short link ${canonicalHost}/${link.slug}`}
                    className="inline-flex min-w-0 max-w-full cursor-pointer items-center gap-1 rounded font-mono text-xs text-zinc-300 hover:text-[var(--il-accent-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
                  >
                    <span className="min-w-0 truncate">
                      {canonicalHost}/{link.slug}
                    </span>
                    {copied ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[var(--il-accent)]" />
                    ) : (
                      <Copy className="h-3 w-3 shrink-0 text-zinc-500 group-hover:text-zinc-300" />
                    )}
                  </button>
                  <a
                    href={`/${link.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open link in new tab"
                    aria-label={`Open /${link.slug} in new tab`}
                    className="shrink-0 text-zinc-500 hover:text-[var(--il-accent-muted)]"
                  >
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>

            <Switch
              checked={link.isActive}
              onCheckedChange={(checked) =>
                onToggleFlags(link, { isActive: checked })
              }
              ariaLabel={`Toggle active state for ${link.slug}`}
            />
          </div>

          <p className="mt-3 truncate font-mono text-[11px] text-zinc-400">
            {link.type === "HUB"
              ? `Project HUB · ${link.hubLinks?.length ?? 0} blocks · #${link.sortOrder}`
              : `${link.destinationUrl} · #${link.sortOrder}`}
          </p>

          {link.description && (
            <p className="mt-1 line-clamp-2 text-xs text-zinc-400">
              {link.description}
            </p>
          )}

          <div className="mt-3 space-y-2">
            {statusBadges}
            {tagChips}
          </div>
        </div>

        <div className="mt-4 space-y-2 border-t border-white/[0.07] pt-3">
          {maxClicksPct !== null && (
            <div
              className="space-y-1"
              title={`${link.clicksCount} of ${link.maxClicks} max clicks`}
            >
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800/90">
                <div
                  style={{ width: `${maxClicksPct}%` }}
                  className={cn(
                    "h-full rounded-full transition-all",
                    maxClicksPct >= 100
                      ? "bg-red-500"
                      : maxClicksPct >= 85
                        ? "bg-amber-400"
                        : "bg-[var(--il-accent)]",
                  )}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onOpenAnalytics?.(link)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
              title="View link analytics"
            >
              <BarChart3 className="h-3.5 w-3.5 text-[var(--il-accent)]" />
              <span>
                {link.clicksCount.toLocaleString("en-US")}
                {link.maxClicks !== null
                  ? ` / ${link.maxClicks.toLocaleString("en-US")}`
                  : ""}{" "}
                clicks
              </span>
            </button>

            {actionControls}
          </div>
        </div>
      </div>
    </article>
  );
}
