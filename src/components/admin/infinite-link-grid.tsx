"use client";

import type { SiteSettingsDTO } from "@/lib/types/link-dto";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import dynamic from "next/dynamic";
import { Link2Off } from "lucide-react";
import { LinkIcon } from "@/components/ui/icons";
import { Button, ConfirmDialog, Skeleton } from "@/components/ui/primitives";
import { useAdminGridListeners } from "@/hooks/use-admin-grid-listeners";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import {
  formatCategoryFallbackLabel,
  SEEDED_CATEGORY_MAP,
  type DefaultCategorySlug,
} from "@/lib/categories";
import { getCanonicalHost } from "@/lib/env";
import type {
  AdminViewMode,
  BulkLinkAction,
  CategoryDTO,
  LinkCategory,
  LinkDTO,
  LinkStatusFilter,
  LinkType,
  LinkVisibilityFilter,
  PaginatedResult,
} from "@/lib/types/link-dto";
import { AdminToolbar } from "./admin-toolbar";
import { BulkActionBar } from "./bulk-action-bar";
import { LinkCard } from "./link-card";

const DynamicLinkFormModal = dynamic(
  () => import("./link-form-modal").then((m) => m.LinkFormModal),
  { ssr: false },
);
const DynamicCategoryManagerModal = dynamic(
  () => import("./category-manager-modal").then((m) => m.CategoryManagerModal),
  { ssr: false },
);
const DynamicQrCodeModal = dynamic(
  () => import("./qr-modal").then((m) => m.QrCodeModal),
  { ssr: false },
);
const DynamicAnalyticsDrawer = dynamic(
  () => import("./analytics-drawer").then((m) => m.AnalyticsDrawer),
  { ssr: false },
);

export function sortLinksByKeyset(items: LinkDTO[]): LinkDTO[] {
  return [...items].sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) {
      return a.sortOrder - b.sortOrder;
    }
    return b.id.localeCompare(a.id);
  });
}

export interface InfiniteLinkGridProps {
  studioSettings?: SiteSettingsDTO;
  initialPage: PaginatedResult<LinkDTO>;
  initialCategories?: CategoryDTO[];
  onOpenQr?: (link: LinkDTO) => void;
  onOpenAnalytics?: (link: LinkDTO) => void;
}

