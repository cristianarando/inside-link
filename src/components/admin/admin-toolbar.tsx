"use client";

import React from "react";
import {
  Activity,
  CheckSquare,
  FolderCog,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  Search,
  Tag,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { SEEDED_CATEGORIES } from "@/lib/categories";
import type {
  AdminViewMode,
  CategoryDTO,
  LinkCategory,
  LinkStatusFilter,
  LinkType,
  LinkVisibilityFilter,
} from "@/lib/types/link-dto";
import { cn } from "@/lib/utils";

export interface AdminToolbarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: LinkCategory | "all";
  onCategoryChange: (cat: LinkCategory | "all") => void;
  selectedStatus: LinkStatusFilter;
  onStatusChange: (status: LinkStatusFilter) => void;
  selectedType: LinkType | "all";
  onTypeChange: (type: LinkType | "all") => void;
  selectedVisibility: LinkVisibilityFilter;
  onVisibilityChange: (vis: LinkVisibilityFilter) => void;
  activeTag: string;
  onClearTag: () => void;
  viewMode: AdminViewMode;
  onViewModeChange: (mode: AdminViewMode) => void;
  showThumbnails: boolean;
  onToggleThumbnails: () => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  categories?: CategoryDTO[];
  onManageCategoriesClick?: () => void;
  onCreateClick: () => void;
  onRunHealthScan?: () => void;
  isHealthScanning?: boolean;
  selectedCount?: number;
  onToggleSelectAll?: () => void;
  totalLoadedCount: number;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
}

const STATUSES: Array<{ id: LinkStatusFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "pinned", label: "Pinned" },
  { id: "inactive", label: "Paused" },
  { id: "expired", label: "Expired" },
];

const KIND_FILTERS: Array<{ id: LinkType | "all"; label: string }> = [
  { id: "all", label: "All formats" },
  { id: "DIRECT", label: "Direct" },
  { id: "HUB", label: "HUB" },
];

const VISIBILITY_FILTERS: Array<{ id: LinkVisibilityFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "public", label: "Public" },
  { id: "unlisted", label: "Unlisted" },
];

const VIEW_MODES: Array<{
  id: AdminViewMode;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: "grouped", label: "Grouped", icon: <Layers className="h-3.5 w-3.5" /> },
  { id: "grid", label: "Grid", icon: <LayoutGrid className="h-3.5 w-3.5" /> },
  { id: "list", label: "List", icon: <List className="h-3.5 w-3.5" /> },
];

