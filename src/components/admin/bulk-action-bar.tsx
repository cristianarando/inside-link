"use client";

import React from "react";
import {
  Activity,
  Loader2,
  PauseCircle,
  Pin,
  PinOff,
  Play,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/primitives";
import type { BulkLinkAction, CategoryDTO } from "@/lib/types/link-dto";

export interface BulkActionBarProps {
  selectedCount: number;
  selectedIds: Set<string>;
  categories: CategoryDTO[];
  bulkCategoryTarget: string;
  onBulkCategoryChange: (slug: string) => void;
  isBulkRunning: boolean;
  onClearSelection: () => void;
  onBulkPin: (isPinned: boolean) => void;
  onBulkAction: (action: BulkLinkAction, extraCategory?: string) => void;
  onRunHealthCheck: (ids: string[]) => void;
  onRequestDeleteSelected: () => void;
}

/** Floating bottom toolbar for multi-select bulk actions on admin link cards. */
export function BulkActionBar({
  selectedCount,
  selectedIds,
  categories,
  bulkCategoryTarget,
  onBulkCategoryChange,
  isBulkRunning,
  onClearSelection,
  onBulkPin,
  onBulkAction,
  onRunHealthCheck,
  onRequestDeleteSelected,
}: BulkActionBarProps) {
  if (selectedCount === 0) return null;

  const fallbackCategory = categories[0]?.slug || "project";

  return (
    <div
      role="region"
      aria-label="Bulk actions toolbar"
      className="fixed bottom-5 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-700/90 bg-[#111114]/95 px-4 py-2.5 shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-xl"
    >
      <div className="flex items-center gap-2">
        <span className="rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-1 font-mono text-xs font-semibold text-emerald-300">
          {selectedCount} selected
        </span>
        <button
          type="button"
          onClick={onClearSelection}
          className="cursor-pointer rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          aria-label="Clear selection"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          size="sm"
          variant="secondary"
          disabled={isBulkRunning}
          onClick={() => onBulkPin(true)}
        >
          <Pin className="h-3.5 w-3.5 text-amber-400" />
          Pin
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={isBulkRunning}
          onClick={() => onBulkPin(false)}
        >
          <PinOff className="h-3.5 w-3.5 text-zinc-400" />
          Unpin
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={isBulkRunning}
          onClick={() => onBulkAction("activate")}
        >
          <Play className="h-3.5 w-3.5 text-emerald-400" />
          Activate
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={isBulkRunning}
          onClick={() => onBulkAction("pause")}
        >
          <PauseCircle className="h-3.5 w-3.5 text-zinc-400" />
          Deactivate
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={isBulkRunning}
          onClick={() => onRunHealthCheck(Array.from(selectedIds))}
        >
          {isBulkRunning ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
          ) : (
            <Activity className="h-3.5 w-3.5 text-emerald-400" />
          )}
          Health Check
        </Button>
        {categories.length > 0 && (
          <div className="flex items-center gap-1">
            <select
              aria-label="Bulk target category"
              value={bulkCategoryTarget || fallbackCategory}
              onChange={(e) => onBulkCategoryChange(e.target.value)}
              className="h-8 rounded-lg border border-zinc-700 bg-[#09090b] px-2 text-xs text-zinc-200 focus:border-emerald-500/60 focus:outline-none"
            >
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.label}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              variant="secondary"
              disabled={isBulkRunning}
              onClick={() =>
                onBulkAction(
                  "setCategory",
                  bulkCategoryTarget || fallbackCategory,
                )
              }
            >
              Move
            </Button>
          </div>
        )}
        <Button
          size="sm"
          variant="danger"
          disabled={isBulkRunning}
          onClick={onRequestDeleteSelected}
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete
        </Button>
      </div>
    </div>
  );
}
