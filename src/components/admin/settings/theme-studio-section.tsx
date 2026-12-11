"use client";

import React, { useState } from "react";
import {
  Check,
  Grid2x2,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  List,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Type,
  Wand2,
} from "lucide-react";
import { Input, Switch } from "@/components/ui/primitives";
import {
  AMBIENT_PARTICLE_MODES,
  BACKGROUND_STYLES,
  CARD_STYLES,
  DIRECTORY_LAYOUTS,
  FONT_PAIR_LIST,
  GLOW_INTENSITIES,
  HERO_STYLES,
  HEX_COLOR_REGEX,
  KINETIC_ONE_CLICK_PRESETS,
  SOCIAL_CHIPS_STYLES,
  SURFACE_PALETTES,
  SURFACE_TONES,
  THEME_PRESETS,
  THEME_PRESET_LIST,
  TITLE_EFFECTS,
  getContrastRatio,
  getWcagRating,
  suggestAccessibleAccentHex,
  type AmbientParticleMode,
  type BackgroundStyle,
  type CardStyle,
  type DirectoryLayout,
  type FontPairId,
  type GlowIntensity,
  type HeroStyle,
  type KineticPresetDefinition,
  type SocialChipsStyle,
  type SurfaceTone,
  type ThemePresetId,
  type TitleEffect,
} from "@/lib/themes";
import { cn } from "@/lib/utils";

const SURFACE_LABELS: Record<SurfaceTone, { label: string; note: string }> = {
  obsidian: { label: "Obsidian", note: "Deep neutral #09090b" },
  graphite: { label: "Graphite", note: "Cool slate-indigo #0d0d12" },
  midnight: { label: "Midnight", note: "Abyssal navy #070a12" },
  alpine: { label: "Alpine Snow", note: "Crisp glacier white #f8fafc" },
  linen: { label: "Bento Linen", note: "Warm archival paper #faf8f5" },
  sakura: { label: "Tokyo Sakura", note: "Soft blossom wash #fff5f7" },
  brutalist: { label: "Sulfur Pop", note: "Editorial yellow #fef08a" },
};

const GLOW_LABELS: Record<GlowIntensity, { label: string; note: string }> = {
  none: { label: "None", note: "Flat matte canvas" },
  subtle: { label: "Subtle", note: "Soft top ambient halo" },
  vibrant: { label: "Vibrant", note: "High-contrast accent aura" },
};

const CARD_STYLE_LABELS: Record<CardStyle, { label: string; note: string }> = {
  glass: { label: "Glass", note: "Translucent backdrop blur" },
  bordered: { label: "Bordered", note: "Crisp accent-tinted edges" },
  minimal: { label: "Minimal", note: "Ultra-clean hairline surface" },
  "neo-brutalist": {
    label: "Neo-Brutalist",
    note: "Bold 2px frame & hard offset shadow",
  },
  "kinetic-slash": {
    label: "Kinetic Slash",
    note: "-6deg slanted editorial frame & accent wipe",
  },
};

const BACKGROUND_LABELS: Record<
  BackgroundStyle,
  { label: string; note: string }
> = {
  minimal: { label: "Minimal Halo", note: "Clean surface glow" },
  aurora: { label: "Aurora Flow", note: "Dual-tone radial bloom" },
  grid: { label: "Blueprint Grid", note: "24px coordinate matrix" },
  dots: { label: "Micro Dots", note: "Precision dot lattice" },
  contour: { label: "Topographic", note: "Organic radial contours" },
  wallpaper: { label: "Wallpaper + Scrim", note: "HTTPS image with blur" },
};

export const QUICK_WALLPAPER_PRESETS = [
  {
    id: "arch",
    label: "Architectural",
    url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80",
  },
  {
    id: "nebula",
    label: "Cosmic Mist",
    url: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=1200&auto=format&fit=crop&q=80",
  },
  {
    id: "peaks",
    label: "Alpine Peaks",
    url: "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1200&auto=format&fit=crop&q=80",
  },
  {
    id: "cyber",
    label: "Dark Geometry",
    url: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200&auto=format&fit=crop&q=80",
  },
];

const LAYOUT_LABELS: Record<
  DirectoryLayout,
  { label: string; note: string; icon: React.ReactNode }
