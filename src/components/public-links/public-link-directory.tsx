"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  Lock,
  Pin,
  Search,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { HeroHeader } from "@/components/public-links/hero-header";
import { LinkIcon } from "@/components/ui/icons";
import { Badge, Input, Skeleton } from "@/components/ui/primitives";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import {
  CategorySlugSchema,
  formatCategoryFallbackLabel,
  SEEDED_CATEGORY_MAP,
  type DefaultCategorySlug,
} from "@/lib/categories";
import { getCanonicalHost } from "@/lib/env";
import { resolveThemeTokens, type DirectoryLayout } from "@/lib/themes";
import type {
  PaginatedResult,
  PublicCategoryDTO,
  PublicLinkDTO,
  SiteSettingsDTO,
  LinkType,
} from "@/lib/types/link-dto";
import { cn } from "@/lib/utils";

const KIND_FILTERS: { value: LinkType | "all"; label: string }[] = [
  { value: "all", label: "All formats" },
  { value: "DIRECT", label: "Direct" },
  { value: "HUB", label: "HUB" },
];

const CLIENT_FALLBACK_SETTINGS: SiteSettingsDTO = {
  id: "default",
  displayName: "Cristian Arando",
  headline: "Software & Systems Engineer",
  bio: "Building maintainable software systems through architecture, modularity and thoughtful engineering.",
  avatarUrl: "/brand/author-avatar.png",
  statusText: null,
  statusColor: "emerald",
  statusHref: null,
  themePreset: "obsidian-emerald",
  customAccentHex: null,
  surfaceTone: "obsidian",
  glowIntensity: "subtle",
  cardStyle: "glass",
  directoryLayout: "grouped",
  socialLinks: [],
  resolvedTheme: resolveThemeTokens(),
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function normalizeInitialCategory(
  initialCategory?: string,
  initialKind?: string,
): string {
  const cat = initialCategory?.trim().toLowerCase() ?? "";
  if (cat && cat !== "all") {
    const parsed = CategorySlugSchema.safeParse(cat);
    if (parsed.success) return parsed.data;
  }
  const kindLower = initialKind?.trim().toLowerCase() ?? "";
  if (kindLower && kindLower !== "direct" && kindLower !== "hub") {
    const parsedKind = CategorySlugSchema.safeParse(kindLower);
    if (parsedKind.success) return parsedKind.data;
  }
  return "all";
}

function normalizeInitialKind(initialKind?: string): LinkType | "all" {
  const upper = initialKind?.trim().toUpperCase();
  if (upper === "DIRECT" || upper === "HUB") return upper;
  return "all";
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

export interface PublicLinkDirectoryProps {
  initialPage: PaginatedResult<PublicLinkDTO>;
  publicCategories?: PublicCategoryDTO[];
  siteSettings?: SiteSettingsDTO;
  initialQuery?: string;
  initialCategory?: string;
  initialKind?: string;
  initialTag?: string;
}

export function PublicLinkDirectory({
  initialPage,
  publicCategories,
  siteSettings,
  initialQuery = "",
  initialCategory,
  initialKind,
  initialTag = "",
}: PublicLinkDirectoryProps) {
  const settings = siteSettings ?? CLIENT_FALLBACK_SETTINGS;
  const layout: DirectoryLayout = settings.directoryLayout ?? "grouped";
  const canonicalHost = getCanonicalHost();

  const [items, setItems] = useState<PublicLinkDTO[]>(initialPage.items);
  const [nextCursor, setNextCursor] = useState<string | null>(
    initialPage.nextCursor,
  );
  const [hasNextPage, setHasNextPage] = useState<boolean>(
    initialPage.hasNextPage,
  );

  const [category, setCategory] = useState<string>(() =>
    normalizeInitialCategory(initialCategory, initialKind),
  );
  const [kindFilter, setKindFilter] = useState<LinkType | "all">(() =>
    normalizeInitialKind(initialKind),
  );
  const [activeTag, setActiveTag] = useState<string>(() => initialTag.trim());
  const [searchQuery, setSearchQuery] = useState<string>(() =>
    initialQuery.trim(),
  );

  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(false);
  const [isFetchingNextPage, setIsFetchingNextPage] = useState(false);

  const debouncedQuery = useDebouncedValue(searchQuery, 300);
  const isFirstFetchEffectRef = useRef(true);
  const hasMountedUrlSyncRef = useRef(false);

  const resolvedCategories = useMemo<PublicCategoryDTO[]>(() => {
    if (publicCategories && publicCategories.length > 0) {
      return [...publicCategories].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug),
      );
    }

    // Graceful derived fallback when publicCategories isn't explicitly passed.
    const counts = new Map<string, number>();
    for (const item of initialPage.items) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([slug, count]) => {
        const seeded = SEEDED_CATEGORY_MAP[slug as DefaultCategorySlug];
        return {
          slug,
          label: seeded?.label ?? formatCategoryFallbackLabel(slug),
          description: seeded?.description ?? null,
          icon: seeded?.icon ?? "folder-git-2",
          sortOrder: seeded?.sortOrder ?? 999,
          count,
        };
      })
      .sort(
        (a, b) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug),
      );
  }, [publicCategories, initialPage.items]);

  const categoryMetaMap = useMemo(() => {
    const map = new Map<string, PublicCategoryDTO>();
    for (const cat of resolvedCategories) {
      map.set(cat.slug, cat);
    }
    return map;
  }, [resolvedCategories]);

  const buildPublicQueryUrl = useCallback(
    (cursor?: string | null) => {
      const needsExpandedPage =
        layout === "grouped" || kindFilter !== "all" || Boolean(activeTag);
      const params = new URLSearchParams({
        limit: needsExpandedPage ? "50" : "12",
      });
      if (cursor) params.set("cursor", cursor);
      if (category !== "all") params.set("category", category);
      if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
      return `/api/v1/links/public?${params.toString()}`;
    },
    [category, debouncedQuery, kindFilter, activeTag, layout],
  );

  // Sync URL query string with active category, kind, tag & search filters
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!hasMountedUrlSyncRef.current) {
      hasMountedUrlSyncRef.current = true;
      return;
    }
    const params = new URLSearchParams();
    if (category !== "all") params.set("category", category);
    if (kindFilter !== "all") params.set("kind", kindFilter);
    if (activeTag) params.set("tag", activeTag);
    if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
    const qs = params.toString();
    const nextUrl = qs
      ? `${window.location.pathname}?${qs}`
      : window.location.pathname;
    window.history.replaceState(null, "", nextUrl);
  }, [category, kindFilter, activeTag, debouncedQuery]);

  useEffect(() => {
    if (isFirstFetchEffectRef.current) {
      isFirstFetchEffectRef.current = false;
      return;
    }

    const controller = new AbortController();
    setIsInitialLoading(true);

    fetch(buildPublicQueryUrl(null), { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) return;
        const page = (await res.json()) as PaginatedResult<PublicLinkDTO>;
        setItems(page.items);
        setNextCursor(page.nextCursor);
        setHasNextPage(page.hasNextPage);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsInitialLoading(false);
        }
      });

    return () => controller.abort();
  }, [buildPublicQueryUrl]);

  const handleLoadMore = useCallback(async () => {
    if (!hasNextPage || !nextCursor || isFetchingNextPage || isInitialLoading) {
      return;
    }
    setIsFetchingNextPage(true);
    try {
      const res = await fetch(buildPublicQueryUrl(nextCursor));
      if (!res.ok) return;
      const page = (await res.json()) as PaginatedResult<PublicLinkDTO>;
      setItems((prev) => {
        const seen = new Set(prev.map((i) => i.slug));
        const nextItems = page.items.filter((i) => !seen.has(i.slug));
        return [...prev, ...nextItems];
      });
      setNextCursor(page.nextCursor);
      setHasNextPage(page.hasNextPage);
    } finally {
      setIsFetchingNextPage(false);
    }
  }, [
    hasNextPage,
    nextCursor,
    isFetchingNextPage,
    isInitialLoading,
    buildPublicQueryUrl,
  ]);

  const { sentinelRef } = useInfiniteScroll({
    hasNextPage,
    isFetchingNextPage,
    disabled: isInitialLoading,
    onLoadMore: handleLoadMore,
  });

  const visibleItems = useMemo(() => {
    const normalizedTag = activeTag.trim().toLowerCase();
    return items.filter((item) => {
      if (kindFilter !== "all" && item.type !== kindFilter) return false;
      if (
        normalizedTag &&
        !item.tags.some((t) => t.toLowerCase() === normalizedTag)
      ) {
        return false;
      }
      return true;
    });
  }, [items, kindFilter, activeTag]);

  const hasActiveFilters =
    category !== "all" ||
    kindFilter !== "all" ||
    Boolean(activeTag) ||
    Boolean(searchQuery.trim());

  const clearAllFilters = () => {
    setCategory("all");
    setKindFilter("all");
    setActiveTag("");
    setSearchQuery("");
  };

  const handleCopyShortLink = async (
    e: React.MouseEvent<HTMLButtonElement>,
    item: PublicLinkDTO,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const target = item.shortUrl || `https://${canonicalHost}/${item.slug}`;
    try {
      await navigator.clipboard.writeText(target);
      setCopiedSlug(item.slug);
      setTimeout(() => {
        setCopiedSlug((curr) => (curr === item.slug ? null : curr));
      }, 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleTagClick = (
    e: React.MouseEvent<HTMLButtonElement>,
    tag: string,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveTag((prev) =>
      prev.toLowerCase() === tag.toLowerCase() ? "" : tag,
    );
  };

  // Detect social items already surfaced prominently inside HeroHeader social strip
  const heroSocialSlugs = useMemo(() => {
    const set = new Set<string>();
    for (const s of settings.socialLinks ?? []) {
      const platform = s.platform?.trim().toLowerCase();
      if (platform) set.add(platform);
      const urlLower = s.url.trim().toLowerCase();
      if (urlLower.includes("github.com")) set.add("github");
      if (urlLower.includes("linkedin.com")) set.add("linkedin");
      if (urlLower.includes("x.com") || urlLower.includes("twitter.com")) {
        set.add("twitter");
        set.add("x");
      }
    }
    return set;
  }, [settings.socialLinks]);

  const groupedSections = useMemo(() => {
    if (layout !== "grouped") return [];

    const byCategory = new Map<string, PublicLinkDTO[]>();
    const isUnfilteredOverview =
      category === "all" &&
      kindFilter === "all" &&
      !activeTag &&
      !debouncedQuery.trim();

    for (const item of visibleItems) {
      if (
        isUnfilteredOverview &&
        item.category === "social" &&
        heroSocialSlugs.has(item.slug.toLowerCase())
      ) {
        continue;
      }
      const list = byCategory.get(item.category);
      if (list) list.push(item);
      else byCategory.set(item.category, [item]);
    }

    return Array.from(byCategory.entries())
      .map(([catSlug, groupItems]) => {
        const meta = categoryMetaMap.get(catSlug);
        const seeded = SEEDED_CATEGORY_MAP[catSlug as DefaultCategorySlug];
        return {
          slug: catSlug,
          label:
            meta?.label ??
            seeded?.label ??
            formatCategoryFallbackLabel(catSlug),
          description: meta?.description ?? seeded?.description ?? null,
          icon: meta?.icon ?? seeded?.icon ?? "folder-git-2",
          sortOrder: meta?.sortOrder ?? seeded?.sortOrder ?? 999,
          items: groupItems,
        };
      })
      .sort(
        (a, b) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug),
      );
  }, [
    layout,
    category,
    kindFilter,
    activeTag,
    debouncedQuery,
    visibleItems,
    heroSocialSlugs,
    categoryMetaMap,
  ]);

  const containerLayoutClass =
    layout === "list"
      ? "flex flex-col gap-3"
      : layout === "grid" || layout === "grouped"
        ? "grid grid-cols-1 gap-4 sm:grid-cols-2"
        : "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3";

  const renderLinkCard = (
    item: PublicLinkDTO,
    allowWideBentoSpotlight: boolean,
  ) => {
    const isCopied = copiedSlug === item.slug;
    const isBentoSpotlight = allowWideBentoSpotlight && item.isPinned;
    const itemTokens = item.theme
      ? resolveThemeTokens(settings, item.theme)
      : null;
    const cardAccentStyle = itemTokens
      ? ({
          "--card-accent-rgb": itemTokens.accentRgb,
        } as React.CSSProperties)
      : undefined;

    if (layout === "list") {
      return (
        <a
          key={item.slug}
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

          <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
            <div className="flex items-center gap-1.5">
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
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => handleCopyShortLink(e, item)}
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
          </div>
        </a>
      );
    }

    return (
      <a
        key={item.slug}
        href={`/${item.slug}`}
        style={cardAccentStyle}
        className={cn(
          "il-themed-card group relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
          isBentoSpotlight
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
                onClick={(e) => handleCopyShortLink(e, item)}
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
                  onClick={(e) => handleTagClick(e, tag)}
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
      </a>
    );
  };

  let remainingBentoSpotlights = 2;

  return (
    <div className="min-w-0">
      <HeroHeader siteSettings={settings} />

      <div className="space-y-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex flex-wrap gap-1.5"
              role="tablist"
              aria-label="Link categories"
            >
              <button
                key="all"
                type="button"
                role="tab"
                aria-selected={category === "all"}
                onClick={() => setCategory("all")}
                className={cn(
                  "cursor-pointer rounded-xl px-3.5 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
                  category === "all"
                    ? "il-accent-btn font-semibold shadow-sm"
                    : "border border-zinc-800 bg-[var(--il-card)]/90 text-zinc-300 hover:border-zinc-700 hover:text-white",
                )}
              >
                All
              </button>
              {resolvedCategories.map((tab) => {
                const active = category === tab.slug;
                return (
                  <button
                    key={tab.slug}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(tab.slug)}
                    className={cn(
                      "cursor-pointer rounded-xl px-3.5 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
                      active
                        ? "il-accent-btn font-semibold shadow-sm"
                        : "border border-zinc-800 bg-[var(--il-card)]/90 text-zinc-300 hover:border-zinc-700 hover:text-white",
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div
              className="inline-flex items-center rounded-xl border border-zinc-800 bg-[var(--il-canvas)]/90 p-0.5"
              role="group"
              aria-label="Link format filter"
            >
              {KIND_FILTERS.map((kf) => {
                const active = kindFilter === kf.value;
                return (
                  <button
                    key={kf.value}
                    type="button"
                    onClick={() => setKindFilter(kf.value)}
                    className={cn(
                      "cursor-pointer rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
                      active
                        ? "bg-[var(--il-elevated)] text-white"
                        : "text-zinc-400 hover:text-zinc-200",
                    )}
                  >
                    {kf.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative w-full shrink-0 lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search links, slugs, or tags..."
              aria-label="Search public directory"
              className="pl-9"
            />
          </div>
        </div>

        {(activeTag || hasActiveFilters) && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              {activeTag ? (
                <span className="il-accent-pill inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px]">
                  <Tag className="h-3 w-3" />#{activeTag}
                  <button
                    type="button"
                    onClick={() => setActiveTag("")}
                    aria-label={`Clear tag filter ${activeTag}`}
                    className="ml-0.5 cursor-pointer rounded hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ) : null}
              <span className="text-zinc-400">
                Showing {visibleItems.length}{" "}
                {visibleItems.length === 1 ? "link" : "links"}
              </span>
            </div>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearAllFilters}
                className="cursor-pointer text-xs font-medium text-zinc-300 transition hover:text-[var(--il-accent-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
              >
                Reset filters
              </button>
            ) : null}
          </div>
        )}

        {isInitialLoading ? (
          <div className={containerLayoutClass}>
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton
                key={i}
                className={cn(
                  layout === "list" ? "h-20 w-full" : "h-36 w-full",
                  layout === "bento" && i === 0 && "sm:col-span-2",
                )}
              />
            ))}
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="il-themed-card rounded-2xl border p-10 text-center">
            <p className="text-sm font-medium text-zinc-200">
              No public links found for this filter.
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              Try selecting another category, clearing the tag filter, or
              updating your search query.
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearAllFilters}
                className="il-accent-btn mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
              >
                Show all public links
              </button>
            ) : null}
          </div>
        ) : layout === "grouped" && groupedSections.length > 0 ? (
          <>
            <div className="space-y-8">
              {groupedSections.map((section) => (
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
                          <p className="text-xs text-zinc-400">
                            {section.description}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <span className="self-start rounded-full border border-zinc-800 bg-[var(--il-canvas)] px-2.5 py-0.5 font-mono text-[11px] text-zinc-400 sm:self-center">
                      {section.items.length}{" "}
                      {section.items.length === 1 ? "item" : "items"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {section.items.map((item) => renderLinkCard(item, false))}
                  </div>
                </section>
              ))}
            </div>

            {hasNextPage && (
              <div
                ref={sentinelRef}
                aria-hidden="true"
                className="h-6 w-full"
              />
            )}
          </>
        ) : (
          <>
            <div className={containerLayoutClass}>
              {visibleItems.map((item) => {
                const allowWide =
                  layout === "bento" &&
                  item.isPinned &&
                  remainingBentoSpotlights > 0;
                if (allowWide) remainingBentoSpotlights--;
                return renderLinkCard(item, allowWide);
              })}

              {isFetchingNextPage &&
                Array.from({ length: 2 }).map((_, i) => (
                  <Skeleton key={`pub-sk-${i}`} className="h-36 w-full" />
                ))}
            </div>

            {hasNextPage && (
              <div
                ref={sentinelRef}
                aria-hidden="true"
                className="h-6 w-full"
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
