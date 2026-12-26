"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Image as ImageIcon, Search, Tag, X } from "lucide-react";
import { HeroHeader } from "@/components/public-links/hero-header";
import {
  GroupedCategorySections,
  PublicLinkCard,
  type PublicCategoryGroup,
} from "@/components/public-links/public-link-cards";
import {
  ProWidgetsBottomDock,
  ProWidgetsTopRow,
} from "@/components/widgets/pro-widgets-dock";
import { Input, Skeleton } from "@/components/ui/primitives";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { computeBentoPlan } from "@/lib/bento-packer";
import {
  CategorySlugSchema,
  formatCategoryFallbackLabel,
  SEEDED_CATEGORY_MAP,
  type DefaultCategorySlug,
} from "@/lib/categories";
import { directoryUrl } from "@/lib/directory-url";
import { getCanonicalHost } from "@/lib/env";
import {
  DEFAULT_PRO_WIDGETS_CONFIG,
  type PublicSiteMetrics,
} from "@/lib/pro-widgets";
import { resolveThemeTokens, type DirectoryLayout } from "@/lib/themes";
import type {
  LinkType,
  PaginatedResult,
  PublicCategoryDTO,
  PublicLinkDTO,
  SiteSettingsDTO,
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
  themePreset: "arctic-mono",
  customAccentHex: null,
  surfaceTone: "obsidian",
  glowIntensity: "subtle",
  cardStyle: "glass",
  directoryLayout: "grouped",
  showProjectThumbnails: true,
  backgroundStyle: "minimal",
  backgroundImageUrl: null,
  backgroundScrimOpacity: 62,
  backgroundBlur: 0,
  fontPair: "geist-jetbrains",
  ambientParticles: "none",
  titleEffect: "static",
  heroStyle: "compact",
  heroBannerUrl: null,
  socialChipsStyle: "default",
  scrollAutoActivate: false,
  stickyMobileBar: false,
  vcardEnabled: true,
  proWidgets: DEFAULT_PRO_WIDGETS_CONFIG,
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

export interface PublicLinkDirectoryProps {
  initialPage: PaginatedResult<PublicLinkDTO> | null;
  publicCategories?: PublicCategoryDTO[];
  siteSettings?: SiteSettingsDTO;
  publicMetrics?: PublicSiteMetrics;
  initialQuery?: string;
  initialCategory?: string;
  initialKind?: string;
  initialTag?: string;
}

export function PublicLinkDirectory({
  initialPage,
  publicCategories,
  siteSettings,
  publicMetrics,
  initialQuery = "",
  initialCategory,
  initialKind,
  initialTag = "",
}: PublicLinkDirectoryProps) {
  const settings = siteSettings ?? CLIENT_FALLBACK_SETTINGS;
  const layout: DirectoryLayout = settings.directoryLayout ?? "grouped";
  const canonicalHost = getCanonicalHost();

  const [items, setItems] = useState<PublicLinkDTO[]>(initialPage?.items ?? []);
  const [nextCursor, setNextCursor] = useState<string | null>(
    initialPage?.nextCursor ?? null,
  );
  const [hasNextPage, setHasNextPage] = useState<boolean>(
    initialPage?.hasNextPage ?? false,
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
  const [showThumbnails, setShowThumbnails] = useState<boolean>(
    settings.showProjectThumbnails ?? true,
  );
  const [loadState, setLoadState] = useState<"ready" | "loading" | "error">(
    initialPage ? "ready" : "error",
  );
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    setShowThumbnails(settings.showProjectThumbnails ?? true);
  }, [settings.showProjectThumbnails]);
  const [nextPageState, setNextPageState] = useState<
    "idle" | "loading" | "error"
  >("idle");
  const isFetchingNextPage = nextPageState === "loading";

  const debouncedQuery = useDebouncedValue(searchQuery, 300);
  const isInitialLoading =
    loadState === "loading" || searchQuery.trim() !== debouncedQuery.trim();
  const nextPageRequest = useRef<AbortController | null>(null);
  const isFirstFetchEffectRef = useRef(true);
  const hasMountedUrlSyncRef = useRef(false);

  const resolvedCategories = useMemo<PublicCategoryDTO[]>(() => {
    if (publicCategories && publicCategories.length > 0) {
      return [...publicCategories].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug),
      );
    }

    const counts = new Map<string, number>();
    for (const item of initialPage?.items ?? []) {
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
  }, [publicCategories, initialPage]);

  const categoryMetaMap = useMemo(() => {
    const map = new Map<string, PublicCategoryDTO>();
    for (const cat of resolvedCategories) {
      map.set(cat.slug, cat);
    }
    return map;
  }, [resolvedCategories]);

  const buildPublicQueryUrl = useCallback(
    (cursor?: string | null) => {
      const params = new URLSearchParams({
        limit: "50",
      });
      if (cursor) params.set("cursor", cursor);
      if (category !== "all") params.set("category", category);
      if (kindFilter !== "all") params.set("type", kindFilter);
      if (activeTag.trim()) params.set("tag", activeTag.trim());
      if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
      return `/api/v1/links/public?${params.toString()}`;
    },
    [category, debouncedQuery, kindFilter, activeTag],
  );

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
    const nextUrl = directoryUrl(new URL(window.location.href), params);
    window.history.replaceState(null, "", nextUrl);
  }, [category, kindFilter, activeTag, debouncedQuery]);

  // A cursor only belongs to the filter set that issued it.
  useEffect(() => {
    setNextPageState("idle");
    return () => {
      nextPageRequest.current?.abort();
      nextPageRequest.current = null;
    };
  }, [buildPublicQueryUrl]);

  useEffect(() => {
    if (isFirstFetchEffectRef.current) {
      isFirstFetchEffectRef.current = false;
      return;
    }

    const controller = new AbortController();
    setLoadState("loading");
    setItems([]);
    setNextCursor(null);
    setHasNextPage(false);

    fetch(buildPublicQueryUrl(null), { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok)
          throw new Error(`Directory request failed (${res.status})`);
        const page = (await res.json()) as PaginatedResult<PublicLinkDTO>;
        if (controller.signal.aborted) return;
        setItems(page.items);
        setNextCursor(page.nextCursor);
        setHasNextPage(page.hasNextPage);
        setLoadState("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadState("error");
      });

    return () => controller.abort();
  }, [buildPublicQueryUrl, retry]);

  const handleLoadMore = useCallback(async () => {
    if (
      !hasNextPage ||
      !nextCursor ||
      nextPageRequest.current ||
      isFetchingNextPage ||
      isInitialLoading
    ) {
      return;
    }
    const controller = new AbortController();
    nextPageRequest.current = controller;
    setNextPageState("loading");
    try {
      const res = await fetch(buildPublicQueryUrl(nextCursor), {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`Page request failed (${res.status})`);
      const page = (await res.json()) as PaginatedResult<PublicLinkDTO>;
      if (controller.signal.aborted) return;
      setItems((prev) => {
        const seen = new Set(prev.map((i) => i.slug));
        const nextItems = page.items.filter((i) => !seen.has(i.slug));
        return [...prev, ...nextItems];
      });
      setNextCursor(page.nextCursor);
      setHasNextPage(page.hasNextPage);
      setNextPageState("idle");
    } catch {
      if (!controller.signal.aborted) setNextPageState("error");
    } finally {
      if (nextPageRequest.current === controller)
        nextPageRequest.current = null;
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
    disabled: isInitialLoading || nextPageState === "error",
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

  const handleCopyShortLink = useCallback(
    async (e: React.MouseEvent<HTMLButtonElement>, item: PublicLinkDTO) => {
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
    },
    [canonicalHost],
  );

  const handleTagClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>, tag: string) => {
      e.preventDefault();
      e.stopPropagation();
      setActiveTag((prev) =>
        prev.toLowerCase() === tag.toLowerCase() ? "" : tag,
      );
    },
    [],
  );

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

  const groupedSections = useMemo<PublicCategoryGroup[]>(() => {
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

  const hasCoverThumbnails = useMemo(
    () =>
      visibleItems.some(
        (item) =>
          item.type === "HUB" &&
          !item.hasPin &&
          !item.isScheduled &&
          Boolean(item.heroArtwork || item.coverImageUrl),
      ),
    [visibleItems],
  );

  const containerLayoutClass =
    layout === "list"
      ? "flex flex-col gap-3"
      : layout === "kinetic"
        ? "mx-auto flex max-w-2xl flex-col gap-4"
        : layout === "grid"
          ? "grid grid-cols-1 gap-4 sm:grid-cols-2"
          : layout === "grouped"
            ? "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
            : "grid grid-cols-1 gap-4 sm:grid-cols-2 sm:grid-flow-dense lg:grid-cols-3 lg:grid-flow-dense";

  const bentoPlan = useMemo(
    () =>
      layout === "bento"
        ? computeBentoPlan(visibleItems, showThumbnails)
        : new Map(),
    [layout, visibleItems, showThumbnails],
  );

  return (
    <div className="min-w-0">
      <HeroHeader siteSettings={settings} />

      <ProWidgetsTopRow settings={settings} publicMetrics={publicMetrics} />

      <div className="space-y-3 sm:space-y-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="directory-categories flex flex-wrap gap-1.5"
              role="group"
              aria-label="Link categories"
            >
              <button
                key="all"
                type="button"
                aria-pressed={category === "all"}
                onClick={() => setCategory("all")}
                className={cn(
                  "cursor-pointer rounded-xl px-3.5 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
                  category === "all"
                    ? "il-accent-btn font-semibold shadow-sm"
                    : "il-chip-idle border",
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
                    aria-pressed={active}
                    onClick={() => setCategory(tab.slug)}
                    className={cn(
                      "cursor-pointer rounded-xl px-3.5 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
                      active
                        ? "il-accent-btn font-semibold shadow-sm"
                        : "il-chip-idle border",
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div
              className="il-surface-input inline-flex items-center rounded-xl border p-0.5"
              role="group"
              aria-label="Link format filter"
            >
              {KIND_FILTERS.map((kf) => {
                const active = kindFilter === kf.value;
                return (
                  <button
                    key={kf.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setKindFilter(kf.value)}
                    className={cn(
                      "cursor-pointer rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
                      active
                        ? "il-accent-btn font-semibold"
                        : "il-text-muted hover:opacity-100",
                    )}
                  >
                    {kf.label}
                  </button>
                );
              })}
            </div>

            {layout !== "list" && hasCoverThumbnails ? (
              <button
                type="button"
                onClick={() => setShowThumbnails((prev) => !prev)}
                aria-pressed={showThumbnails}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
                  showThumbnails
                    ? "il-accent-pill border"
                    : "il-chip-idle border",
                )}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                {showThumbnails ? "Covers: On" : "Covers: Off"}
              </button>
            ) : null}
          </div>

          <div className="relative w-full shrink-0 lg:w-72">
            <Search className="il-text-subtle pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search links, slugs, or tags..."
              aria-label="Search public directory"
              className="il-surface-input pl-9"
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
              {!isInitialLoading && loadState === "ready" && (
                <span className="il-text-muted" role="status">
                  Showing {visibleItems.length}{" "}
                  {visibleItems.length === 1 ? "link" : "links"}
                </span>
              )}
            </div>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearAllFilters}
                className="il-text-muted cursor-pointer text-xs font-medium transition hover:text-[var(--il-accent-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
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
                  layout === "bento" &&
                    i === 0 &&
                    "sm:col-span-2 lg:row-span-2 lg:h-full",
                  layout === "bento" && i > 0 && "lg:row-span-1",
                )}
              />
            ))}
          </div>
        ) : loadState === "error" ? (
          <div
            role="alert"
            className="il-themed-card rounded-2xl border p-8 text-center"
          >
            <p className="il-text-primary text-sm">
              Couldn’t load the links. Please try again.
            </p>
            <button
              type="button"
              className="il-accent-btn mt-4 cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold"
              onClick={() => setRetry((n) => n + 1)}
            >
              Retry
            </button>
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="il-themed-card rounded-2xl border p-10 text-center">
            <p className="il-text-primary text-sm font-medium">
              No public links found for this filter.
            </p>
            <p className="il-text-muted mt-1 text-xs">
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
        ) : layout === "grouped" ? (
          groupedSections.length > 0 ? (
            <>
              <GroupedCategorySections
                sections={groupedSections}
                settings={settings}
                canonicalHost={canonicalHost}
                copiedSlug={copiedSlug}
                activeTag={activeTag}
                showThumbnails={showThumbnails}
                onCopy={handleCopyShortLink}
                onTagClick={handleTagClick}
              />
            </>
          ) : (
            <div className="il-themed-card rounded-2xl border p-10 text-center">
              <p className="il-text-primary text-sm font-medium">
                All matching profiles are displayed in your header above.
              </p>
              <p className="il-text-muted mt-1 text-xs">
                Select a category or search to explore additional resources.
              </p>
            </div>
          )
        ) : (
          <>
            <h2 className="sr-only">Public Links &amp; Projects Directory</h2>
            <div className={containerLayoutClass}>
              {visibleItems.map((item, idx) => {
                const slot = bentoPlan.get(item.slug);
                const allowWide = Boolean(slot?.isSpotlight);
                return (
                  <PublicLinkCard
                    key={item.slug}
                    item={item}
                    index={idx}
                    layout={layout}
                    settings={settings}
                    canonicalHost={canonicalHost}
                    isCopied={copiedSlug === item.slug}
                    activeTag={activeTag}
                    allowWideBentoSpotlight={allowWide}
                    bentoSlot={slot}
                    showThumbnails={showThumbnails}
                    onCopy={handleCopyShortLink}
                    onTagClick={handleTagClick}
                  />
                );
              })}

              {isFetchingNextPage &&
                Array.from({ length: 2 }).map((_, i) => (
                  <Skeleton key={`pub-sk-${i}`} className="h-36 w-full" />
                ))}
            </div>
          </>
        )}
        {!isInitialLoading &&
          loadState === "ready" &&
          hasNextPage &&
          (nextPageState === "error" ? (
            <div className="il-text-muted flex flex-wrap items-center justify-center gap-3 py-4 text-sm">
              <span role="alert">Couldn’t load more links.</span>
              <button
                type="button"
                onClick={handleLoadMore}
                className="il-accent-btn cursor-pointer rounded-xl px-4 py-2 font-semibold"
              >
                Retry loading more
              </button>
            </div>
          ) : (
            <div ref={sentinelRef} aria-hidden="true" className="h-6 w-full" />
          ))}
      </div>

      <ProWidgetsBottomDock settings={settings} />
    </div>
  );
}
