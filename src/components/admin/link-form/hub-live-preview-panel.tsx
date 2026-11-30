"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Maximize2,
  Minimize2,
  Sparkles,
} from "lucide-react";
import { renderHubDocumentHtml } from "@/components/hub/hub-document-renderer";
import {
  normalizeHubAppearance,
  type HubAppearance,
} from "@/lib/hub-appearance";
import type { LinkThemeOverride, ResolvedThemeTokens } from "@/lib/themes";
import type { LinkCategory, LinkDTO } from "@/lib/types/link-dto";
import type { HubLinkItem } from "@/lib/validations/link.schema";

export type PreviewDeviceMode = "mobile" | "tablet" | "desktop";

/** True 1:1 live preview rendering the exact production HUB HTML inside a sandboxed iframe. */
export function HubLivePreviewPanel({
  open,
  onToggle,
  device,
  onDeviceChange,
  previewThemeTokens,
  linkTheme,
  category,
  slug,
  title,
  description,
  tags,
  hubLinks,
  hubAppearance,
}: {
  open: boolean;
  onToggle: () => void;
  device: PreviewDeviceMode;
  onDeviceChange: (device: PreviewDeviceMode) => void;
  previewThemeTokens: ResolvedThemeTokens;
  linkTheme?: LinkThemeOverride | null;
  category: LinkCategory;
  slug?: string;
  title: string;
  description: string;
  tags?: string[];
  hubLinks: HubLinkItem[];
  hubAppearance?: HubAppearance | null;
}) {
  const [expanded, setExpanded] = useState(false);

  const previewHtml = useMemo(() => {
    if (!open) return "";
    const normalizedAppearance = normalizeHubAppearance(hubAppearance);
    const cleanSlug = slug?.trim() || "preview-hub";
    const dto: LinkDTO = {
      id: "preview",
      slug: cleanSlug,
      shortUrl: `https://links.cristianarando.dev/${cleanSlug}`,
      type: "HUB",
      destinationUrl: null,
      redirectStatus: 307,
      forwardQueryParams: false,
      hubLinks,
      title: title.trim() || "Untitled HUB",
      description: description.trim() || null,
      ogImageUrl: null,
      ogMode: "auto",
      category,
      tags: tags ?? [],
      icon: "link",
      isActive: true,
      isPublic: true,
      isPinned: false,
      sortOrder: 0,
      isNoindex: false,
      hasPin: false,
      isScheduled: false,
      startsAt: null,
      isExpired: false,
      expiresAt: null,
      expiredRedirectUrl: null,
      maxClicks: null,
      clicksCount: 0,
      isCloaked: false,
      theme: linkTheme ?? null,
      hubAppearance: normalizedAppearance,
      routingRules: [],
      healthStatus: null,
      healthStatusCode: null,
      healthLatencyMs: null,
      healthCheckedAt: null,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };

    return renderHubDocumentHtml(dto, {
      themeTokens: previewThemeTokens,
      previewMode: true,
    });
  }, [
    open,
    hubAppearance,
    slug,
    hubLinks,
    title,
    description,
    category,
    tags,
    previewThemeTokens,
    linkTheme,
  ]);

  const frameWidthClass =
    device === "mobile"
      ? "w-[390px] max-w-full"
      : device === "tablet"
        ? "w-[768px] max-w-full"
        : "w-full";

  const frameHeightClass = expanded ? "h-[78vh]" : "h-[540px]";

  return (
    <div className="rounded-xl border border-zinc-800/90 bg-[#111114]/60">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-200 hover:text-white"
        >
          {open ? (
            <ChevronDown className="h-4 w-4 text-zinc-400" />
          ) : (
            <ChevronRight className="h-4 w-4 text-zinc-400" />
          )}
          <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
          1:1 Production HUB Preview
        </button>

        {open && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-zinc-800 bg-[#09090b] p-0.5 text-[11px]">
              {(
                [
                  { id: "mobile", label: "Mobile (390px)" },
                  { id: "tablet", label: "Tablet (768px)" },
                  { id: "desktop", label: "Desktop" },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onDeviceChange(mode.id)}
                  className={`cursor-pointer rounded-md px-2 py-1 ${
                    device === mode.id
                      ? "bg-zinc-800 text-white"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-label={
                expanded ? "Collapse preview height" : "Expand preview height"
              }
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-800 bg-[#09090b] px-2 py-1 text-[11px] text-zinc-300 hover:border-zinc-700 hover:text-white"
            >
              {expanded ? (
                <>
                  <Minimize2 className="h-3 w-3" /> Compact
                </>
              ) : (
                <>
                  <Maximize2 className="h-3 w-3" /> Tall
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {open && (
        <div className="border-t border-zinc-800/80 bg-[#06070a] p-3">
          <div className="flex justify-center overflow-x-auto">
            <iframe
              title="Live 1:1 HUB Preview"
              srcDoc={previewHtml}
              sandbox="allow-scripts"
              className={`${frameWidthClass} ${frameHeightClass} rounded-xl border border-zinc-800 bg-[#09090b] transition-all`}
            />
          </div>
        </div>
      )}
    </div>
  );
}
