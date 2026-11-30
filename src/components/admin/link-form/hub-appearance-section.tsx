"use client";

import React, { useState } from "react";
import { Image as ImageIcon, Sparkles } from "lucide-react";
import {
  Badge,
  Button,
  CollapsibleSection,
  Input,
  Select,
  Switch,
} from "@/components/ui/primitives";
import {
  classifyEditorialImageOrigin,
  HUB_BACKGROUND_STYLES,
  HUB_COVER_ASPECT_RATIOS,
  HUB_COVER_FITS,
  HUB_COVER_POSITIONS,
  HUB_HERO_ARTWORK_OPTIONS,
  HUB_HERO_COMPOSITIONS,
  HUB_LAYOUT_MODES,
  HUB_LAYOUT_PRESET_LIST,
  HUB_OVERLAY_GRADIENTS,
  isHubSectionVisible,
  isSafeEditorialImageUrl,
  LOCAL_COVER_ASSET_OPTIONS,
  validateEditorialImageUrl,
  type HubAppearance,
  type HubBackgroundStyle,
  type HubCoverAspectRatio,
  type HubCoverFit,
  type HubCoverPosition,
  type HubHeroArtworkId,
  type HubHeroComposition,
  type HubLayoutMode,
  type HubLayoutPresetId,
  type HubOverlayGradient,
  type HubSectionVisibility,
} from "@/lib/hub-appearance";
import {
  isValidHexColor,
  THEME_PRESET_LIST,
  type ThemePresetId,
} from "@/lib/themes";

export interface HubAppearanceSectionProps {
  open: boolean;
  onToggle: () => void;
  appearance: HubAppearance;
  onChange: (next: HubAppearance) => void;
  customOgImageUrl: string;
  themePreset?: ThemePresetId | "custom" | "";
  onThemePresetChange?: (value: ThemePresetId | "custom" | "") => void;
  themeAccentHex?: string;
  onThemeAccentHexChange?: (value: string) => void;
}

const VISIBILITY_TOGGLES: Array<{
  key: keyof HubSectionVisibility;
  label: string;
}> = [
  { key: "hero", label: "Hero Stage" },
  { key: "repo", label: "GitHub Repo" },
  { key: "techStack", label: "Tech Cards" },
  { key: "gallery", label: "Gallery" },
  { key: "tags", label: "Topic Tags" },
  { key: "footer", label: "Footer" },
];

