"use client";

import React from "react";
import { ChevronDown, ChevronRight, Sparkles } from "lucide-react";
import { HubBlockRenderer } from "@/components/hub/hub-landing-view";
import { formatCategoryFallbackLabel } from "@/lib/categories";
import type { LinkCategory } from "@/lib/types/link-dto";
import type { ResolvedThemeTokens } from "@/lib/themes";
import type { HubLinkItem } from "@/lib/validations/link.schema";

/** Responsive Mobile/Desktop live preview card for HUB block editing. */
export function HubLivePreviewPanel({
  open,
  onToggle,
  device,
  onDeviceChange,
  previewThemeTokens,
  category,
  title,
  description,
  hubLinks,
}: {
  open: boolean;
  onToggle: () => void;
  device: "mobile" | "desktop";
  onDeviceChange: (device: "mobile" | "desktop") => void;
  previewThemeTokens: ResolvedThemeTokens;
  category: LinkCategory;
  title: string;
  description: string;
  hubLinks: HubLinkItem[];
}) {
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
          Live HUB Preview
        </button>

        {open && (
          <div className="inline-flex rounded-lg border border-zinc-800 bg-[#09090b] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => onDeviceChange("mobile")}
              className={`cursor-pointer rounded-md px-2 py-1 ${
                device === "mobile" ? "bg-zinc-800 text-white" : "text-zinc-400"
              }`}
            >
              Mobile (375px)
            </button>
            <button
              type="button"
              onClick={() => onDeviceChange("desktop")}
              className={`cursor-pointer rounded-md px-2 py-1 ${
                device === "desktop"
                  ? "bg-zinc-800 text-white"
                  : "text-zinc-400"
              }`}
            >
              Desktop
            </button>
          </div>
        )}
      </div>

      {open && (
        <div className="border-t border-zinc-800/80 p-3.5">
          <div
            className={`mx-auto rounded-2xl border border-zinc-800 p-4 ${
              device === "mobile" ? "max-w-[375px]" : "max-w-lg"
            }`}
            style={{
              backgroundColor: previewThemeTokens.canvasHex,
              backgroundImage: `radial-gradient(ellipse 80% 45% at 50% -10%, rgba(${previewThemeTokens.accentRgb}, ${previewThemeTokens.glowAlpha}), transparent 70%)`,
            }}
          >
            <span
              className="inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider"
              style={{
                borderColor: `rgba(${previewThemeTokens.accentRgb}, 0.35)`,
                backgroundColor: `rgba(${previewThemeTokens.accentRgb}, 0.1)`,
                color: previewThemeTokens.accentMutedHex,
              }}
            >
              {formatCategoryFallbackLabel(category)} · HUB
            </span>
            <h4 className="mt-2.5 text-lg font-semibold text-white">
              {title.trim() || "Untitled HUB"}
            </h4>
            {description.trim() && (
              <p className="mt-1 text-xs text-zinc-400">{description.trim()}</p>
            )}
            <div className="mt-4 flex flex-col gap-2">
              {hubLinks.map((block) => (
                <HubBlockRenderer
                  key={block.id}
                  item={block}
                  onSubLinkClick={() => undefined}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
