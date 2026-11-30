"use client";

import { useEffect, type RefObject } from "react";
import type { LinkDTO } from "@/lib/types/link-dto";

export interface UseAdminGridListenersOptions {
  items: LinkDTO[];
  refreshFirstPage: () => Promise<void>;
  searchInputRef: RefObject<HTMLInputElement | null>;
  hasOpenOverlay: boolean;
  onOpenNewLink: () => void;
  onOpenEditLink: (link: LinkDTO) => void;
}

/**
 * Coordinates Command Palette custom events, URL deep-links (`?new=1`, `?edit=`),
 * and global admin keyboard shortcuts (`/` search focus, `N` create link).
 */
export function useAdminGridListeners({
  items,
  refreshFirstPage,
  searchInputRef,
  hasOpenOverlay,
  onOpenNewLink,
  onOpenEditLink,
}: UseAdminGridListenersOptions) {
  useEffect(() => {
    const onNewLink = () => onOpenNewLink();
    const onEditLink = (event: Event) => {
      const detail = (event as CustomEvent<LinkDTO>).detail;
      if (detail) onOpenEditLink(detail);
    };
    const onLinksUpdated = () => {
      void refreshFirstPage();
    };

    window.addEventListener("insidelink:new-link", onNewLink);
    window.addEventListener("insidelink:edit-link", onEditLink);
    window.addEventListener("insidelink:links-updated", onLinksUpdated);

    const params = new URLSearchParams(window.location.search);
    if (params.get("new") === "1") {
      onOpenNewLink();
      params.delete("new");
      const nextSearch = params.toString();
      window.history.replaceState(
        null,
        "",
        nextSearch ? `?${nextSearch}` : window.location.pathname,
      );
    } else {
      const editId = params.get("edit");
      if (editId) {
        const localMatch = items.find((item) => item.id === editId);
        if (localMatch) {
          onOpenEditLink(localMatch);
        } else {
          fetch(`/api/v1/links/${encodeURIComponent(editId)}`)
            .then(async (res) => {
              if (!res.ok) return;
              const link = (await res.json()) as LinkDTO;
              onOpenEditLink(link);
            })
            .catch(() => undefined);
        }
        params.delete("edit");
        const nextSearch = params.toString();
        window.history.replaceState(
          null,
          "",
          nextSearch ? `?${nextSearch}` : window.location.pathname,
        );
      }
    }

    return () => {
      window.removeEventListener("insidelink:new-link", onNewLink);
      window.removeEventListener("insidelink:edit-link", onEditLink);
      window.removeEventListener("insidelink:links-updated", onLinksUpdated);
    };
  }, [items, refreshFirstPage, onOpenNewLink, onOpenEditLink]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || hasOpenOverlay) return;

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        target?.isContentEditable
      ) {
        return;
      }

      if (e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        onOpenNewLink();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hasOpenOverlay, searchInputRef, onOpenNewLink]);
}
