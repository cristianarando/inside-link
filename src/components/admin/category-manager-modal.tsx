"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  FolderPlus,
  Loader2,
  Pencil,
  Shield,
  Trash2,
} from "lucide-react";
import { ICON_OPTIONS, LinkIcon } from "@/components/ui/icons";
import {
  Badge,
  Button,
  DialogModal,
  Input,
  Switch,
} from "@/components/ui/primitives";
import { normalizeCategorySlug } from "@/lib/categories";
import type { CategoryDTO } from "@/lib/types/link-dto";
import { cn } from "@/lib/utils";

export interface CategoryManagerModalProps {
  open: boolean;
  categories: CategoryDTO[];
  onClose: () => void;
  onUpdated: (nextCategories: CategoryDTO[]) => void;
}

export function CategoryManagerModal({
  open,
  categories,
  onClose,
  onUpdated,
}: CategoryManagerModalProps) {
  const [items, setItems] = useState<CategoryDTO[]>(categories);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Create form
  const [newLabel, setNewLabel] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [newDescription, setNewDescription] = useState("");
  const [newIcon, setNewIcon] = useState("folder-git-2");
  const [newVisible, setNewVisible] = useState(true);

  // Edit state
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editIcon, setEditIcon] = useState("folder-git-2");
  const [editVisible, setEditVisible] = useState(true);

  // Delete + mandatory reassignment state
  const [deletingCat, setDeletingCat] = useState<CategoryDTO | null>(null);
  const [reassignTo, setReassignTo] = useState<string>("");

  useEffect(() => {
    if (!open) return;
    setItems(categories);
    setErrorMsg(null);
    setStatusMsg(null);
    setEditingSlug(null);
    setDeletingCat(null);
  }, [open, categories]);

  const reloadFromServer = async () => {
    const res = await fetch("/api/v1/categories", { cache: "no-store" });
    if (!res.ok) return;
    const json = (await res.json()) as { data?: CategoryDTO[] };
    if (json.data) {
      setItems(json.data);
      onUpdated(json.data);
    }
  };

  const handleLabelInput = (value: string) => {
    setNewLabel(value);
    if (!slugTouched) {
      setNewSlug(normalizeCategorySlug(value));
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setIsBusy(true);

    try {
      const slug = normalizeCategorySlug(newSlug || newLabel);
      const res = await fetch("/api/v1/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          label: newLabel.trim(),
          description: newDescription.trim() || null,
          icon: newIcon,
          isVisible: newVisible,
        }),
      });
      const json = (await res.json()) as {
        data?: CategoryDTO;
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        setErrorMsg(json.error?.message || "Failed to create category.");
        return;
      }

      setNewLabel("");
      setNewSlug("");
      setSlugTouched(false);
      setNewDescription("");
      setNewIcon("folder-git-2");
      setNewVisible(true);
      await reloadFromServer();
      setStatusMsg(`Created category "${json.data.label}".`);
    } catch {
      setErrorMsg("Network error while creating category.");
    } finally {
      setIsBusy(false);
    }
  };

  const startEdit = (cat: CategoryDTO) => {
    setDeletingCat(null);
    setEditingSlug(cat.slug);
    setEditLabel(cat.label);
    setEditDescription(cat.description ?? "");
    setEditIcon(cat.icon);
    setEditVisible(cat.isVisible);
    setErrorMsg(null);
  };

  const handleSaveEdit = async (slug: string) => {
    if (isBusy) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setIsBusy(true);

    try {
      const res = await fetch(
        `/api/v1/categories/${encodeURIComponent(slug)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            label: editLabel.trim(),
            description: editDescription.trim() || null,
            icon: editIcon,
            isVisible: editVisible,
          }),
        },
      );
      const json = (await res.json()) as {
        data?: CategoryDTO;
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        setErrorMsg(json.error?.message || "Failed to update category.");
        return;
      }

      setEditingSlug(null);
      await reloadFromServer();
      setStatusMsg(`Updated "${json.data.label}".`);
    } catch {
      setErrorMsg("Network error while updating category.");
    } finally {
      setIsBusy(false);
    }
  };

  const handleToggleVisible = async (cat: CategoryDTO, isVisible: boolean) => {
    if (isBusy) return;
    setErrorMsg(null);
    setIsBusy(true);
    try {
      const res = await fetch(
        `/api/v1/categories/${encodeURIComponent(cat.slug)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isVisible }),
        },
      );
      if (res.ok) {
        await reloadFromServer();
        setStatusMsg(
          `${cat.label} is now ${isVisible ? "visible in public directory" : "hidden from public directory"}.`,
        );
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length || isBusy) return;

    const reordered = [...items];
    const current = reordered[index]!;
    reordered[index] = reordered[target]!;
    reordered[target] = current;
    setItems(reordered);

    setIsBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/v1/categories/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedSlugs: reordered.map((c) => c.slug) }),
      });
      const json = (await res.json()) as {
        data?: CategoryDTO[];
        error?: { message?: string };
      };
      if (res.ok && json.data) {
        setItems(json.data);
        onUpdated(json.data);
        setStatusMsg("Category editorial order updated.");
      } else {
        setErrorMsg(json.error?.message || "Could not reorder categories.");
        await reloadFromServer();
      }
    } catch {
      setErrorMsg("Network error while reordering categories.");
      await reloadFromServer();
    } finally {
      setIsBusy(false);
    }
  };

  const startDelete = (cat: CategoryDTO) => {
    setEditingSlug(null);
    setErrorMsg(null);
    setDeletingCat(cat);
    const firstFallback =
      items.find((c) => c.slug !== cat.slug && c.slug === "resource")?.slug ??
      items.find((c) => c.slug !== cat.slug)?.slug ??
      "";
    setReassignTo(firstFallback);
  };

  const handleConfirmDelete = async () => {
    if (!deletingCat || isBusy) return;
    if (deletingCat.totalLinksCount > 0 && !reassignTo) {
      setErrorMsg("Choose a target category to reassign existing links.");
      return;
    }

    setIsBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch(
        `/api/v1/categories/${encodeURIComponent(deletingCat.slug)}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            deletingCat.totalLinksCount > 0 ? { reassignTo } : {},
          ),
        },
      );
      const json = (await res.json()) as {
        data?: { reassignedCount: number; reassignedTo: string | null };
        error?: { message?: string };
      };
      if (!res.ok) {
        setErrorMsg(json.error?.message || "Failed to delete category.");
        return;
      }

      const deletedLabel = deletingCat.label;
      setDeletingCat(null);
      await reloadFromServer();
      setStatusMsg(
        json.data?.reassignedCount
          ? `Deleted "${deletedLabel}" and reassigned ${json.data.reassignedCount} link(s) to "${json.data.reassignedTo}".`
          : `Deleted "${deletedLabel}".`,
      );
    } catch {
      setErrorMsg("Network error while deleting category.");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <DialogModal
      open={open}
      onClose={onClose}
      title="Category Catalog & Editorial Order"
      description="Create, edit, reorder, hide, or safely reassign custom categories without orphaning links."
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4">
        {errorMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-950/35 p-3 text-xs text-red-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {statusMsg && (
          <div
            role="status"
            className="il-accent-pill flex items-center gap-2 rounded-xl border p-3 text-xs"
          >
            <Check className="h-4 w-4 shrink-0 text-[var(--il-accent)]" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* Destructive delete + mandatory reassignment confirmation */}
        {deletingCat && (
          <div className="space-y-3 rounded-xl border border-red-500/40 bg-red-950/25 p-4 text-xs">
            <p className="font-semibold text-red-200">
              Delete custom category &ldquo;{deletingCat.label}&rdquo; (
              <code>{deletingCat.slug}</code>)?
            </p>
            {deletingCat.totalLinksCount > 0 ? (
              <div className="space-y-2">
                <p className="text-zinc-300">
                  This category currently holds{" "}
                  <strong>{deletingCat.totalLinksCount}</strong>{" "}
                  {deletingCat.totalLinksCount === 1 ? "link" : "links"}. Select
                  a destination category to reassign them before deleting:
                </p>
                <select
                  aria-label="Reassign links to category"
                  value={reassignTo}
                  onChange={(e) => setReassignTo(e.target.value)}
                  className="h-9 w-full rounded-xl border border-zinc-700 bg-[#09090b] px-3 text-xs text-zinc-100 focus:border-[rgba(var(--il-accent-rgb),0.6)] focus:outline-none"
                >
                  {items
                    .filter((c) => c.slug !== deletingCat.slug)
                    .map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.label} ({c.slug})
                      </option>
                    ))}
                </select>
              </div>
            ) : (
              <p className="text-zinc-400">
                No links use this category. It can be removed immediately.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setDeletingCat(null)}
                disabled={isBusy}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={handleConfirmDelete}
                disabled={
                  isBusy || (deletingCat.totalLinksCount > 0 && !reassignTo)
                }
              >
                {isBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                {deletingCat.totalLinksCount > 0
                  ? "Confirm Reassign & Delete"
                  : "Confirm Delete"}
              </Button>
            </div>
          </div>
        )}

        {/* Ordered Catalog List */}
        <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
          {items.map((cat, idx) => {
            const isEditing = editingSlug === cat.slug;
            return (
              <div
                key={cat.slug}
                className={cn(
                  "rounded-xl border p-3 transition",
                  cat.isVisible
                    ? "border-zinc-800 bg-[#111114]/80"
                    : "border-zinc-800/60 bg-[#0c0c0e]/70 opacity-75",
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-[#09090b] text-[var(--il-accent)]">
                      <LinkIcon name={cat.icon} className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold text-white">
                          {cat.label}
                        </span>
                        <code className="rounded bg-[#09090b] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                          {cat.slug}
                        </code>
                        {cat.isSystem && (
                          <Badge variant="default">
                            <Shield className="h-2.5 w-2.5" />
                            System
                          </Badge>
                        )}
                        {!cat.isVisible && (
                          <Badge variant="amber">
                            <EyeOff className="h-2.5 w-2.5" />
                            Hidden
                          </Badge>
                        )}
                      </div>
                      {cat.description ? (
                        <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                          {cat.description}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <span className="mr-1 font-mono text-[11px] text-zinc-400">
                      {cat.publicLinksCount}/{cat.totalLinksCount} links
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void handleToggleVisible(cat, !cat.isVisible)
                      }
                      disabled={isBusy}
                      title={
                        cat.isVisible
                          ? "Hide from public directory"
                          : "Show in public directory"
                      }
                      aria-label={`Toggle public visibility for ${cat.label}`}
                      className="cursor-pointer rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white disabled:opacity-40"
                    >
                      {cat.isVisible ? (
                        <Eye className="h-3.5 w-3.5 text-[var(--il-accent)]" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5 text-amber-400" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleMove(idx, -1)}
                      disabled={idx === 0 || isBusy}
                      title="Move category up"
                      aria-label={`Move ${cat.label} up`}
                      className="cursor-pointer rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleMove(idx, 1)}
                      disabled={idx === items.length - 1 || isBusy}
                      title="Move category down"
                      aria-label={`Move ${cat.label} down`}
                      className="cursor-pointer rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        isEditing ? setEditingSlug(null) : startEdit(cat)
                      }
                      disabled={isBusy}
                      title="Edit category"
                      aria-label={`Edit ${cat.label}`}
                      className="cursor-pointer rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => startDelete(cat)}
                      disabled={cat.isSystem || isBusy}
                      title={
                        cat.isSystem
                          ? "Historical system categories cannot be deleted"
                          : "Delete category"
                      }
                      aria-label={`Delete ${cat.label}`}
                      className="cursor-pointer rounded-lg p-1.5 text-zinc-500 hover:bg-red-950/60 hover:text-red-300 disabled:pointer-events-none disabled:opacity-30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {isEditing && (
                  <div className="mt-3 space-y-2.5 border-t border-zinc-800/80 pt-3">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <Input
                        value={editLabel}
                        onChange={(e) => setEditLabel(e.target.value)}
                        placeholder="Category label"
                        aria-label="Edit category label"
                        className="text-xs"
                      />
                      <select
                        value={editIcon}
                        onChange={(e) => setEditIcon(e.target.value)}
                        aria-label="Edit category icon"
                        className="h-9 rounded-xl border border-zinc-800 bg-[#09090b] px-2.5 text-xs text-zinc-200 focus:border-[rgba(var(--il-accent-rgb),0.6)] focus:outline-none"
                      >
                        {ICON_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <label className="flex items-center justify-between rounded-xl border border-zinc-800 bg-[#09090b] px-3 text-xs text-zinc-300">
                        <span>Visible on /</span>
                        <Switch
                          checked={editVisible}
                          onCheckedChange={setEditVisible}
                          ariaLabel="Category visibility"
                        />
                      </label>
                    </div>
                    <Input
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      placeholder="Short editorial description shown on Grouped Sections layout"
                      aria-label="Edit category description"
                      maxLength={160}
                      className="text-xs"
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingSlug(null)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={isBusy || !editLabel.trim()}
                        onClick={() => void handleSaveEdit(cat.slug)}
                      >
                        Save Category
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Create New Category */}
        <form
          onSubmit={handleCreate}
          className="space-y-3 rounded-xl border border-zinc-800/90 bg-[#09090b]/85 p-3.5"
        >
          <p className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
            <FolderPlus className="h-4 w-4 text-[var(--il-accent)]" />
            Add Custom Category
          </p>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <Input
              required
              maxLength={48}
              value={newLabel}
              onChange={(e) => handleLabelInput(e.target.value)}
              placeholder="Label (e.g. Case Studies)"
              aria-label="New category label"
              className="text-xs"
            />
            <Input
              required
              maxLength={32}
              value={newSlug}
              onChange={(e) => {
                setSlugTouched(true);
                setNewSlug(normalizeCategorySlug(e.target.value));
              }}
              placeholder="slug (e.g. case-studies)"
              aria-label="New category slug"
              className="font-mono text-xs"
            />
            <select
              value={newIcon}
              onChange={(e) => setNewIcon(e.target.value)}
              aria-label="New category icon"
              className="h-9 rounded-xl border border-zinc-800 bg-[#111114] px-2.5 text-xs text-zinc-200 focus:border-[rgba(var(--il-accent-rgb),0.6)] focus:outline-none"
            >
              {ICON_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              maxLength={160}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Optional description for section headers"
              aria-label="New category description"
              className="flex-1 text-xs"
            />
            <label className="flex shrink-0 items-center gap-2 text-xs text-zinc-300">
              <Switch
                checked={newVisible}
                onCheckedChange={setNewVisible}
                ariaLabel="New category visible on public directory"
              />
              Visible on /
            </label>
            <Button
              type="submit"
              size="sm"
              disabled={isBusy || !newLabel.trim()}
            >
              Create
            </Button>
          </div>
        </form>
      </div>
    </DialogModal>
  );
}