export function InfiniteLinkGrid({
  studioSettings,
  initialPage,
  initialCategories = [],
  onOpenQr,
  onOpenAnalytics,
}: InfiniteLinkGridProps) {
  const canonicalHost = getCanonicalHost();
  const [items, setItems] = useState<LinkDTO[]>(initialPage.items);
  const [categories, setCategories] =
    useState<CategoryDTO[]>(initialCategories);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [bulkCategoryTarget, setBulkCategoryTarget] = useState<string>("");
  const [nextCursor, setNextCursor] = useState<string | null>(
    initialPage.nextCursor,
  );
  const [hasNextPage, setHasNextPage] = useState<boolean>(
    initialPage.hasNextPage,
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    LinkCategory | "all"
  >("all");
  const [selectedStatus, setSelectedStatus] = useState<LinkStatusFilter>("all");
  const [selectedType, setSelectedType] = useState<LinkType | "all">("all");
  const [selectedVisibility, setSelectedVisibility] =
    useState<LinkVisibilityFilter>("all");
  const [activeTag, setActiveTag] = useState("");
  const [viewMode, setViewMode] = useState<AdminViewMode>(() => {
    const dirLayout = studioSettings?.directoryLayout;
    if (dirLayout === "list") return "list";
    if (dirLayout === "grid") return "grid";
    return "grouped";
  });
  const [showThumbnails, setShowThumbnails] = useState<boolean>(
    studioSettings?.showProjectThumbnails ?? true,
  );

  const [isInitialLoading, setIsInitialLoading] = useState(false);
  const [isFetchingNextPage, setIsFetchingNextPage] = useState(false);
  const [draggedLinkId, setDraggedLinkId] = useState<string | null>(null);
  const [dropTargetLinkId, setDropTargetLinkId] = useState<string | null>(null);
  const [dragScopeKey, setDragScopeKey] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<LinkDTO | null>(null);
  const [duplicatingLink, setDuplicatingLink] = useState<LinkDTO | null>(null);
  const [linkToDelete, setLinkToDelete] = useState<LinkDTO | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [linkToResetClicks, setLinkToResetClicks] = useState<LinkDTO | null>(
    null,
  );
  const [isResettingClicks, setIsResettingClicks] = useState(false);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkRunning, setIsBulkRunning] = useState(false);
  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);
  const [isHealthScanning, setIsHealthScanning] = useState(false);

  const [qrLink, setQrLink] = useState<LinkDTO | null>(null);
  const [analyticsLink, setAnalyticsLink] = useState<LinkDTO | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const debouncedQuery = useDebouncedValue(searchQuery, 300);
  const isFirstRenderRef = useRef(true);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2800);
  }, []);

  const buildQueryUrl = useCallback(
    (cursor?: string | null) => {
      const params = new URLSearchParams({
        limit: viewMode === "grouped" ? "50" : "12",
      });
      if (cursor) params.set("cursor", cursor);
      if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
      if (selectedCategory !== "all") params.set("category", selectedCategory);
      if (selectedStatus !== "all") params.set("status", selectedStatus);
      if (selectedType !== "all") params.set("type", selectedType);
      if (selectedVisibility !== "all")
        params.set("visibility", selectedVisibility);
      if (activeTag.trim()) params.set("tag", activeTag.trim());
      return `/api/v1/links?${params.toString()}`;
    },
    [
      debouncedQuery,
      selectedCategory,
      selectedStatus,
      selectedType,
      selectedVisibility,
      activeTag,
      viewMode,
    ],
  );

  const refreshFirstPage = useCallback(async () => {
    try {
      const res = await fetch(buildQueryUrl(null));
      if (!res.ok) return;
      const page = (await res.json()) as PaginatedResult<LinkDTO>;
      setItems(page.items);
      setNextCursor(page.nextCursor);
      setHasNextPage(page.hasNextPage);
    } catch {
      // Ignore refresh error
    }
  }, [buildQueryUrl]);

  const handleOpenNewLink = useCallback(() => {
    setEditingLink(null);
    setDuplicatingLink(null);
    setModalOpen(true);
  }, []);

  const handleOpenEditLink = useCallback((target: LinkDTO) => {
    setEditingLink(target);
    setDuplicatingLink(null);
    setModalOpen(true);
  }, []);

  useAdminGridListeners({
    items,
    refreshFirstPage,
    searchInputRef,
    hasOpenOverlay: Boolean(
      modalOpen ||
      categoryModalOpen ||
      qrLink ||
      analyticsLink ||
      linkToDelete ||
      linkToResetClicks ||
      bulkDeleteConfirmOpen,
    ),
    onOpenNewLink: handleOpenNewLink,
    onOpenEditLink: handleOpenEditLink,
  });

  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }

    const controller = new AbortController();
    setIsInitialLoading(true);
    fetch(buildQueryUrl(null), { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) return;
        const page = (await res.json()) as PaginatedResult<LinkDTO>;
        setItems(page.items);
        setNextCursor(page.nextCursor);
        setHasNextPage(page.hasNextPage);
        setSelectedIds(new Set());
      })
      .catch(() => undefined)
      .finally(() => {
        if (!controller.signal.aborted) setIsInitialLoading(false);
      });

    return () => controller.abort();
  }, [buildQueryUrl]);

  const handleLoadMore = useCallback(async () => {
    if (!hasNextPage || !nextCursor || isFetchingNextPage || isInitialLoading) {
      return;
    }
    setIsFetchingNextPage(true);
    try {
      const res = await fetch(buildQueryUrl(nextCursor));
      if (!res.ok) return;
      const page = (await res.json()) as PaginatedResult<LinkDTO>;
      setItems((prev) => {
        const existingIds = new Set(prev.map((i) => i.id));
        return [...prev, ...page.items.filter((i) => !existingIds.has(i.id))];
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
    buildQueryUrl,
  ]);

  const { sentinelRef } = useInfiniteScroll({
    hasNextPage,
    isFetchingNextPage,
    disabled: isInitialLoading,
    onLoadMore: handleLoadMore,
  });

  const handleToggleFlags = async (
    link: LinkDTO,
    patch: { isActive?: boolean; isPinned?: boolean },
  ) => {
    setItems((prev) =>
      sortLinksByKeyset(
        prev.map((item) =>
          item.id === link.id ? { ...item, ...patch } : item,
        ),
      ),
    );
    try {
      const res = await fetch(`/api/v1/links/${link.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const updated = (await res.json()) as LinkDTO;
        setItems((prev) =>
          sortLinksByKeyset(
            prev.map((item) => (item.id === updated.id ? updated : item)),
          ),
        );
        if (patch.isPinned !== undefined) {
          showToast(
            updated.isPinned
              ? `/${updated.slug} pinned to top`
              : `/${updated.slug} unpinned`,
          );
        } else if (patch.isActive !== undefined) {
          showToast(
            updated.isActive
              ? `/${updated.slug} activated`
              : `/${updated.slug} paused`,
          );
        }
      } else {
        setItems((prev) =>
          sortLinksByKeyset(
            prev.map((item) => (item.id === link.id ? link : item)),
          ),
        );
        showToast("Could not update link.");
      }
    } catch {
      setItems((prev) =>
        sortLinksByKeyset(
          prev.map((item) => (item.id === link.id ? link : item)),
        ),
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!linkToDelete) return;
    const target = linkToDelete;
    const previous = items;
    setIsDeleting(true);
    setItems((prev) => prev.filter((item) => item.id !== target.id));

    try {
      const res = await fetch(`/api/v1/links/${target.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setSelectedIds((prev) => {
          const next = new Set(prev);
          next.delete(target.id);
          return next;
        });
        showToast(`Link /${target.slug} deleted`);
      } else {
        setItems(previous);
        showToast(`Could not delete /${target.slug}`);
      }
    } catch {
      setItems(previous);
      showToast(`Network error while deleting /${target.slug}`);
    } finally {
      setIsDeleting(false);
      setLinkToDelete(null);
    }
  };

  const handleConfirmResetClicks = async () => {
    if (!linkToResetClicks) return;
    const target = linkToResetClicks;
    setIsResettingClicks(true);
    try {
      const res = await fetch(`/api/v1/links/${target.id}/reset-clicks`, {
        method: "POST",
      });
      if (res.ok) {
        const body = (await res.json()) as { data?: LinkDTO } | LinkDTO;
        const updated =
          body && typeof body === "object" && "data" in body && body.data
            ? body.data
            : (body as LinkDTO);
        setItems((prev) =>
          sortLinksByKeyset(
            prev.map((item) => (item.id === updated.id ? updated : item)),
          ),
        );
        showToast(`Click telemetry cleared for /${target.slug}`);
      } else {
        showToast(`Could not reset clicks for /${target.slug}`);
      }
    } catch {
      showToast(`Network error while resetting clicks for /${target.slug}`);
    } finally {
      setIsResettingClicks(false);
      setLinkToResetClicks(null);
    }
  };

  const handleToggleSelect = (link: LinkDTO) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(link.id)) next.delete(link.id);
      else next.add(link.id);
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    setSelectedIds((prev) =>
      prev.size > 0 ? new Set() : new Set(items.map((item) => item.id)),
    );
  };

  const handleRunHealthCheck = async (ids?: string[]) => {
    const useBulk = Boolean(ids && ids.length > 0);
    if (useBulk) setIsBulkRunning(true);
    else setIsHealthScanning(true);

    try {
      const res = await fetch("/api/v1/links/health-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(useBulk ? { ids } : { all: true }),
      });
      const body = (await res.json()) as {
        data?: Array<{ link?: LinkDTO; status: string }>;
        error?: { message?: string };
      };
      if (!res.ok || !body.data) {
        showToast(body.error?.message || "Health check failed.");
        return;
      }
      const updatedById = new Map<string, LinkDTO>();
      for (const entry of body.data) {
        if (entry.link) updatedById.set(entry.link.id, entry.link);
      }
      if (updatedById.size > 0) {
        setItems((prev) =>
          sortLinksByKeyset(
            prev.map((item) => updatedById.get(item.id) ?? item),
          ),
        );
      }
      const healthyCount = body.data.filter(
        (r) => r.status === "healthy" || r.status === "redirect",
      ).length;
      showToast(
        body.data.length === 0
          ? "No active direct links to scan."
          : `Health scan complete: ${healthyCount} reachable, ${body.data.length - healthyCount} broken/timeout.`,
      );
    } catch {
      showToast("Network error during health scan.");
    } finally {
      setIsBulkRunning(false);
      setIsHealthScanning(false);
    }
  };

  const handleBulkPin = async (isPinned: boolean) => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setIsBulkRunning(true);
    try {
      const responses = await Promise.all(
        ids.map((id) =>
          fetch(`/api/v1/links/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isPinned }),
          }).then(async (res) =>
            res.ok ? ((await res.json()) as LinkDTO) : null,
          ),
        ),
      );
      const updatedMap = new Map<string, LinkDTO>();
      for (const updated of responses) {
        if (updated) updatedMap.set(updated.id, updated);
      }
      setItems((prev) =>
        sortLinksByKeyset(prev.map((item) => updatedMap.get(item.id) ?? item)),
      );
      setSelectedIds(new Set());
      showToast(
        `${updatedMap.size} link${updatedMap.size === 1 ? "" : "s"} ${isPinned ? "pinned" : "unpinned"}.`,
      );
    } catch {
      showToast("Network error while updating pinned state.");
    } finally {
      setIsBulkRunning(false);
    }
  };

  const handleMoveLinkOrder = async (
    link: LinkDTO,
    direction: -1 | 1,
    scopeList?: LinkDTO[],
  ) => {
    const activeList = scopeList ?? items;
    const scopeIdx = activeList.findIndex((item) => item.id === link.id);
    const scopeTarget = scopeIdx + direction;
    if (
      scopeIdx === -1 ||
      scopeTarget < 0 ||
      scopeTarget >= activeList.length
    ) {
      return;
    }

    const targetLink = activeList[scopeTarget]!;
    const globalIdx = items.findIndex((item) => item.id === link.id);
    const globalTarget = items.findIndex((item) => item.id === targetLink.id);
    if (globalIdx === -1 || globalTarget === -1) return;

    const previous = items;
    const reordered = [...items];
    const current = reordered[globalIdx]!;
    reordered[globalIdx] = reordered[globalTarget]!;
    reordered[globalTarget] = current;
    setItems(reordered);

    try {
      const res = await fetch("/api/v1/links/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: reordered.map((l) => l.id) }),
      });
      const json = (await res.json()) as {
        data?: LinkDTO[];
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        setItems(previous);
        showToast(json.error?.message || "Could not reorder links.");
        return;
      }
      const updatedMap = new Map(json.data.map((l) => [l.id, l]));
      setItems((curr) =>
        sortLinksByKeyset(curr.map((item) => updatedMap.get(item.id) ?? item)),
      );
      showToast(`Updated editorial order for /${link.slug}`);
    } catch {
      setItems(previous);
      showToast("Network error while reordering links.");
    }
  };

  const handleDropLinkOrder = async (
    sourceId: string,
    targetId: string,
    scopeList?: LinkDTO[],
  ) => {
    setDraggedLinkId(null);
    setDropTargetLinkId(null);
    setDragScopeKey(null);
    if (!sourceId || !targetId || sourceId === targetId) return;

    const activeScope = scopeList ?? items;
    if (
      !activeScope.some((i) => i.id === sourceId) ||
      !activeScope.some((i) => i.id === targetId)
    ) {
      return;
    }

    const globalSrcIdx = items.findIndex((i) => i.id === sourceId);
    const globalDstIdx = items.findIndex((i) => i.id === targetId);
    if (globalSrcIdx === -1 || globalDstIdx === -1) return;

    const previous = items;
    const reordered = [...items];
    const [moved] = reordered.splice(globalSrcIdx, 1);
    if (!moved) return;
    const insertIdx = reordered.findIndex((i) => i.id === targetId);
    if (insertIdx === -1) return;
    reordered.splice(
      globalSrcIdx < globalDstIdx ? insertIdx + 1 : insertIdx,
      0,
      moved,
    );
    setItems(reordered);

    try {
      const res = await fetch("/api/v1/links/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: reordered.map((l) => l.id) }),
      });
      const json = (await res.json()) as {
        data?: LinkDTO[];
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        setItems(previous);
        showToast(json.error?.message || "Could not reorder links.");
        return;
      }
      const updatedMap = new Map(json.data.map((l) => [l.id, l]));
      setItems((curr) =>
        sortLinksByKeyset(curr.map((item) => updatedMap.get(item.id) ?? item)),
      );
      showToast(`Updated editorial order for /${moved.slug}`);
    } catch {
      setItems(previous);
      showToast("Network error while reordering links.");
    }
  };

  const handleBulkAction = async (
    action: BulkLinkAction,
    extraCategory?: string,
  ) => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;

    setIsBulkRunning(true);
    try {
      const payload: Record<string, unknown> = { ids, action };
      if (action === "setCategory") {
        payload.category =
          extraCategory ||
          bulkCategoryTarget ||
          categories[0]?.slug ||
          "project";
      }

      const res = await fetch("/api/v1/links/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await res.json()) as {
        data?: { affectedCount: number };
        error?: { message?: string };
      };
      if (!res.ok || !body.data) {
        showToast(body.error?.message || "Bulk action failed.");
        return;
      }

      const idSet = new Set(ids);
      if (action === "delete") {
        setItems((prev) => prev.filter((item) => !idSet.has(item.id)));
        showToast(`Deleted ${body.data.affectedCount} link(s).`);
      } else if (action === "activate" || action === "pause") {
        const nextActive = action === "activate";
        setItems((prev) =>
          prev.map((item) =>
            idSet.has(item.id) ? { ...item, isActive: nextActive } : item,
          ),
        );
        showToast(
          `${body.data.affectedCount} link(s) ${nextActive ? "activated" : "paused"}.`,
        );
      } else if (action === "makePublic" || action === "makePrivate") {
        const nextPublic = action === "makePublic";
        setItems((prev) =>
          prev.map((item) =>
            idSet.has(item.id) ? { ...item, isPublic: nextPublic } : item,
          ),
        );
        showToast(
          `${body.data.affectedCount} link(s) made ${nextPublic ? "public" : "private"}.`,
        );
      } else if (action === "setCategory" && payload.category) {
        const nextCat = String(payload.category);
        setItems((prev) =>
          prev.map((item) =>
            idSet.has(item.id) ? { ...item, category: nextCat } : item,
          ),
        );
        showToast(
          `Moved ${body.data.affectedCount} link(s) to ${formatCategoryFallbackLabel(nextCat)}.`,
        );
      }
      setSelectedIds(new Set());
    } catch {
      showToast("Network error while executing bulk action.");
    } finally {
      setIsBulkRunning(false);
      setBulkDeleteConfirmOpen(false);
    }
  };

  const handleSaved = (saved: LinkDTO, isEdit: boolean) => {
    if (isEdit) {
      setItems((prev) =>
        sortLinksByKeyset(
          prev.map((item) => (item.id === saved.id ? saved : item)),
        ),
      );
      showToast(`Changes saved to /${saved.slug}`);
    } else {
      setItems((prev) => sortLinksByKeyset([saved, ...prev]));
      showToast(`Link created: ${canonicalHost}/${saved.slug}`);
    }
  };

  const categoryLabelMap = useMemo(
    () => new Map(categories.map((c) => [c.slug, c.label])),
    [categories],
  );

  const categoryMetaMap = useMemo(() => {
    const map = new Map<string, CategoryDTO>();
    for (const c of categories) {
      map.set(c.slug, c);
    }
    return map;
  }, [categories]);

  const groupedSections = useMemo(() => {
    if (viewMode !== "grouped") return [];
    const byCategory = new Map<string, LinkDTO[]>();
    for (const link of items) {
      const list = byCategory.get(link.category);
      if (list) list.push(link);
      else byCategory.set(link.category, [link]);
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
  }, [viewMode, items, categoryMetaMap]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
    selectedCategory !== "all" ||
    selectedStatus !== "all" ||
    selectedType !== "all" ||
    selectedVisibility !== "all" ||
    activeTag.trim(),
  );

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedStatus("all");
    setSelectedType("all");
    setSelectedVisibility("all");
    setActiveTag("");
  };

  const handleTagClick = (tag: string) => {
    setActiveTag((prev) =>
      prev.toLowerCase() === tag.toLowerCase() ? "" : tag,
    );
  };

  const renderLinkCard = (
    link: LinkDTO,
    index: number,
    scopeList?: LinkDTO[],
    scopeKey = "all",
  ) => {
    const activeList = scopeList ?? items;
    const draggableEnabled = activeList.length > 1 && !hasActiveFilters;
    return (
      <LinkCard
        key={link.id}
        link={link}
        categoryLabel={categoryLabelMap.get(link.category)}
        viewMode={viewMode}
        showThumbnails={showThumbnails}
        activeTag={activeTag}
        onTagClick={handleTagClick}
        selected={selectedIds.has(link.id)}
        canMoveUp={index > 0}
        canMoveDown={index < activeList.length - 1}
        onMoveOrder={(target, dir) =>
          void handleMoveLinkOrder(target, dir, scopeList)
        }
        draggableEnabled={draggableEnabled}
        isDragging={draggedLinkId === link.id}
        isDropTarget={dropTargetLinkId === link.id && dragScopeKey === scopeKey}
        onDragStartLink={(target) => {
          setDraggedLinkId(target.id);
          setDragScopeKey(scopeKey);
        }}
        onDragOverLink={(e, target) => {
          if (
            !draggableEnabled ||
            dragScopeKey !== scopeKey ||
            draggedLinkId === target.id
          ) {
            return;
          }
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
          if (dropTargetLinkId !== target.id) {
            setDropTargetLinkId(target.id);
          }
        }}
        onDragLeaveLink={(target) => {
          if (dropTargetLinkId === target.id) {
            setDropTargetLinkId(null);
          }
        }}
        onDropLink={(e, target) => {
          e.preventDefault();
          const sourceId =
            draggedLinkId || e.dataTransfer.getData("text/plain");
          void handleDropLinkOrder(sourceId, target.id, scopeList);
        }}
        onDragEndLink={() => {
          setDraggedLinkId(null);
          setDropTargetLinkId(null);
          setDragScopeKey(null);
        }}
        onToggleSelect={handleToggleSelect}
        onEdit={handleOpenEditLink}
        onDuplicate={(target) => {
          setEditingLink(null);
          setDuplicatingLink(target);
          setModalOpen(true);
        }}
        onDelete={(target) => setLinkToDelete(target)}
        onResetClicks={(target) => setLinkToResetClicks(target)}
        onToggleFlags={handleToggleFlags}
        onOpenQr={(target) => {
          setQrLink(target);
          onOpenQr?.(target);
        }}
        onOpenAnalytics={(target) => {
          setAnalyticsLink(target);
          onOpenAnalytics?.(target);
        }}
      />
    );
  };

  return (
    <div className="space-y-5 pb-20">
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="il-accent-pill fixed bottom-5 right-5 z-40 rounded-xl border px-4 py-2.5 text-xs font-medium shadow-xl backdrop-blur-md"
        >
          {toastMessage}
        </div>
      )}

      <AdminToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        selectedStatus={selectedStatus}
        onStatusChange={setSelectedStatus}
        selectedType={selectedType}
        onTypeChange={setSelectedType}
        selectedVisibility={selectedVisibility}
        onVisibilityChange={setSelectedVisibility}
        activeTag={activeTag}
        onClearTag={() => setActiveTag("")}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        showThumbnails={showThumbnails}
        onToggleThumbnails={() => setShowThumbnails((prev) => !prev)}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
        categories={categories}
        onManageCategoriesClick={() => setCategoryModalOpen(true)}
        searchInputRef={searchInputRef}
        onCreateClick={handleOpenNewLink}
        onRunHealthScan={() => void handleRunHealthCheck()}
        isHealthScanning={isHealthScanning}
        selectedCount={selectedIds.size}
        onToggleSelectAll={handleToggleSelectAll}
        totalLoadedCount={items.length}
      />

      {isInitialLoading ? (
        <div
          className={
            viewMode === "list"
              ? "flex flex-col gap-3"
              : "grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
          }
        >
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton
              key={i}
              className={viewMode === "list" ? "h-20 w-full" : "h-48 w-full"}
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="il-themed-card flex flex-col items-center justify-center rounded-2xl border p-12 text-center">
          <Link2Off className="h-8 w-8 text-zinc-500" />
          <h3 className="mt-3 text-base font-medium text-white">
            No links found
          </h3>
          <p className="mt-1 text-xs text-zinc-400">
            Try adjusting your filters or create a new short link.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {hasActiveFilters && (
              <Button variant="secondary" onClick={handleResetFilters}>
                Reset filters
              </Button>
            )}
            <Button className="il-accent-btn" onClick={handleOpenNewLink}>
              Create link
            </Button>
          </div>
        </div>
      ) : viewMode === "grouped" ? (
        <>
          <div className="space-y-8">
            {groupedSections.map((section) => (
              <section
                key={section.slug}
                aria-labelledby={`admin-section-${section.slug}`}
                className="space-y-4"
              >
                <div className="flex items-start justify-between gap-2 border-b border-white/[0.07] pb-2 sm:items-center">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-[var(--il-canvas)] text-[var(--il-accent)]">
                      <LinkIcon name={section.icon} className="h-4 w-4" />
                    </span>
                    <div>
                      <h2
                        id={`admin-section-${section.slug}`}
                        className="text-base font-semibold tracking-tight text-white"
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
                  <span className="self-start rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-0.5 font-mono text-[11px] text-zinc-400 sm:self-center">
                    {section.items.length}{" "}
                    {section.items.length === 1 ? "item" : "items"}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {section.items.map((link, secIndex) =>
                    renderLinkCard(link, secIndex, section.items, section.slug),
                  )}
                </div>
              </section>
            ))}

            {isFetchingNextPage &&
              Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={`sk-${i}`} className="h-48 w-full" />
              ))}
          </div>

          {hasNextPage && (
            <div ref={sentinelRef} aria-hidden="true" className="h-6 w-full" />
          )}
        </>
      ) : (
        <>
          <div
            className={
              viewMode === "list"
                ? "flex flex-col gap-2.5"
                : "grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
            }
          >
            {items.map((link, index) => renderLinkCard(link, index))}

            {isFetchingNextPage &&
              Array.from({ length: 3 }).map((_, i) => (
                <Skeleton
                  key={`sk-${i}`}
                  className={
                    viewMode === "list" ? "h-20 w-full" : "h-48 w-full"
                  }
                />
              ))}
          </div>

          {hasNextPage && (
            <div ref={sentinelRef} aria-hidden="true" className="h-6 w-full" />
          )}
        </>
      )}

      <BulkActionBar
        selectedCount={selectedIds.size}
        selectedIds={selectedIds}
        categories={categories}
        bulkCategoryTarget={bulkCategoryTarget}
        onBulkCategoryChange={setBulkCategoryTarget}
        isBulkRunning={isBulkRunning}
        onClearSelection={() => setSelectedIds(new Set())}
        onBulkPin={(pinned) => void handleBulkPin(pinned)}
        onBulkAction={(action, cat) => void handleBulkAction(action, cat)}
        onRunHealthCheck={(ids) => void handleRunHealthCheck(ids)}
        onRequestDeleteSelected={() => setBulkDeleteConfirmOpen(true)}
      />

      {modalOpen && (
        <DynamicLinkFormModal
          studioSettings={studioSettings}
          open={modalOpen}
          initialLink={editingLink}
          duplicateFrom={duplicatingLink}
          categories={categories}
          onClose={() => {
            setModalOpen(false);
            setDuplicatingLink(null);
          }}
          onSaved={handleSaved}
        />
      )}

      {categoryModalOpen && (
        <DynamicCategoryManagerModal
          open={categoryModalOpen}
          categories={categories}
          onClose={() => setCategoryModalOpen(false)}
          onUpdated={(next) => {
            setCategories(next);
            void refreshFirstPage();
          }}
        />
      )}

      <ConfirmDialog
        open={linkToDelete !== null}
        onClose={() => setLinkToDelete(null)}
        onConfirm={handleConfirmDelete}
        title={linkToDelete ? `Delete /${linkToDelete.slug}?` : "Delete link"}
        description={
          linkToDelete
            ? `This will permanently delete "${linkToDelete.title}" (/${linkToDelete.slug}) and all recorded click telemetry. This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete link"
        cancelLabel="Cancel"
        danger
        loading={isDeleting}
      />

      <ConfirmDialog
        open={linkToResetClicks !== null}
        onClose={() => setLinkToResetClicks(null)}
        onConfirm={handleConfirmResetClicks}
        title={
          linkToResetClicks
            ? `Reset clicks for /${linkToResetClicks.slug}?`
            : "Reset clicks"
        }
        description={
          linkToResetClicks
            ? `This will zero out the click counter and delete all recorded click events for "/${linkToResetClicks.slug}". The link itself will remain intact.`
            : ""
        }
        confirmLabel="Reset clicks"
        cancelLabel="Cancel"
        danger
        loading={isResettingClicks}
      />

      <ConfirmDialog
        open={bulkDeleteConfirmOpen}
        onClose={() => setBulkDeleteConfirmOpen(false)}
        onConfirm={() => void handleBulkAction("delete")}
        title={`Delete ${selectedIds.size} selected link(s)?`}
        description={`This will permanently delete ${selectedIds.size} selected link(s) and all associated click telemetry. This action cannot be undone.`}
        confirmLabel="Delete selected"
        cancelLabel="Cancel"
        danger
        loading={isBulkRunning}
      />

      {qrLink !== null && (
        <DynamicQrCodeModal
          open={qrLink !== null}
          link={qrLink}
          onClose={() => setQrLink(null)}
        />
      )}

      {analyticsLink !== null && (
        <DynamicAnalyticsDrawer
          open={analyticsLink !== null}
          link={analyticsLink}
          onClose={() => setAnalyticsLink(null)}
        />
      )}
    </div>
  );
}
