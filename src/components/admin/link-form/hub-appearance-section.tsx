"use client";

import React, { useState } from "react";
import { Image as ImageIcon, Sparkles } from "lucide-react";
import {
  Badge,
  Button,
  CollapsibleSection,
  Input,
  Select,
} from "@/components/ui/primitives";
import {
  classifyEditorialImageOrigin,
  HUB_COVER_ASPECT_RATIOS,
  HUB_COVER_FITS,
  HUB_LAYOUT_MODES,
  isSafeEditorialImageUrl,
  LOCAL_COVER_ASSET_OPTIONS,
  validateEditorialImageUrl,
  type HubAppearance,
  type HubCoverAspectRatio,
  type HubCoverFit,
  type HubLayoutMode,
} from "@/lib/hub-appearance";

export interface HubAppearanceSectionProps {
  open: boolean;
  onToggle: () => void;
  appearance: HubAppearance;
  onChange: (next: HubAppearance) => void;
  customOgImageUrl: string;
}

/** Collapsible HUB Visual Appearance fieldset for editorial cover hero & typography. */
export function HubAppearanceSection({
  open,
  onToggle,
  appearance,
  onChange,
  customOgImageUrl,
}: HubAppearanceSectionProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const coverUrl = appearance.coverImageUrl ?? "";
  const coverUrlError = coverUrl.trim()
    ? validateEditorialImageUrl(coverUrl)
    : null;
  const isValidCover = Boolean(coverUrl.trim() && !coverUrlError);
  const originKind = isValidCover
    ? classifyEditorialImageOrigin(coverUrl)
    : "local";
  const hasUsableCustomOg = Boolean(
    customOgImageUrl.trim() && !validateEditorialImageUrl(customOgImageUrl),
  );

  const updateField = <K extends keyof HubAppearance>(
    key: K,
    value: HubAppearance[K],
  ) => {
    if (key === "coverImageUrl") setImgFailed(false);
    onChange({
      ...appearance,
      [key]: value,
    });
  };

  return (
    <CollapsibleSection
      open={open}
      onToggle={onToggle}
      icon={<ImageIcon className="h-3.5 w-3.5 text-emerald-400" />}
      title="Visual Appearance (Editorial Cover & Hero)"
      badge={
        isValidCover ? (
          <Badge variant="emerald">Cover configured</Badge>
        ) : appearance.eyebrow?.trim() ? (
          <Badge variant="default">Eyebrow set</Badge>
        ) : undefined
      }
    >
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="text-[11px] font-medium text-zinc-300">
              Landing Layout
            </label>
            <Select
              aria-label="HUB landing layout"
              value={appearance.layout ?? ""}
              onChange={(e) =>
                updateField(
                  "layout",
                  (e.target.value || undefined) as HubLayoutMode | undefined,
                )
              }
              className="mt-1 rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="">
                Auto (Showcase when cover/eyebrow set, else Classic)
              </option>
              {HUB_LAYOUT_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {mode === "showcase"
                    ? "Showcase (Wide 680px + Editorial Hero)"
                    : "Classic (Compact 520px)"}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="text-[11px] font-medium text-zinc-300">
              Editorial Eyebrow (replaces category pill)
            </label>
            <Input
              maxLength={80}
              value={appearance.eyebrow ?? ""}
              onChange={(e) =>
                updateField("eyebrow", e.target.value ? e.target.value : null)
              }
              placeholder="SCIENTIFIC COMPUTING / NUMERICAL RELATIVITY"
              aria-label="HUB editorial eyebrow"
              className="mt-1 font-mono text-xs uppercase"
            />
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-[11px] font-medium text-zinc-300">
              Cover Image URL (shown above title; separate from OG social card)
            </label>
            {customOgImageUrl.trim() && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  if (hasUsableCustomOg) {
                    updateField("coverImageUrl", customOgImageUrl.trim());
                  }
                }}
                disabled={!hasUsableCustomOg}
                title={
                  hasUsableCustomOg
                    ? "Copy custom Open Graph image URL into Cover Image URL without modifying OG settings"
                    : "Custom OG image URL must be a safe HTTPS or /covers/ raster image"
                }
                className="h-6 px-2 text-[11px] text-emerald-400 hover:text-emerald-300"
              >
                <Sparkles className="h-3 w-3" />
                Use custom Open Graph image as cover
              </Button>
            )}
          </div>
          <Input
            list="hub-cover-presets"
            value={coverUrl}
            onChange={(e) =>
              updateField(
                "coverImageUrl",
                e.target.value ? e.target.value : null,
              )
            }
            placeholder="/covers/kerr-spacetime-workstation.webp or https://..."
            aria-label="Cover image URL"
            className="mt-1 font-mono text-xs"
          />
          <datalist id="hub-cover-presets">
            {LOCAL_COVER_ASSET_OPTIONS.map((opt) => (
              <option key={opt.path} value={opt.path}>
                {opt.label}
              </option>
            ))}
          </datalist>

          {coverUrlError && (
            <p role="alert" className="mt-1 text-[11px] text-red-400">
              {coverUrlError}
            </p>
          )}
          {!coverUrlError && originKind === "third-party" && (
            <p className="mt-1 text-[11px] text-amber-300">
              Third-party image origin: visitors fetch this image from the
              external host (<code>referrerpolicy=&quot;no-referrer&quot;</code>{" "}
              is enabled). Prefer self-hosted <code>/covers/...</code> or
              first-party HTTPS assets.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="text-[11px] font-medium text-zinc-300">
              Cover Alt Text (Accessibility)
            </label>
            <Input
              maxLength={180}
              value={appearance.coverAlt ?? ""}
              onChange={(e) =>
                updateField("coverAlt", e.target.value ? e.target.value : null)
              }
              placeholder="Interactive Kerr spacetime visualization"
              aria-label="Cover alt text"
              className="mt-1 text-xs"
            />
          </div>
          <div>
            <label className="text-[11px] font-medium text-zinc-300">
              Cover Click Target URL (Optional)
            </label>
            <Input
              type="url"
              value={appearance.coverTargetUrl ?? ""}
              onChange={(e) =>
                updateField(
                  "coverTargetUrl",
                  e.target.value ? e.target.value : null,
                )
              }
              placeholder="https://... (empty = non-interactive cover)"
              aria-label="Cover click target URL"
              className="mt-1 font-mono text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="text-[11px] font-medium text-zinc-300">
              Cover Aspect Ratio
            </label>
            <Select
              aria-label="Cover aspect ratio"
              value={appearance.coverAspectRatio ?? "16:9"}
              onChange={(e) =>
                updateField(
                  "coverAspectRatio",
                  e.target.value as HubCoverAspectRatio,
                )
              }
              className="mt-1 rounded-lg px-2.5 py-1.5 text-xs"
            >
              {HUB_COVER_ASPECT_RATIOS.map((ratio) => (
                <option key={ratio} value={ratio}>
                  {ratio} {ratio === "16:9" ? "(Recommended)" : ""}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="text-[11px] font-medium text-zinc-300">
              Cover Image Fit
            </label>
            <Select
              aria-label="Cover image fit"
              value={appearance.coverFit ?? "cover"}
              onChange={(e) =>
                updateField("coverFit", e.target.value as HubCoverFit)
              }
              className="mt-1 rounded-lg px-2.5 py-1.5 text-xs"
            >
              {HUB_COVER_FITS.map((fit) => (
                <option key={fit} value={fit}>
                  {fit === "cover"
                    ? "Cover (Full-bleed artwork crop)"
                    : "Contain (Preserve full UI screenshot)"}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {isSafeEditorialImageUrl(coverUrl) && !imgFailed && (
          <div className="overflow-hidden rounded-xl border border-zinc-800 bg-[#050507]">
            <div className="aspect-[16/9] max-h-40 w-full overflow-hidden">
              <img
                src={coverUrl.trim()}
                alt={appearance.coverAlt?.trim() || "Cover preview"}
                referrerPolicy={
                  coverUrl.trim().startsWith("https://")
                    ? "no-referrer"
                    : undefined
                }
                onError={() => setImgFailed(true)}
                className={`h-full w-full ${
                  appearance.coverFit === "contain"
                    ? "object-contain"
                    : "object-cover"
                }`}
              />
            </div>
          </div>
        )}
      </div>
    </CollapsibleSection>
  );
}