> = {
  grouped: {
    label: "Editorial Sections",
    note: "Grouped by visible category hierarchy",
    icon: <Layers className="h-4 w-4" />,
  },
  bento: {
    label: "Bento Mosaic",
    note: "Featured cards span 2 columns (capped)",
    icon: <LayoutGrid className="h-4 w-4" />,
  },
  grid: {
    label: "Uniform Grid",
    note: "Balanced 2-column cards",
    icon: <Grid2x2 className="h-4 w-4" />,
  },
  list: {
    label: "Compact List",
    note: "Single-column horizontal rows",
    icon: <List className="h-4 w-4" />,
  },
  kinetic: {
    label: "Kinetic Stream",
    note: "Editorial staggered stack with scroll activation",
    icon: <Sparkles className="h-4 w-4" />,
  },
};

const PARTICLE_LABELS: Record<AmbientParticleMode, string> = {
  none: "None",
  embers: "Embers",
  starfield: "Starfield",
  snow: "Snow",
  matrix: "Matrix",
};

const TITLE_FX_LABELS: Record<TitleEffect, string> = {
  static: "Static",
  typewriter: "Typewriter",
  glow: "Accent Glow",
  shimmer: "Shimmer",
};

const HERO_STYLE_LABELS: Record<HeroStyle, string> = {
  compact: "Compact Header",
  "full-bleed": "Full-Bleed Fade",
};

const SOCIAL_CHIPS_LABELS: Record<SocialChipsStyle, string> = {
  default: "Standard Pills",
  "kinetic-static": "Slant -6° Static",
  "kinetic-wave": "Slant -6° Wave",
};

export interface ThemeStudioSectionProps {
  themePreset: ThemePresetId | "custom";
  customAccentHex: string;
  surfaceTone: SurfaceTone;
  glowIntensity: GlowIntensity;
  cardStyle: CardStyle;
  directoryLayout: DirectoryLayout;
  showProjectThumbnails: boolean;
  backgroundStyle: BackgroundStyle;
  backgroundImageUrl: string;
  backgroundScrimOpacity: number;
  backgroundBlur: number;
  fontPair: FontPairId;
  ambientParticles: AmbientParticleMode;
  titleEffect: TitleEffect;
  heroStyle: HeroStyle;
  heroBannerUrl: string;
  socialChipsStyle: SocialChipsStyle;
  scrollAutoActivate: boolean;
  stickyMobileBar: boolean;
  customHexError?: string;
  backgroundImageError?: string;
  heroBannerError?: string;
  onSelectPreset: (preset: ThemePresetId) => void;
  onCustomHexChange: (hex: string) => void;
  onResetAccent: () => void;
  onSurfaceToneChange: (tone: SurfaceTone) => void;
  onGlowIntensityChange: (glow: GlowIntensity) => void;
  onCardStyleChange: (style: CardStyle) => void;
  onDirectoryLayoutChange: (layout: DirectoryLayout) => void;
  onShowProjectThumbnailsChange: (show: boolean) => void;
  onBackgroundStyleChange: (style: BackgroundStyle) => void;
  onBackgroundImageUrlChange: (url: string) => void;
  onBackgroundScrimOpacityChange: (opacity: number) => void;
  onBackgroundBlurChange: (blur: number) => void;
  onFontPairChange: (pair: FontPairId) => void;
  onAmbientParticlesChange: (mode: AmbientParticleMode) => void;
  onTitleEffectChange: (effect: TitleEffect) => void;
  onHeroStyleChange: (style: HeroStyle) => void;
  onHeroBannerUrlChange: (url: string) => void;
  onSocialChipsStyleChange: (style: SocialChipsStyle) => void;
  onScrollAutoActivateChange: (enabled: boolean) => void;
  onStickyMobileBarChange: (enabled: boolean) => void;
  onApplyKineticPreset: (preset: KineticPresetDefinition) => void;
}

