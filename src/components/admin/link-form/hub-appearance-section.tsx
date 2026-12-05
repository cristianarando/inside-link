"use client";

import React, { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button, Input, Select, Switch } from "@/components/ui/primitives";
import {
  classifyEditorialImageOrigin,
  HUB_BACKGROUND_STYLES,
  HUB_COVER_ASPECT_RATIOS,
  HUB_COVER_FITS,
  HUB_COVER_POSITIONS,
  HUB_HERO_ARTWORK_OPTIONS,
  HUB_HERO_COMPOSITIONS,
  getCoverAspectCssValue,
  getCoverPositionCssValue,
  resolveHubPreset,
  resolveEffectiveHeroComposition,
  HUB_LAYOUT_PRESET_LIST,
  HUB_OVERLAY_GRADIENTS,
  isHubSectionVisible,
  isSafeEditorialImageUrl,
  LOCAL_COVER_ASSET_OPTIONS,
  validateEditorialImageUrl,
  type HubAppearance,
  type HubCoverAspectRatio,
  type HubCoverFit,
  type HubCoverPosition,
  type HubHeroArtworkId,
  type HubLayoutPresetId,
  type HubOverlayGradient,
  type HubSectionVisibility,
} from "@/lib/hub-appearance";
import {
  isValidHexColor,
  THEME_PRESET_LIST,
  type ThemePresetId,
} from "@/lib/themes";

import { hubBackground, heroOverlay } from "@/lib/hub-treatments";
import { VisualChoices, CompositionSample } from "./visual-choices";

export interface HubAppearanceSectionProps {
  category: string;
  studioAccent: string;
  activeAccent: string;
  canvas: string;
  appearance: HubAppearance;
  onChange: (next: HubAppearance) => void;
  customOgImageUrl: string;
  tagsCount?: number;
  themePreset?: ThemePresetId | "custom" | "";
  onThemePresetChange: (value: ThemePresetId | "custom" | "") => void;
  themeAccentHex?: string;
  onThemeAccentHexChange: (value: string) => void;
}

const HERO_COMPOSITION_LABELS: Record<string, string> = {
  conceptual: "Artwork (SVG)",
  framed: "Cover Image",
  split: "Split Layout",
  minimal: "Text Only",
};

const VISIBILITY_TOGGLES: Array<{
  key: keyof HubSectionVisibility;
  label: string;
}> = [
  { key: "hero", label: "Hero Stage" },
  { key: "repo", label: "GitHub Repo" },
  { key: "techStack", label: "Highlights" },
  { key: "gallery", label: "Gallery" },
  { key: "tags", label: "Tags" },
  { key: "footer", label: "Footer" },
];