/** Visual Composer & Editorial Appearance Studio for Rich HUB pages. */
export function HubAppearanceSection({
  open,
  onToggle,
  appearance,
  onChange,
  customOgImageUrl,
  themePreset = "",
  onThemePresetChange,
  themeAccentHex = "#10b981",
  onThemeAccentHexChange,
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

  const toggleVisibility = (key: keyof HubSectionVisibility) => {
    const current = appearance.sectionVisibility ?? {};
    const currentVal = isHubSectionVisible(current, key);
    onChange({
      ...appearance,
      sectionVisibility: {
        ...current,
        [key]: !currentVal,
      },
    });
  };

  const activeBadge = appearance.layoutPreset
    ? `Preset: ${appearance.layoutPreset}`
    : isValidCover
      ? "Cover configured"
      : appearance.heroArtwork
        ? "SVG Artwork"
        : appearance.eyebrow?.trim()
          ? "Eyebrow set"
          : undefined;

  return (
    <CollapsibleSection
      open={open}
      onToggle={onToggle}
      icon={<ImageIcon className="h-3.5 w-3.5 text-emerald-400" />}
      title="Visual Appearance (Preset, Hero Composer & Art Direction)"
      badge={
        activeBadge ? <Badge variant="emerald">{activeBadge}</Badge> : undefined
      }
    >
      <div className="space-y-4">
        {/* Preset + Hero Composition + Artwork */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="text-[11px] font-medium text-zinc-300">
              Layout Preset
            </label>
            <Select
              aria-label="HUB layout preset"
              value={appearance.layoutPreset ?? ""}
              onChange={(e) =>
                updateField(
                  "layoutPreset",
                  (e.target.value || undefined) as
                    | HubLayoutPresetId
                    | undefined,
                )
              }
              className="mt-1 rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="">Auto (Infer from category/media)</option>
              {HUB_LAYOUT_PRESET_LIST.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="text-[11px] font-medium text-zinc-300">
              Hero Composition
            </label>
            <Select
              aria-label="Hero composition"
              value={appearance.heroComposition ?? ""}
              onChange={(e) =>
                updateField(
                  "heroComposition",
                  (e.target.value || undefined) as
                    | HubHeroComposition
                    | undefined,
                )
              }
              className="mt-1 rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="">Auto (Preset default)</option>
              {HUB_HERO_COMPOSITIONS.map((comp) => (
                <option key={comp} value={comp}>
                  {comp === "conceptual"
                    ? "Conceptual SVG Stage"
                    : comp === "framed"
                      ? "Framed Screenshot Cover"
                      : comp === "split"
                        ? "Wide Split (Desktop)"
                        : "Minimal (Typography Only)"}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="text-[11px] font-medium text-zinc-300">
              Conceptual Hero Artwork
            </label>
            <Select
              aria-label="Conceptual hero artwork"
              value={appearance.heroArtwork ?? ""}
              onChange={(e) =>
                updateField(
                  "heroArtwork",
                  (e.target.value || null) as HubHeroArtworkId | null,
                )
              }
              className="mt-1 rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="">None (Use Cover Image)</option>
              {HUB_HERO_ARTWORK_OPTIONS.map((art) => (
                <option key={art.id} value={art.id}>
                  {art.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {/* Eyebrow + Background Style + Legacy Mode */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="text-[11px] font-medium text-zinc-300">
              Editorial Subtitle (Eyebrow)
            </label>
            <Input
              maxLength={80}
              value={appearance.eyebrow ?? ""}
              onChange={(e) =>
                updateField("eyebrow", e.target.value ? e.target.value : null)
              }
              placeholder="SCIENTIFIC COMPUTING / RELATIVITY"
              aria-label="HUB editorial eyebrow"
              className="mt-1 font-mono text-xs uppercase"
            />
          </div>

          <div>
            <label className="text-[11px] font-medium text-zinc-300">
              Background Style
            </label>
            <Select
              aria-label="Background style"
              value={appearance.backgroundStyle ?? ""}
              onChange={(e) =>
                updateField(
                  "backgroundStyle",
                  (e.target.value || undefined) as
                    | HubBackgroundStyle
                    | undefined,
                )
              }
              className="mt-1 rounded-lg px-2.5 py-1.5 text-xs capitalize"
            >
              <option value="">Preset default</option>
              {HUB_BACKGROUND_STYLES.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="text-[11px] font-medium text-zinc-300">
              Legacy Density Fallback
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
              <option value="">Auto Showcase</option>
              {HUB_LAYOUT_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {mode === "showcase" ? "Showcase" : "Classic Compact"}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {/* Accent & Dual Color Controls */}
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-zinc-800/80 bg-[#09090b]/60 p-3 sm:grid-cols-3">
          {onThemePresetChange && (
            <div>
              <label className="text-[11px] font-medium text-zinc-300">
                Primary Accent Palette
              </label>
              <Select
                aria-label="Visual accent color preset"
                value={themePreset}
                onChange={(e) =>
                  onThemePresetChange(
                    e.target.value as ThemePresetId | "custom" | "",
                  )
                }
                className="mt-1 rounded-lg px-2.5 py-1.5 text-xs"
              >
                <option value="">Inherit Studio Default</option>
                {THEME_PRESET_LIST.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label} ({preset.accentHex})
                  </option>
                ))}
                <option value="custom">Custom Primary HEX</option>
              </Select>
            </div>
          )}

          {themePreset === "custom" && onThemeAccentHexChange ? (
            <div>
              <label className="text-[11px] font-medium text-zinc-300">
                Custom Primary HEX
              </label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="color"
                  value={
                    isValidHexColor(themeAccentHex) ? themeAccentHex : "#10b981"
                  }
                  onChange={(e) => onThemeAccentHexChange(e.target.value)}
                  className="h-9 w-10 cursor-pointer rounded-lg border border-zinc-800 bg-[#111114] p-1"
                />
                <Input
                  value={themeAccentHex}
                  onChange={(e) => onThemeAccentHexChange(e.target.value)}
                  placeholder="#10b981"
                  className="font-mono text-xs"
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="text-[11px] font-medium text-zinc-300">
                Secondary Ambient HEX (Optional)
              </label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="color"
                  value={
                    isValidHexColor(appearance.secondaryAccentHex)
                      ? appearance.secondaryAccentHex!
                      : "#f59e0b"
                  }
                  onChange={(e) =>
                    updateField("secondaryAccentHex", e.target.value)
                  }
                  aria-label="Secondary ambient accent color picker"
                  className="h-9 w-10 cursor-pointer rounded-lg border border-zinc-800 bg-[#111114] p-1"
                />
                <Input
                  value={appearance.secondaryAccentHex ?? ""}
                  onChange={(e) =>
                    updateField(
                      "secondaryAccentHex",
                      e.target.value ? e.target.value : null,
                    )
                  }
                  placeholder="#f59e0b"
                  aria-label="Secondary ambient accent HEX"
                  className="font-mono text-xs"
                />
              </div>
            </div>
          )}

          <div className="flex items-end pb-1">
            <label className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-[#111114]/80 px-3 py-2 text-[11px] text-zinc-300">
              <span>Subtle Hero Motion</span>
              <Switch
                checked={Boolean(appearance.heroAnimated)}
                onCheckedChange={(checked) =>
                  updateField("heroAnimated", checked ? true : undefined)
                }
                ariaLabel="Enable subtle hero motion"
              />
            </label>
          </div>
        </div>

        {/* Cover Image URL + Target + Alt */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-[11px] font-medium text-zinc-300">
              Cover Image URL (for Framed Hero or Fallback; OG stays separate)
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
              Third-party image origin: loads with <code>no-referrer</code>.
              Prefer local <code>/covers/...</code> assets.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="text-[11px] font-medium text-zinc-300">
              Cover Alt Text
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
              Hero / Cover Click Destination URL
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
              placeholder="https://... (empty = non-clickable hero)"
              aria-label="Cover click target URL"
              className="mt-1 font-mono text-xs"
            />
          </div>
        </div>

        {/* Framing: Ratio, Fit, Position, Overlay Gradient */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="text-[11px] font-medium text-zinc-300">
              Aspect Ratio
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
              className="mt-1 rounded-lg px-2 py-1.5 text-xs"
            >
              {HUB_COVER_ASPECT_RATIOS.map((ratio) => (
                <option key={ratio} value={ratio}>
                  {ratio}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="text-[11px] font-medium text-zinc-300">
              Image Fit
            </label>
            <Select
              aria-label="Cover image fit"
              value={appearance.coverFit ?? "cover"}
              onChange={(e) =>
                updateField("coverFit", e.target.value as HubCoverFit)
              }
              className="mt-1 rounded-lg px-2 py-1.5 text-xs"
            >
              {HUB_COVER_FITS.map((fit) => (
                <option key={fit} value={fit}>
                  {fit === "cover" ? "Cover" : "Contain"}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="text-[11px] font-medium text-zinc-300">
              Focus Position
            </label>
            <Select
              aria-label="Cover image position"
              value={appearance.coverPosition ?? "center"}
              onChange={(e) =>
                updateField("coverPosition", e.target.value as HubCoverPosition)
              }
              className="mt-1 rounded-lg px-2 py-1.5 text-xs capitalize"
            >
              {HUB_COVER_POSITIONS.map((pos) => (
                <option key={pos} value={pos}>
                  {pos}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="text-[11px] font-medium text-zinc-300">
              Hero Overlay
            </label>
            <Select
              aria-label="Hero overlay gradient"
              value={appearance.overlayGradient ?? ""}
              onChange={(e) =>
                updateField(
                  "overlayGradient",
                  (e.target.value || undefined) as
                    | HubOverlayGradient
                    | undefined,
                )
              }
              className="mt-1 rounded-lg px-2 py-1.5 text-xs"
            >
              <option value="">Preset default</option>
              {HUB_OVERLAY_GRADIENTS.map((ov) => (
                <option key={ov} value={ov}>
                  {ov}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {/* Section Visibility Controls */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-medium text-zinc-300">
            Visible Card Sections (Tech Cards, Gallery &amp; Tags are opt-in)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {VISIBILITY_TOGGLES.map((item) => {
              const enabled = isHubSectionVisible(
                appearance.sectionVisibility,
                item.key,
              );
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleVisibility(item.key)}
                  aria-pressed={enabled}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                    enabled
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                      : "border-zinc-800 bg-[#09090b] text-zinc-500 line-through"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {isSafeEditorialImageUrl(coverUrl) && !imgFailed && (
          <div className="overflow-hidden rounded-xl border border-zinc-800 bg-[#050507]">
            <div className="aspect-[16/9] max-h-36 w-full overflow-hidden">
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