export function ThemeStudioSection({
  themePreset,
  customAccentHex,
  surfaceTone,
  glowIntensity,
  cardStyle,
  directoryLayout,
  showProjectThumbnails,
  backgroundStyle,
  backgroundImageUrl,
  backgroundScrimOpacity,
  backgroundBlur,
  fontPair,
  ambientParticles,
  titleEffect,
  heroStyle,
  heroBannerUrl,
  socialChipsStyle,
  scrollAutoActivate,
  stickyMobileBar,
  customHexError,
  backgroundImageError,
  heroBannerError,
  onSelectPreset,
  onCustomHexChange,
  onResetAccent,
  onSurfaceToneChange,
  onGlowIntensityChange,
  onCardStyleChange,
  onDirectoryLayoutChange,
  onShowProjectThumbnailsChange,
  onBackgroundStyleChange,
  onBackgroundImageUrlChange,
  onBackgroundScrimOpacityChange,
  onBackgroundBlurChange,
  onFontPairChange,
  onAmbientParticlesChange,
  onTitleEffectChange,
  onHeroStyleChange,
  onHeroBannerUrlChange,
  onSocialChipsStyleChange,
  onScrollAutoActivateChange,
  onStickyMobileBarChange,
  onApplyKineticPreset,
}: ThemeStudioSectionProps) {
  const [presetModeFilter, setPresetModeFilter] = useState<
    "all" | "dark" | "light"
  >("all");

  const effectivePickerHex =
    themePreset !== "custom"
      ? THEME_PRESETS[themePreset].accentHex
      : HEX_COLOR_REGEX.test(customAccentHex.trim())
        ? customAccentHex.trim().toLowerCase()
        : THEME_PRESETS["arctic-mono"].accentHex;

  const surfacePalette = SURFACE_PALETTES[surfaceTone];
  const contrastRatio = getContrastRatio(
    effectivePickerHex,
    surfacePalette.canvasHex,
  );
  const wcag = getWcagRating(contrastRatio);

  const visiblePresets = THEME_PRESET_LIST.filter(
    (preset) => presetModeFilter === "all" || preset.mode === presetModeFilter,
  );

  const handleAutoFixAccent = () => {
    const suggested = suggestAccessibleAccentHex(
      effectivePickerHex,
      surfacePalette.canvasHex,
    );
    onCustomHexChange(suggested);
  };

  return (
    <section
      id="theme-studio"
      className="obsidian-surface space-y-6 rounded-2xl border border-zinc-800/90 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="il-accent-pill flex h-9 w-9 items-center justify-center rounded-xl border">
            <Palette className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-white">
              Theme Studio 3.0
            </h2>
            <p className="text-xs text-zinc-400">
              Dark Obsidian &amp; Light Editorial themes, procedural substrates,
              WCAG contrast guard, and fonts.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onResetAccent}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-800 bg-[var(--il-canvas)] px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset accent
        </button>
      </div>

      {/* Presets */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="block text-xs font-medium text-zinc-300">
            Curated Themes ({visiblePresets.length})
          </label>
          <div className="inline-flex rounded-lg border border-zinc-800 bg-[var(--il-canvas)] p-0.5 text-[11px]">
            {(
              [
                { id: "all", label: "All (13)" },
                { id: "dark", label: "Dark (9)" },
                { id: "light", label: "Light (4)" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPresetModeFilter(tab.id)}
                className={cn(
                  "cursor-pointer rounded-md px-2.5 py-1 font-medium transition",
                  presetModeFilter === tab.id
                    ? "bg-[var(--il-elevated)] text-white"
                    : "text-zinc-400 hover:text-zinc-200",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {visiblePresets.map((preset) => {
            const active = themePreset === preset.id;
            return (
              <button
                key={preset.id}
                aria-pressed={active}
                type="button"
                onClick={() => onSelectPreset(preset.id)}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-left transition",
                  active
                    ? "border-[rgba(var(--il-accent-rgb),0.55)] bg-[var(--il-elevated)]/70"
                    : "border-zinc-800/90 bg-[var(--il-canvas)]/70 hover:border-zinc-700",
                )}
              >
                <span
                  className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/15"
                  style={{ backgroundColor: preset.accentHex }}
                >
                  {active ? (
                    <Check
                      className="h-3.5 w-3.5"
                      style={{ color: preset.accentTextHex }}
                    />
                  ) : null}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">
                      {preset.label}
                    </span>
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 font-mono text-[9px] uppercase",
                        preset.mode === "light"
                          ? "bg-amber-400/15 text-amber-300"
                          : "bg-zinc-800 text-zinc-400",
                      )}
                    >
                      {preset.mode}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-zinc-400">
                    {preset.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Accent HEX + WCAG Auto-Fix */}
      <div className="space-y-2.5 rounded-xl border border-zinc-800/80 bg-[var(--il-canvas)]/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <label
              htmlFor="custom-accent-hex"
              className="text-xs font-medium text-zinc-200"
            >
              Custom Accent HEX
            </label>
            <p className="text-[11px] text-zinc-500">
              Live WCAG 2.1 contrast check against{" "}
              {SURFACE_LABELS[surfaceTone].label}.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold",
                wcag.label === "AAA"
                  ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                  : wcag.label === "AA"
                    ? "border-sky-500/30 bg-sky-500/15 text-sky-300"
                    : "border-amber-500/30 bg-amber-500/15 text-amber-300",
              )}
            >
              <ShieldCheck className="h-3 w-3" />
              <span>
                WCAG {wcag.label} ({wcag.ratioText})
              </span>
            </span>
            {!wcag.pass ? (
              <button
                type="button"
                onClick={handleAutoFixAccent}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-zinc-950 transition hover:bg-zinc-200"
              >
                <Wand2 className="h-2.5 w-2.5" />
                <span>Auto-fix</span>
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2.5">
          <input
            type="color"
            aria-label="Custom accent color picker"
            value={effectivePickerHex}
            onChange={(e) => onCustomHexChange(e.target.value)}
            className="h-10 w-12 shrink-0 cursor-pointer rounded-xl border border-zinc-700 bg-transparent p-1"
          />
          <div className="min-w-[150px] flex-1">
            <Input
              id="custom-accent-hex"
              value={
                themePreset === "custom" ? customAccentHex : effectivePickerHex
              }
              onChange={(e) => onCustomHexChange(e.target.value)}
              placeholder="#f4f4f5"
              maxLength={7}
              className="font-mono text-xs"
            />
          </div>
          <button
            type="button"
            onClick={onResetAccent}
            className="cursor-pointer rounded-xl border border-zinc-800 bg-[var(--il-card)] px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
          >
            Reset
          </button>
        </div>
        {customHexError ? (
          <p className="text-xs text-red-400">{customHexError}</p>
        ) : null}
      </div>

      {/* Background Substrate Studio */}
      <div className="space-y-3 rounded-xl border border-zinc-800/80 bg-[var(--il-canvas)]/60 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-[var(--il-accent)]" />
            <span className="text-xs font-medium text-zinc-200">
              Background Substrate
            </span>
          </div>
          <span className="font-mono text-[10px] uppercase text-zinc-500">
            {BACKGROUND_LABELS[backgroundStyle].label}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {BACKGROUND_STYLES.map((styleId) => {
            const active = backgroundStyle === styleId;
            const meta = BACKGROUND_LABELS[styleId];
            return (
              <button
                key={styleId}
                type="button"
                aria-pressed={active}
                onClick={() => onBackgroundStyleChange(styleId)}
                className={cn(
                  "flex cursor-pointer flex-col rounded-xl border p-2.5 text-left transition",
                  active
                    ? "border-[rgba(var(--il-accent-rgb),0.55)] bg-[var(--il-elevated)]/70"
                    : "border-zinc-800 bg-[var(--il-card)]/60 hover:border-zinc-700",
                )}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="text-xs font-medium text-white">
                    {meta.label}
                  </span>
                  {active ? (
                    <Check className="h-3 w-3 shrink-0 text-[var(--il-accent)]" />
                  ) : null}
                </div>
                <span className="mt-0.5 text-[10px] text-zinc-500">
                  {meta.note}
                </span>
              </button>
            );
          })}
        </div>

        {backgroundStyle === "wallpaper" ? (
          <div className="space-y-3 border-t border-zinc-800/80 pt-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {QUICK_WALLPAPER_PRESETS.map((wp) => (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => onBackgroundImageUrlChange(wp.url)}
                  className={cn(
                    "relative h-12 cursor-pointer overflow-hidden rounded-lg border transition",
                    backgroundImageUrl === wp.url
                      ? "border-[var(--il-accent)] ring-1 ring-[var(--il-accent)]"
                      : "border-zinc-800 hover:border-zinc-600",
                  )}
                >
                  <img
                    src={wp.url}
                    alt={wp.label}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute inset-x-0 bottom-0 truncate bg-black/75 px-1.5 py-0.5 text-[9px] font-mono text-white">
                    {wp.label}
                  </span>
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="background-image-url"
                className="block text-[11px] font-medium text-zinc-300"
              >
                HTTPS Wallpaper URL
              </label>
              <Input
                id="background-image-url"
                type="url"
                value={backgroundImageUrl}
                onChange={(e) => onBackgroundImageUrlChange(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="font-mono text-xs"
              />
              {backgroundImageError ? (
                <p className="text-xs text-red-400">{backgroundImageError}</p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <label
                    htmlFor="background-scrim-slider"
                    className="text-zinc-300"
                  >
                    Scrim Opacity
                  </label>
                  <span className="font-mono text-zinc-400">
                    {backgroundScrimOpacity}%
                  </span>
                </div>
                <input
                  id="background-scrim-slider"
                  type="range"
                  min={0}
                  max={95}
                  value={backgroundScrimOpacity}
                  onChange={(e) =>
                    onBackgroundScrimOpacityChange(Number(e.target.value))
                  }
                  className="w-full cursor-pointer accent-[var(--il-accent)]"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <label
                    htmlFor="background-blur-slider"
                    className="text-zinc-300"
                  >
                    Wallpaper Blur
                  </label>
                  <span className="font-mono text-zinc-400">
                    {backgroundBlur}px
                  </span>
                </div>
                <input
                  id="background-blur-slider"
                  type="range"
                  min={0}
                  max={24}
                  value={backgroundBlur}
                  onChange={(e) =>
                    onBackgroundBlurChange(Number(e.target.value))
                  }
                  className="w-full cursor-pointer accent-[var(--il-accent)]"
                />
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Typography Pair Selector */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          <Type className="h-3.5 w-3.5 text-[var(--il-accent)]" />
          <span className="block text-xs font-medium text-zinc-300">
            Typography Pair (On-Demand)
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {FONT_PAIR_LIST.map((pair) => {
            const active = fontPair === pair.id;
            return (
              <button
                key={pair.id}
                type="button"
                aria-pressed={active}
                onClick={() => onFontPairChange(pair.id)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition",
                  active
                    ? "border-[rgba(var(--il-accent-rgb),0.55)] bg-[var(--il-elevated)]/70"
                    : "border-zinc-800 bg-[var(--il-canvas)]/70 hover:border-zinc-700",
                )}
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-white">
                    {pair.label}
                  </p>
                  <p className="truncate text-[10px] text-zinc-500">
                    {pair.description}
                  </p>
                </div>
                {active ? (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[var(--il-accent)]" />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Surface Tone & Glow Intensity */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <span className="block text-xs font-medium text-zinc-300">
            Surface Tone (Dark &amp; Light)
          </span>
          <div className="space-y-2">
            {SURFACE_TONES.map((tone) => {
              const active = surfaceTone === tone;
              const palette = SURFACE_PALETTES[tone];
              const meta = SURFACE_LABELS[tone];
              return (
                <button
                  key={tone}
                  type="button"
                  onClick={() => onSurfaceToneChange(tone)}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-left transition",
                    active
                      ? "border-[rgba(var(--il-accent-rgb),0.55)] bg-[var(--il-elevated)]/70"
                      : "border-zinc-800 bg-[var(--il-canvas)]/70 hover:border-zinc-700",
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-5 w-5 rounded-md border border-zinc-700"
                      style={{ backgroundColor: palette.canvasHex }}
                    />
                    <div>
                      <p className="text-xs font-medium text-white">
                        {meta.label}
                      </p>
                      <p className="text-[10px] text-zinc-500">{meta.note}</p>
                    </div>
                  </div>
                  {active ? (
                    <Check className="h-3.5 w-3.5 text-[var(--il-accent)]" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <span className="block text-xs font-medium text-zinc-300">
              Glow Intensity
            </span>
            <div className="space-y-2">
              {GLOW_INTENSITIES.map((glow) => {
                const active = glowIntensity === glow;
                const meta = GLOW_LABELS[glow];
                return (
                  <button
                    key={glow}
                    type="button"
                    onClick={() => onGlowIntensityChange(glow)}
                    className={cn(
                      "flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-left transition",
                      active
                        ? "border-[rgba(var(--il-accent-rgb),0.55)] bg-[var(--il-elevated)]/70"
                        : "border-zinc-800 bg-[var(--il-canvas)]/70 hover:border-zinc-700",
                    )}
                  >
                    <div>
                      <p className="text-xs font-medium text-white">
                        {meta.label}
                      </p>
                      <p className="text-[10px] text-zinc-500">{meta.note}</p>
                    </div>
                    {active ? (
                      <Check className="h-3.5 w-3.5 text-[var(--il-accent)]" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-zinc-300">
              Card Style
            </span>
            <div className="space-y-2">
              {CARD_STYLES.map((style) => {
                const active = cardStyle === style;
                const meta = CARD_STYLE_LABELS[style];
                return (
                  <button
                    key={style}
                    type="button"
                    onClick={() => onCardStyleChange(style)}
                    className={cn(
                      "flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-left transition",
                      active
                        ? "border-[rgba(var(--il-accent-rgb),0.55)] bg-[var(--il-elevated)]/70"
                        : "border-zinc-800 bg-[var(--il-canvas)]/70 hover:border-zinc-700",
                    )}
                  >
                    <div>
                      <p className="text-xs font-medium text-white">
                        {meta.label}
                      </p>
                      <p className="text-[10px] text-zinc-500">{meta.note}</p>
                    </div>
                    {active ? (
                      <Check className="h-3.5 w-3.5 text-[var(--il-accent)]" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Directory Layout */}
      <div className="space-y-2">
        <span className="block text-xs font-medium text-zinc-300">
          Public Directory Layout
        </span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {DIRECTORY_LAYOUTS.map((layout) => {
            const active = directoryLayout === layout;
            const meta = LAYOUT_LABELS[layout];
            return (
              <button
                key={layout}
                type="button"
                onClick={() => onDirectoryLayoutChange(layout)}
                className={cn(
                  "flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2.5 text-left transition",
                  active
                    ? "border-[rgba(var(--il-accent-rgb),0.55)] bg-[var(--il-elevated)]/70"
                    : "border-zinc-800 bg-[var(--il-canvas)]/70 hover:border-zinc-700",
                )}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-[var(--il-accent)]">{meta.icon}</span>
                  <div>
                    <p className="text-xs font-medium text-white">
                      {meta.label}
                    </p>
                    <p className="text-[10px] text-zinc-500">{meta.note}</p>
                  </div>
                </div>
                {active ? (
                  <Check className="h-3.5 w-3.5 text-[var(--il-accent)]" />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Kinetic Slash & Modular FX Lab */}
      <div className="space-y-4 rounded-xl border border-zinc-800/80 bg-[var(--il-canvas)]/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--il-accent)]" />
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                Kinetic Slash &amp; FX Lab
              </h3>
              <p className="text-[11px] text-zinc-400">
                Modular primitives combinable with any accent HEX, light/dark
                surface, or background substrate.
              </p>
            </div>
          </div>
        </div>

        {/* 1-Click Starter Recipes (Populate controls without locking customization) */}
        <div className="space-y-2">
          <span className="block text-[11px] font-medium text-zinc-300">
            1-Click Starter Recipes (Customizable)
          </span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {KINETIC_ONE_CLICK_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyKineticPreset(preset)}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-zinc-800 bg-[var(--il-card)]/80 px-3 py-2 text-left transition hover:border-[rgba(var(--il-accent-rgb),0.55)]"
              >
                <span
                  className="h-4 w-4 shrink-0 rounded-full border border-white/20"
                  style={{ backgroundColor: preset.previewHex }}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-white">
                    {preset.label}
                  </p>
                  <p className="truncate text-[10px] text-zinc-400">
                    Fill modules
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Particles & Title FX */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-zinc-300">
              Ambient Particles Canvas
            </span>
            <div className="flex flex-wrap gap-1.5">
              {AMBIENT_PARTICLE_MODES.map((mode) => {
                const active = ambientParticles === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onAmbientParticlesChange(mode)}
                    className={cn(
                      "cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition",
                      active
                        ? "il-accent-pill border font-semibold"
                        : "border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700",
                    )}
                  >
                    {PARTICLE_LABELS[mode]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-zinc-300">
              Title Effect Engine
            </span>
            <div className="flex flex-wrap gap-1.5">
              {TITLE_EFFECTS.map((fx) => {
                const active = titleEffect === fx;
                return (
                  <button
                    key={fx}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onTitleEffectChange(fx)}
                    className={cn(
                      "cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition",
                      active
                        ? "il-accent-pill border font-semibold"
                        : "border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700",
                    )}
                  >
                    {TITLE_FX_LABELS[fx]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Hero Mode & Social Chips Style */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-zinc-300">
              Hero Header Style
            </span>
            <div className="flex flex-wrap gap-1.5">
              {HERO_STYLES.map((hs) => {
                const active = heroStyle === hs;
                return (
                  <button
                    key={hs}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onHeroStyleChange(hs)}
                    className={cn(
                      "cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition",
                      active
                        ? "il-accent-pill border font-semibold"
                        : "border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700",
                    )}
                  >
                    {HERO_STYLE_LABELS[hs]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-zinc-300">
              Social Chips Choreography
            </span>
            <div className="flex flex-wrap gap-1.5">
              {SOCIAL_CHIPS_STYLES.map((sc) => {
                const active = socialChipsStyle === sc;
                return (
                  <button
                    key={sc}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSocialChipsStyleChange(sc)}
                    className={cn(
                      "cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition",
                      active
                        ? "il-accent-pill border font-semibold"
                        : "border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700",
                    )}
                  >
                    {SOCIAL_CHIPS_LABELS[sc]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Optional Hero Banner URL for Full-Bleed Mode */}
        {heroStyle === "full-bleed" ? (
          <div className="space-y-2 rounded-lg border border-zinc-800 bg-zinc-950/50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="hero-banner-url"
                className="text-[11px] font-medium text-zinc-300"
              >
                Full-Bleed Hero Banner URL (Optional HTTPS)
              </label>
              <div className="flex flex-wrap gap-1">
                {QUICK_WALLPAPER_PRESETS.slice(0, 3).map((wp) => (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => onHeroBannerUrlChange(wp.url)}
                    className="cursor-pointer rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[10px] text-zinc-300 hover:border-zinc-600 hover:text-white"
                  >
                    {wp.label}
                  </button>
                ))}
              </div>
            </div>
            <Input
              id="hero-banner-url"
              type="url"
              value={heroBannerUrl}
              onChange={(e) => onHeroBannerUrlChange(e.target.value)}
              placeholder="Leave empty for radial theme mesh or paste https://..."
              className="font-mono text-xs"
            />
            {heroBannerError ? (
              <p className="text-xs text-red-400">{heroBannerError}</p>
            ) : null}
          </div>
        ) : null}

        {/* Interactive Motion Switches */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <label className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800/80 bg-[var(--il-card)]/60 px-3 py-2 text-xs">
            <div>
              <span className="block font-medium text-white">
                Scroll Center Activation
              </span>
              <span className="text-[10px] text-zinc-400">
                Activate card slash wipe when scrolling past viewport center
              </span>
            </div>
            <Switch
              checked={scrollAutoActivate}
              onCheckedChange={onScrollAutoActivateChange}
              ariaLabel="Enable scroll center card activation"
            />
          </label>

          <label className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800/80 bg-[var(--il-card)]/60 px-3 py-2 text-xs">
            <div>
              <span className="block font-medium text-white">
                Sticky Mobile Navbar
              </span>
              <span className="text-[10px] text-zinc-400">
                Show frosted mobile mini-bar after scrolling hero
              </span>
            </div>
            <Switch
              checked={stickyMobileBar}
              onCheckedChange={onStickyMobileBarChange}
              ariaLabel="Enable sticky mobile frosted navbar"
            />
          </label>
        </div>
      </div>

      <label className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800/80 bg-[var(--il-canvas)]/70 px-3.5 py-3 text-xs text-zinc-200">
        <div className="flex items-center gap-2.5">
          <ImageIcon className="h-4 w-4 shrink-0 text-[var(--il-accent)]" />
          <div>
            <span className="block font-medium text-white">
              Show Project Cover Thumbnails
            </span>
            <span className="text-[11px] text-zinc-400">
              Display optional 16:9 cover previews on public project HUB cards
              (social, CV, and list rows remain compact).
            </span>
          </div>
        </div>
        <Switch
          checked={showProjectThumbnails}
          onCheckedChange={onShowProjectThumbnailsChange}
          ariaLabel="Show project cover thumbnails on public directory"
        />
      </label>
    </section>
  );
}