export function AdminToolbar({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  selectedStatus,
  onStatusChange,
  selectedType,
  onTypeChange,
  selectedVisibility,
  onVisibilityChange,
  activeTag,
  onClearTag,
  viewMode,
  onViewModeChange,
  showThumbnails,
  onToggleThumbnails,
  hasActiveFilters,
  onResetFilters,
  categories,
  onManageCategoriesClick,
  onCreateClick,
  onRunHealthScan,
  isHealthScanning = false,
  selectedCount = 0,
  onToggleSelectAll,
  totalLoadedCount,
  searchInputRef,
}: AdminToolbarProps) {
  const categoryOptions: Array<{
    slug: string;
    label: string;
    isVisible?: boolean;
  }> =
    categories && categories.length > 0
      ? categories.map((c) => ({
          slug: c.slug,
          label: c.label,
          isVisible: c.isVisible,
        }))
      : SEEDED_CATEGORIES.map((c) => ({
          slug: c.slug,
          label: c.label,
          isVisible: c.isVisible,
        }));

  return (
    <div className="il-themed-card space-y-3 rounded-2xl border p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by slug, title, tags, description, or URL..."
            aria-label="Search links"
            className="w-full rounded-xl border border-white/[0.08] bg-[var(--il-canvas)]/90 py-2 pl-9 pr-10 text-sm text-zinc-100 placeholder:text-zinc-500 transition focus:border-[rgba(var(--il-accent-rgb),0.55)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.45)]"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-zinc-500 hover:text-zinc-200"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <kbd
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-zinc-800 bg-[var(--il-card)] px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 sm:inline-block"
            >
              /
            </kbd>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
          <div
            className="inline-flex items-center rounded-xl border border-white/[0.08] bg-[var(--il-canvas)]/90 p-0.5"
            role="group"
            aria-label="Admin view mode"
          >
            {VIEW_MODES.map((mode) => {
              const active = viewMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onViewModeChange(mode.id)}
                  title={`${mode.label} view`}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
                    active
                      ? "bg-[var(--il-elevated)] text-white"
                      : "text-zinc-400 hover:text-zinc-200",
                  )}
                >
                  {mode.icon}
                  <span className="hidden sm:inline">{mode.label}</span>
                </button>
              );
            })}
          </div>

          {viewMode !== "list" && (
            <button
              type="button"
              onClick={onToggleThumbnails}
              aria-pressed={showThumbnails}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
                showThumbnails
                  ? "il-accent-pill"
                  : "border-white/[0.08] bg-[var(--il-canvas)]/90 text-zinc-400 hover:text-zinc-200",
              )}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              {showThumbnails ? "Covers: On" : "Covers: Off"}
            </button>
          )}

          {onToggleSelectAll && totalLoadedCount > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onToggleSelectAll}
              className="py-1.5"
            >
              <CheckSquare className="h-3.5 w-3.5 text-zinc-400" />
              {selectedCount > 0 ? `Deselect (${selectedCount})` : "Select all"}
            </Button>
          )}

          {onRunHealthScan && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onRunHealthScan}
              disabled={isHealthScanning}
              className="py-1.5"
            >
              {isHealthScanning ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-zinc-400" />
              ) : (
                <Activity className="h-3.5 w-3.5 text-zinc-400" />
              )}
              {isHealthScanning ? "Scanning..." : "Health Scan"}
            </Button>
          )}

          <Button
            onClick={onCreateClick}
            size="md"
            className="il-accent-btn font-semibold shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>New Link</span>
            <kbd
              aria-hidden="true"
              className="hidden rounded border border-current/25 bg-black/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold sm:inline-block"
            >
              N
            </kbd>
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 border-t border-white/[0.07] pt-3 xl:flex-row xl:items-center xl:justify-between">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter by category"
        >
          <button
            type="button"
            aria-pressed={selectedCategory === "all"}
            onClick={() => onCategoryChange("all")}
            className={cn(
              "cursor-pointer rounded-xl px-3 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
              selectedCategory === "all"
                ? "il-accent-btn font-semibold shadow-sm"
                : "border border-white/[0.08] bg-[var(--il-canvas)]/80 text-zinc-300 hover:border-zinc-700 hover:text-white",
            )}
          >
            All
          </button>
          {categoryOptions.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              aria-pressed={selectedCategory === cat.slug}
              onClick={() => onCategoryChange(cat.slug)}
              className={cn(
                "cursor-pointer rounded-xl px-3 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
                selectedCategory === cat.slug
                  ? "il-accent-btn font-semibold shadow-sm"
                  : "border border-white/[0.08] bg-[var(--il-canvas)]/80 text-zinc-300 hover:border-zinc-700 hover:text-white",
                cat.isVisible === false && selectedCategory !== cat.slug
                  ? "opacity-60"
                  : "",
              )}
            >
              {cat.label}
            </button>
          ))}
          {onManageCategoriesClick && (
            <button
              type="button"
              onClick={onManageCategoriesClick}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-dashed border-zinc-700 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 transition hover:border-[rgba(var(--il-accent-rgb),0.45)] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
            >
              <FolderCog className="h-3 w-3" />
              Categories
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center rounded-xl border border-white/[0.08] bg-[var(--il-canvas)]/90 p-0.5"
            role="group"
            aria-label="Filter by link format"
          >
            {KIND_FILTERS.map((kf) => {
              const active = selectedType === kf.id;
              return (
                <button
                  key={kf.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onTypeChange(kf.id)}
                  className={cn(
                    "cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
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

          <div
            className="inline-flex items-center rounded-xl border border-white/[0.08] bg-[var(--il-canvas)]/90 p-0.5"
            role="group"
            aria-label="Filter by directory visibility"
          >
            {VISIBILITY_FILTERS.map((vf) => {
              const active = selectedVisibility === vf.id;
              return (
                <button
                  key={vf.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onVisibilityChange(vf.id)}
                  className={cn(
                    "cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
                    active
                      ? "bg-[var(--il-elevated)] text-white"
                      : "text-zinc-400 hover:text-zinc-200",
                  )}
                >
                  {vf.label}
                </button>
              );
            })}
          </div>

          <div
            className="flex flex-wrap items-center gap-1"
            role="group"
            aria-label="Filter by link status"
          >
            {STATUSES.map((st) => (
              <button
                key={st.id}
                type="button"
                aria-pressed={selectedStatus === st.id}
                onClick={() => onStatusChange(st.id)}
                className={cn(
                  "cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
                  selectedStatus === st.id
                    ? "il-accent-pill border"
                    : "text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200",
                )}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {(activeTag || hasActiveFilters) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {activeTag ? (
              <span className="il-accent-pill inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px]">
                <Tag className="h-3 w-3" />#{activeTag}
                <button
                  type="button"
                  onClick={onClearTag}
                  aria-label={`Clear tag filter ${activeTag}`}
                  className="ml-0.5 cursor-pointer rounded hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ) : null}
            <span className="font-mono text-[11px] text-zinc-400">
              Showing {totalLoadedCount}{" "}
              {totalLoadedCount === 1 ? "link" : "links"}
            </span>
          </div>

          <button
            type="button"
            onClick={onResetFilters}
            className="cursor-pointer text-xs font-medium text-zinc-300 transition hover:text-[var(--il-accent-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
          >
            Reset filters
          </button>
        </div>
      )}
    </div>
  );
}