/** Visual Composer & Editorial Appearance Studio for Rich HUB pages. */
export function HubAppearanceSection({
  category,
  studioAccent,
  activeAccent,
  canvas,
  appearance,
  onChange,
  customOgImageUrl,
  tagsCount = 0,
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

  const preset = resolveHubPreset(appearance, category);
  const effective = resolveEffectiveHeroComposition(appearance, preset);
  const defaultHero = resolveEffectiveHeroComposition(
    { ...appearance, heroComposition: undefined },
    preset,
  );
  const requested = appearance.heroComposition ?? preset.defaultHeroComposition;
  const heroEnabled = isHubSectionVisible(appearance.sectionVisibility, "hero");
  const artworkControls =
    heroEnabled &&
    (requested === "conceptual" ||
      requested === "split" ||
      effective === "conceptual");
  const coverControls =
    heroEnabled &&
    requested !== "minimal" &&
    (requested === "framed" ||
      requested === "split" ||
      !appearance.heroArtwork);
  const techCount = appearance.techStack?.length ?? 0;
  const galleryCount = appearance.gallery?.length ?? 0;
  const showCrop =
    coverControls &&
    isValidCover &&
    (effective === "framed" ||
      (effective === "split" && !appearance.heroArtwork));
  const ambient = appearance.secondaryAccentHex || activeAccent;
  const background =
    appearance.backgroundStyle ?? preset.defaultBackgroundStyle;
  const sampleStyle = {
    "--il-accent": activeAccent,
    "--il-canvas": canvas,
    "--il-ambient": isValidHexColor(ambient) ? ambient : activeAccent,
  } as React.CSSProperties;
  const overlay =
    heroOverlay[appearance.overlayGradient ?? preset.defaultOverlayGradient];
  return (
    <div className="space-y-5" style={sampleStyle}>
      <VisualChoices
        label="Background style"
        value={appearance.backgroundStyle ?? ""}
        onChange={(value) => updateField("backgroundStyle", value || undefined)}
        options={["" as const, ...HUB_BACKGROUND_STYLES].map((id) => ({
          id,
          label: id || "Preset · " + preset.defaultBackgroundStyle,
          sample: (
            <span
              className="background-sample"
              style={{
                background: hubBackground(id || preset.defaultBackgroundStyle),
              }}
            />
          ),
        }))}
      />
      <VisualChoices
        compact
        label="Primary accent palette"
        value={themePreset}
        onChange={onThemePresetChange}
        options={[
          {
            id: "" as const,
            label: "Inherit Studio Default",
            accentHex: studioAccent,
          },
          ...THEME_PRESET_LIST,
          { id: "custom" as const, label: "Custom", accentHex: themeAccentHex },
        ].map((p) => ({
          ...p,
          sample: (
            <span
              className="color-sample"
              title={p.accentHex}
              style={{ backgroundColor: p.accentHex }}
            />
          ),
        }))}
      />
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="color"
          aria-label="Primary accent color"
          value={activeAccent}
          onChange={(e) => {
            onThemePresetChange("custom");
            onThemeAccentHexChange(e.target.value);
          }}
        />
        <Input
          aria-label="Primary accent HEX"
          value={themePreset === "custom" ? themeAccentHex : activeAccent}
          maxLength={7}
          className="max-w-28 font-mono text-xs"
          onChange={(e) => {
            onThemePresetChange("custom");
            onThemeAccentHexChange(e.target.value);
          }}
        />
      </div>
      {background === "aurora" && (
        <label className="block text-xs">
          Secondary ambient accent
          <span className="mt-1 flex gap-2">
            <input
              type="color"
              aria-label="Secondary ambient color"
              value={isValidHexColor(ambient) ? ambient : activeAccent}
              onChange={(e) =>
                updateField("secondaryAccentHex", e.target.value)
              }
            />
            <Input
              aria-label="Secondary ambient HEX"
              value={appearance.secondaryAccentHex ?? ""}
              placeholder={activeAccent}
              onChange={(e) =>
                updateField("secondaryAccentHex", e.target.value || null)
              }
            />
          </span>
        </label>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {" "}
        <div>
          <label className="text-[11px] font-medium text-zinc-300">
            Appearance preset
          </label>
          <Select
            aria-label="HUB layout preset"
            value={appearance.layoutPreset ?? ""}
            onChange={(e) =>
              updateField(
                "layoutPreset",
                (e.target.value || undefined) as HubLayoutPresetId | undefined,
              )
            }
            className="mt-1 rounded-lg px-2.5 py-1.5 text-xs"
          >
            <option value="">Auto · {preset.label}</option>
            {HUB_LAYOUT_PRESET_LIST.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </Select>
        </div>{" "}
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
      </div>
      {heroEnabled && (
        <div>
          <VisualChoices
            label="Hero composition"
            value={appearance.heroComposition ?? ""}
            onChange={(value) =>
              updateField("heroComposition", value || undefined)
            }
            options={["" as const, ...HUB_HERO_COMPOSITIONS].map((id) => ({
              id,
              label: id
                ? (HERO_COMPOSITION_LABELS[id] ?? id)
                : "Preset · " +
                  (HERO_COMPOSITION_LABELS[defaultHero] ?? defaultHero),
              sample: <CompositionSample variant={id || defaultHero} />,
            }))}
          />
          <p className="mt-1.5 text-[11px] text-zinc-400">
            Artwork (SVG) renders a generated vector visual; Cover Image
            displays your custom image URL.
          </p>
        </div>
      )}
      {artworkControls && (
        <div className="grid gap-3 sm:grid-cols-2">
          {" "}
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
          {appearance.heroArtwork && (
            <label className="flex items-center justify-between text-xs">
              Artwork motion{" "}
              <Switch
                checked={Boolean(appearance.heroAnimated)}
                onCheckedChange={(v) => updateField("heroAnimated", v)}
                ariaLabel="Artwork motion"
              />
            </label>
          )}
        </div>
      )}
      {coverControls && (
        <>
          {" "}
          {/* Cover Image URL + Target + Alt */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-[11px] font-medium text-zinc-300">
                Cover image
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
                  className="h-6 px-2 text-[11px] text-zinc-400 hover:text-zinc-300"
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
            {requested === "split" && Boolean(appearance.heroArtwork) && (
              <p className="mt-1 text-[11px] text-amber-300">
                Currently showing SVG Artwork in Split layout — set Artwork to
                None to display this Cover Image.
              </p>
            )}
          </div>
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
        </>
      )}
      {effective !== "minimal" && (
        <div>
          <label className="text-[11px] font-medium text-zinc-300">
            Hero click destination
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
      )}
      {showCrop && (
        <>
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
                  updateField(
                    "coverPosition",
                    e.target.value as HubCoverPosition,
                  )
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
                <option value="">
                  Preset · {preset.defaultOverlayGradient}
                </option>
                {HUB_OVERLAY_GRADIENTS.map((ov) => (
                  <option key={ov} value={ov}>
                    {ov}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </>
      )}
      {/* Section Visibility Controls */}
      <div className="space-y-1.5">
        <span className="text-[11px] font-medium text-zinc-300">
          Visible Card Sections (edit Highlights, Gallery &amp; Tags in Content)
        </span>
        <div className="flex flex-wrap gap-1.5">
          {VISIBILITY_TOGGLES.map((item) => {
            const enabled = isHubSectionVisible(
              appearance.sectionVisibility,
              item.key,
            );
            const countSuffix =
              item.key === "techStack"
                ? ` (${techCount})`
                : item.key === "gallery"
                  ? ` (${galleryCount})`
                  : item.key === "tags"
                    ? ` (${tagsCount})`
                    : "";
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => toggleVisibility(item.key)}
                aria-pressed={enabled}
                className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                  enabled
                    ? "border-zinc-500/40 bg-zinc-500/10 text-zinc-200"
                    : "border-zinc-800 bg-[#09090b] text-zinc-500 line-through"
                }`}
              >
                {item.label}
                {countSuffix}
              </button>
            );
          })}
        </div>
      </div>

      {showCrop && isSafeEditorialImageUrl(coverUrl) && !imgFailed && (
        <div className="overflow-hidden rounded-xl border border-zinc-800 bg-[#050507]">
          <div
            className="relative mx-auto max-w-xs overflow-hidden"
            style={{
              aspectRatio: getCoverAspectCssValue(appearance.coverAspectRatio),
            }}
          >
            <img
              src={coverUrl.trim()}
              alt={appearance.coverAlt?.trim() || "Cover preview"}
              referrerPolicy={
                coverUrl.trim().startsWith("https://")
                  ? "no-referrer"
                  : undefined
              }
              style={{
                objectPosition: getCoverPositionCssValue(
                  appearance.coverPosition,
                ),
              }}
              onError={() => setImgFailed(true)}
              className={`h-full w-full ${
                appearance.coverFit === "contain"
                  ? "object-contain"
                  : "object-cover"
              }`}
            />
            <span
              className="pointer-events-none absolute inset-0"
              style={{ background: overlay }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
