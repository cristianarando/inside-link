import { z } from "zod";

export const THEME_PRESET_IDS = [
  "obsidian-emerald",
  "midnight-cyan",
  "cosmic-violet",
  "solar-amber",
  "crimson-oxide",
  "arctic-mono",
  "laboratory-teal",
  "sky-architect",
  "cosmic-indigo",
  "alpine-snow",
  "bento-linen",
  "tokyo-sakura",
  "neo-brutalist",
] as const;

export type ThemePresetId = (typeof THEME_PRESET_IDS)[number];

export const SURFACE_TONES = [
  "obsidian",
  "graphite",
  "midnight",
  "alpine",
  "linen",
  "sakura",
  "brutalist",
] as const;
export type SurfaceTone = (typeof SURFACE_TONES)[number];

export interface ThemePresetDefinition {
  id: ThemePresetId;
  label: string;
  description: string;
  accentHex: string;
  accentTextHex: string;
  mode: "dark" | "light";
  defaultSurfaceTone?: SurfaceTone;
}

export const THEME_PRESETS: Record<ThemePresetId, ThemePresetDefinition> = {
  "obsidian-emerald": {
    id: "obsidian-emerald",
    label: "Obsidian Emerald",
    description: "Signature precision emerald over deep obsidian.",
    accentHex: "#10b981",
    accentTextHex: "#052e16",
    mode: "dark",
  },
  "midnight-cyan": {
    id: "midnight-cyan",
    label: "Midnight Cyan",
    description: "Electric cyan glow engineered for technical portfolios.",
    accentHex: "#06b6d4",
    accentTextHex: "#083344",
    mode: "dark",
  },
  "cosmic-violet": {
    id: "cosmic-violet",
    label: "Cosmic Violet",
    description: "Rich ultraviolet accent with high-contrast white type.",
    accentHex: "#8b5cf6",
    accentTextHex: "#fafafa",
    mode: "dark",
  },
  "solar-amber": {
    id: "solar-amber",
    label: "Solar Amber",
    description: "Warm golden amber highlight with crisp dark contrast.",
    accentHex: "#f59e0b",
    accentTextHex: "#09090b",
    mode: "dark",
  },
  "crimson-oxide": {
    id: "crimson-oxide",
    label: "Crimson Oxide",
    description: "Bold crimson rose accent over matte charcoal.",
    accentHex: "#f43f5e",
    accentTextHex: "#fafafa",
    mode: "dark",
  },
  "arctic-mono": {
    id: "arctic-mono",
    label: "Arctic Mono",
    description: "Minimalist monochrome zinc-white precision.",
    accentHex: "#f4f4f5",
    accentTextHex: "#09090b",
    mode: "dark",
  },
  "laboratory-teal": {
    id: "laboratory-teal",
    label: "Laboratory Teal",
    description:
      "Calibrated scientific teal calibrated for dark laboratory telemetry.",
    accentHex: "#14b8a6",
    accentTextHex: "#042f2e",
    mode: "dark",
  },
  "sky-architect": {
    id: "sky-architect",
    label: "Sky Architect",
    description: "Structured sky-blue precision for scheduling and workflows.",
    accentHex: "#0ea5e9",
    accentTextHex: "#082f49",
    mode: "dark",
  },
  "cosmic-indigo": {
    id: "cosmic-indigo",
    label: "Cosmic Indigo",
    description: "Deep editorial indigo glow crafted for digital identity.",
    accentHex: "#6366f1",
    accentTextHex: "#fafafa",
    mode: "dark",
  },
  "alpine-snow": {
    id: "alpine-snow",
    label: "Alpine Snow",
    description: "Crisp glacier white canvas paired with deep slate contrast.",
    accentHex: "#0f172a",
    accentTextHex: "#f8fafc",
    mode: "light",
    defaultSurfaceTone: "alpine",
  },
  "bento-linen": {
    id: "bento-linen",
    label: "Bento Linen",
    description: "Warm archival linen paper with editorial espresso ink.",
    accentHex: "#1c1917",
    accentTextHex: "#faf8f5",
    mode: "light",
    defaultSurfaceTone: "linen",
  },
  "tokyo-sakura": {
    id: "tokyo-sakura",
    label: "Tokyo Sakura",
    description: "Soft blossom wash with deep crimson-berry typography.",
    accentHex: "#be185d",
    accentTextHex: "#fff1f2",
    mode: "light",
    defaultSurfaceTone: "sakura",
  },
  "neo-brutalist": {
    id: "neo-brutalist",
    label: "Neo-Brutalist",
    description: "Editorial sulfur-yellow canvas with stark ink borders.",
    accentHex: "#09090b",
    accentTextHex: "#fef08a",
    mode: "light",
    defaultSurfaceTone: "brutalist",
  },
};

export const THEME_PRESET_LIST: ThemePresetDefinition[] = THEME_PRESET_IDS.map(
  (id) => THEME_PRESETS[id],
);

export interface SurfacePaletteDefinition {
  canvasHex: string;
  cardHex: string;
  elevatedHex: string;
  isLight: boolean;
  foregroundHex: string;
  mutedForegroundHex: string;
  borderHex: string;
}

export const SURFACE_PALETTES: Record<SurfaceTone, SurfacePaletteDefinition> = {
  obsidian: {
    canvasHex: "#09090b",
    cardHex: "#18181b",
    elevatedHex: "#27272a",
    isLight: false,
    foregroundHex: "#fafafa",
    mutedForegroundHex: "#a1a1aa",
    borderHex: "rgba(255, 255, 255, 0.09)",
  },
  graphite: {
    canvasHex: "#0d0d12",
    cardHex: "#16161f",
    elevatedHex: "#232331",
    isLight: false,
    foregroundHex: "#fafafa",
    mutedForegroundHex: "#a1a1aa",
    borderHex: "rgba(255, 255, 255, 0.09)",
  },
  midnight: {
    canvasHex: "#070a12",
    cardHex: "#0f1626",
    elevatedHex: "#1b253b",
    isLight: false,
    foregroundHex: "#fafafa",
    mutedForegroundHex: "#94a3b8",
    borderHex: "rgba(148, 163, 184, 0.16)",
  },
  alpine: {
    canvasHex: "#f8fafc",
    cardHex: "#ffffff",
    elevatedHex: "#f1f5f9",
    isLight: true,
    foregroundHex: "#0f172a",
    mutedForegroundHex: "#475569",
    borderHex: "rgba(15, 23, 42, 0.12)",
  },
  linen: {
    canvasHex: "#faf8f5",
    cardHex: "#ffffff",
    elevatedHex: "#f3efe8",
    isLight: true,
    foregroundHex: "#1c1917",
    mutedForegroundHex: "#57534e",
    borderHex: "rgba(28, 25, 23, 0.12)",
  },
  sakura: {
    canvasHex: "#fff5f7",
    cardHex: "#ffffff",
    elevatedHex: "#fce7f3",
    isLight: true,
    foregroundHex: "#3b0724",
    mutedForegroundHex: "#831843",
    borderHex: "rgba(190, 24, 93, 0.16)",
  },
  brutalist: {
    canvasHex: "#fef08a",
    cardHex: "#ffffff",
    elevatedHex: "#fef9c3",
    isLight: true,
    foregroundHex: "#09090b",
    mutedForegroundHex: "#27272a",
    borderHex: "#09090b",
  },
};

export const GLOW_INTENSITIES = ["none", "subtle", "vibrant"] as const;
export type GlowIntensity = (typeof GLOW_INTENSITIES)[number];

export const GLOW_ALPHA_MAP: Record<GlowIntensity, number> = {
  none: 0,
  subtle: 0.14,
  vibrant: 0.26,
};

export const CARD_STYLES = [
  "glass",
  "bordered",
  "minimal",
  "neo-brutalist",
  "kinetic-slash",
] as const;
export type CardStyle = (typeof CARD_STYLES)[number];

export const DIRECTORY_LAYOUTS = [
  "grouped",
  "bento",
  "grid",
  "list",
  "kinetic",
] as const;
export type DirectoryLayout = (typeof DIRECTORY_LAYOUTS)[number];

export const AMBIENT_PARTICLE_MODES = [
  "none",
  "embers",
  "starfield",
  "snow",
  "matrix",
] as const;
export type AmbientParticleMode = (typeof AMBIENT_PARTICLE_MODES)[number];

export const TITLE_EFFECTS = [
  "static",
  "typewriter",
  "glow",
  "shimmer",
] as const;
export type TitleEffect = (typeof TITLE_EFFECTS)[number];

export const HERO_STYLES = ["compact", "full-bleed"] as const;
export type HeroStyle = (typeof HERO_STYLES)[number];

export const SOCIAL_CHIPS_STYLES = [
  "default",
  "kinetic-static",
  "kinetic-wave",
] as const;
export type SocialChipsStyle = (typeof SOCIAL_CHIPS_STYLES)[number];

export const BACKGROUND_STYLES = [
  "minimal",
  "aurora",
  "grid",
  "dots",
  "contour",
  "wallpaper",
] as const;
export type BackgroundStyle = (typeof BACKGROUND_STYLES)[number];

export const FONT_PAIR_IDS = [
  "geist-jetbrains",
  "cinzel-inter",
  "space-inter",
  "playfair-dm",
  "outfit-inter",
] as const;
export type FontPairId = (typeof FONT_PAIR_IDS)[number];

export interface FontPairDefinition {
  id: FontPairId;
  label: string;
  description: string;
  displayStack: string;
  bodyStack: string;
  monoStack: string;
}

export const FONT_PAIRS: Record<FontPairId, FontPairDefinition> = {
  "geist-jetbrains": {
    id: "geist-jetbrains",
    label: "Geist + JetBrains Mono",
    description: "Clean architectural sans with developer telemetry monospace.",
    displayStack: "var(--font-sans), system-ui, sans-serif",
    bodyStack: "var(--font-sans), system-ui, sans-serif",
    monoStack: "var(--font-mono), ui-monospace, monospace",
  },
  "cinzel-inter": {
    id: "cinzel-inter",
    label: "Cinzel + Inter",
    description: "Kinetic serif display headlines over neutral UI typography.",
    displayStack: "var(--font-cinzel), Georgia, serif",
    bodyStack: "var(--font-inter), var(--font-sans), sans-serif",
    monoStack: "var(--font-mono), ui-monospace, monospace",
  },
  "space-inter": {
    id: "space-inter",
    label: "Space Grotesk + Inter",
    description: "Precision geometric headlines built for product studios.",
    displayStack: "var(--font-space-grotesk), var(--font-sans), sans-serif",
    bodyStack: "var(--font-inter), var(--font-sans), sans-serif",
    monoStack: "var(--font-mono), ui-monospace, monospace",
  },
  "playfair-dm": {
    id: "playfair-dm",
    label: "Playfair Display + DM Sans",
    description:
      "Editorial magazine serif headlines paired with humanist sans.",
    displayStack: "var(--font-playfair), Georgia, serif",
    bodyStack: "var(--font-dm-sans), var(--font-sans), sans-serif",
    monoStack: "var(--font-mono), ui-monospace, monospace",
  },
  "outfit-inter": {
    id: "outfit-inter",
    label: "Outfit + Inter",
    description: "Contemporary rounded display voice for creator directories.",
    displayStack: "var(--font-outfit), var(--font-sans), sans-serif",
    bodyStack: "var(--font-inter), var(--font-sans), sans-serif",
    monoStack: "var(--font-mono), ui-monospace, monospace",
  },
};

export const FONT_PAIR_LIST: FontPairDefinition[] = FONT_PAIR_IDS.map(
  (id) => FONT_PAIRS[id],
);

export interface KineticPresetDefinition {
  id: string;
  label: string;
  description: string;
  previewHex: string;
  patch: {
    themePreset: ThemePresetId | "custom";
    customAccentHex: string | null;
    surfaceTone: SurfaceTone;
    glowIntensity: GlowIntensity;
    cardStyle: CardStyle;
    directoryLayout: DirectoryLayout;
    backgroundStyle: BackgroundStyle;
    fontPair: FontPairId;
    ambientParticles: AmbientParticleMode;
    titleEffect: TitleEffect;
    heroStyle: HeroStyle;
    socialChipsStyle: SocialChipsStyle;
    scrollAutoActivate: boolean;
    stickyMobileBar: boolean;
  };
}

export const KINETIC_ONE_CLICK_PRESETS: KineticPresetDefinition[] = [
  {
    id: "kinetic-ember",
    label: "Kinetic Ember",
    description:
      "Warm copper ember accents with typewriter serif headline & rising embers.",
    previewHex: "#e8763a",
    patch: {
      themePreset: "custom",
      customAccentHex: "#e8763a",
      surfaceTone: "obsidian",
      glowIntensity: "vibrant",
      cardStyle: "kinetic-slash",
      directoryLayout: "kinetic",
      backgroundStyle: "minimal",
      fontPair: "cinzel-inter",
      ambientParticles: "embers",
      titleEffect: "typewriter",
      heroStyle: "full-bleed",
      socialChipsStyle: "kinetic-wave",
      scrollAutoActivate: true,
      stickyMobileBar: true,
    },
  },
  {
    id: "kinetic-emerald",
    label: "Kinetic Emerald",
    description:
      "InsideLink emerald accents paired with blueprint grid & matrix drift.",
    previewHex: "#10b981",
    patch: {
      themePreset: "obsidian-emerald",
      customAccentHex: null,
      surfaceTone: "obsidian",
      glowIntensity: "vibrant",
      cardStyle: "kinetic-slash",
      directoryLayout: "bento",
      backgroundStyle: "grid",
      fontPair: "space-inter",
      ambientParticles: "matrix",
      titleEffect: "glow",
      heroStyle: "full-bleed",
      socialChipsStyle: "kinetic-wave",
      scrollAutoActivate: true,
      stickyMobileBar: true,
    },
  },
  {
    id: "kinetic-violet",
    label: "Kinetic Violet",
    description:
      "Ultraviolet shimmer headlines with deep midnight aurora & starfield.",
    previewHex: "#8b5cf6",
    patch: {
      themePreset: "cosmic-violet",
      customAccentHex: null,
      surfaceTone: "midnight",
      glowIntensity: "vibrant",
      cardStyle: "kinetic-slash",
      directoryLayout: "kinetic",
      backgroundStyle: "aurora",
      fontPair: "outfit-inter",
      ambientParticles: "starfield",
      titleEffect: "shimmer",
      heroStyle: "full-bleed",
      socialChipsStyle: "kinetic-static",
      scrollAutoActivate: true,
      stickyMobileBar: true,
    },
  },
];

export const STATUS_COLORS = [
  "emerald",
  "cyan",
  "amber",
  "rose",
  "violet",
  "zinc",
] as const;
export type StatusColor = (typeof STATUS_COLORS)[number];

export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export const HexColorSchema = z
  .string()
  .trim()
  .regex(HEX_COLOR_REGEX, "Must be a 6-digit HEX color (e.g. #10b981)")
  .transform((val) => val.toLowerCase());

export const ThemePresetSelectionSchema = z.enum([
  ...THEME_PRESET_IDS,
  "custom",
]);
export type ThemePresetSelection = z.infer<typeof ThemePresetSelectionSchema>;

export const SurfaceToneSchema = z.enum(SURFACE_TONES);
export const GlowIntensitySchema = z.enum(GLOW_INTENSITIES);
export const CardStyleSchema = z.enum(CARD_STYLES);
export const DirectoryLayoutSchema = z.enum(DIRECTORY_LAYOUTS);
export const BackgroundStyleSchema = z.enum(BACKGROUND_STYLES);
export const FontPairSchema = z.enum(FONT_PAIR_IDS);
export const StatusColorSchema = z.enum(STATUS_COLORS);
export const AmbientParticleModeSchema = z.enum(AMBIENT_PARTICLE_MODES);
export const TitleEffectSchema = z.enum(TITLE_EFFECTS);
export const HeroStyleSchema = z.enum(HERO_STYLES);
export const SocialChipsStyleSchema = z.enum(SOCIAL_CHIPS_STYLES);

export const LinkThemeOverrideSchema = z.object({
  preset: ThemePresetSelectionSchema.optional(),
  accentHex: HexColorSchema.optional().nullable(),
  surfaceTone: SurfaceToneSchema.optional(),
  glowIntensity: GlowIntensitySchema.optional(),
});

export interface LinkThemeOverride {
  preset?: ThemePresetId | "custom";
  accentHex?: string | null;
  surfaceTone?: SurfaceTone;
  glowIntensity?: GlowIntensity;
}

export interface ThemeSettingsInput {
  themePreset?: string | null;
  customAccentHex?: string | null;
  surfaceTone?: string | null;
  glowIntensity?: string | null;
  cardStyle?: string | null;
  backgroundStyle?: string | null;
  backgroundImageUrl?: string | null;
  backgroundScrimOpacity?: number | null;
  backgroundBlur?: number | null;
  fontPair?: string | null;
  ambientParticles?: string | null;
  titleEffect?: string | null;
  heroStyle?: string | null;
  heroBannerUrl?: string | null;
  socialChipsStyle?: string | null;
  scrollAutoActivate?: boolean | null;
  stickyMobileBar?: boolean | null;
}

export interface ResolvedThemeTokens {
  accentHex: string;
  accentRgb: string;
  ambientHex: string;
  ambientRgb: string;
  accentTextHex: string;
  accentHoverHex: string;
  accentMutedHex: string;
  canvasHex: string;
  cardHex: string;
  elevatedHex: string;
  foregroundHex: string;
  mutedForegroundHex: string;
  borderHex: string;
  isLight: boolean;
  glowAlpha: number;
  cardStyle: CardStyle;
  backgroundStyle: BackgroundStyle;
  backgroundImageUrl: string | null;
  backgroundScrimOpacity: number;
  backgroundBlur: number;
  fontPair: FontPairId;
  displayFontStack: string;
  bodyFontStack: string;
  monoFontStack: string;
  ambientParticles: AmbientParticleMode;
  titleEffect: TitleEffect;
  heroStyle: HeroStyle;
  heroBannerUrl: string | null;
  socialChipsStyle: SocialChipsStyle;
  scrollAutoActivate: boolean;
  stickyMobileBar: boolean;
}

export function isValidHexColor(value: unknown): value is string {
  return typeof value === "string" && HEX_COLOR_REGEX.test(value.trim());
}

export function isThemePresetId(value: unknown): value is ThemePresetId {
  return (
    typeof value === "string" &&
    (THEME_PRESET_IDS as readonly string[]).includes(value)
  );
}

export function isSurfaceTone(value: unknown): value is SurfaceTone {
  return (
    typeof value === "string" &&
    (SURFACE_TONES as readonly string[]).includes(value)
  );
}

export function isGlowIntensity(value: unknown): value is GlowIntensity {
  return (
    typeof value === "string" &&
    (GLOW_INTENSITIES as readonly string[]).includes(value)
  );
}

export function isCardStyle(value: unknown): value is CardStyle {
  return (
    typeof value === "string" &&
    (CARD_STYLES as readonly string[]).includes(value)
  );
}

export function isDirectoryLayout(value: unknown): value is DirectoryLayout {
  return (
    typeof value === "string" &&
    (DIRECTORY_LAYOUTS as readonly string[]).includes(value)
  );
}

export function isBackgroundStyle(value: unknown): value is BackgroundStyle {
  return (
    typeof value === "string" &&
    (BACKGROUND_STYLES as readonly string[]).includes(value)
  );
}

export function isFontPairId(value: unknown): value is FontPairId {
  return (
    typeof value === "string" &&
    (FONT_PAIR_IDS as readonly string[]).includes(value)
  );
}

export function isAmbientParticleMode(
  value: unknown,
): value is AmbientParticleMode {
  return (
    typeof value === "string" &&
    (AMBIENT_PARTICLE_MODES as readonly string[]).includes(value)
  );
}

export function isTitleEffect(value: unknown): value is TitleEffect {
  return (
    typeof value === "string" &&
    (TITLE_EFFECTS as readonly string[]).includes(value)
  );
}

export function isHeroStyle(value: unknown): value is HeroStyle {
  return (
    typeof value === "string" &&
    (HERO_STYLES as readonly string[]).includes(value)
  );
}

export function isSocialChipsStyle(value: unknown): value is SocialChipsStyle {
  return (
    typeof value === "string" &&
    (SOCIAL_CHIPS_STYLES as readonly string[]).includes(value)
  );
}

export function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace(/^#/, "");
  const expanded =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean;
  const r = Number.parseInt(expanded.slice(0, 2), 16);
  const g = Number.parseInt(expanded.slice(2, 4), 16);
  const b = Number.parseInt(expanded.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return [16, 185, 129];
  }
  return [r, g, b];
}

export function hexToRgbString(hex: string): string {
  const [r, g, b] = hexToRgbTuple(hex);
  return `${r}, ${g}, ${b}`;
}

function rgbTupleToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((c) => c.toString(16).padStart(2, "0"))
      .join("")
  );
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const [r1, g1, b1] = hexToRgbTuple(hexA);
  const [r2, g2, b2] = hexToRgbTuple(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  return rgbTupleToHex(
    r1 + (r2 - r1) * w,
    g1 + (g2 - g1) * w,
    b1 + (b2 - b1) * w,
  );
}

function mixWithWhite(hex: string, weightWhite: number): string {
  return mixHex(hex, "#ffffff", weightWhite);
}

function computeRelativeLuminance(r: number, g: number, b: number): number {
  const toLinear = (channel: number): number => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function isLightSurface(toneOrHex: string): boolean {
  if (!toneOrHex) return false;
  const trimmed = toneOrHex.trim().toLowerCase();
  if (isSurfaceTone(trimmed)) {
    return SURFACE_PALETTES[trimmed].isLight;
  }
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(trimmed)) {
    const [r, g, b] = hexToRgbTuple(trimmed);
    const perceived = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return perceived >= 0.52;
  }
  return false;
}

export function getContrastRatio(fgHex: string, bgHex: string): number {
  const [r1, g1, b1] = hexToRgbTuple(fgHex);
  const [r2, g2, b2] = hexToRgbTuple(bgHex);
  const l1 = computeRelativeLuminance(r1, g1, b1);
  const l2 = computeRelativeLuminance(r2, g2, b2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function getWcagRating(ratio: number): {
  label: "AAA" | "AA" | "Low Contrast";
  ratioText: string;
  pass: boolean;
} {
  const ratioText = `${ratio.toFixed(1)}:1`;
  if (ratio >= 7) {
    return { label: "AAA", ratioText, pass: true };
  }
  if (ratio >= 4.5) {
    return { label: "AA", ratioText, pass: true };
  }
  return { label: "Low Contrast", ratioText, pass: false };
}

export function suggestAccessibleAccentHex(
  accentHex: string,
  canvasHex: string,
): string {
  const normalized = isValidHexColor(accentHex)
    ? accentHex.trim().toLowerCase()
    : "#10b981";
  const [cr, cg, cb] = hexToRgbTuple(canvasHex);
  const canvasLum = computeRelativeLuminance(cr, cg, cb);
  const targetInk = canvasLum > 0.35 ? "#09090b" : "#fafafa";

  if (getContrastRatio(normalized, canvasHex) >= 4.5) {
    return normalized;
  }

  for (let step = 1; step <= 20; step++) {
    const candidate = mixHex(normalized, targetInk, step * 0.05);
    if (getContrastRatio(candidate, canvasHex) >= 4.5) {
      return candidate;
    }
  }
  return targetInk;
}

function computePrimaryButtonTextHex(accentHex: string): string {
  const normalized = accentHex.toLowerCase();
  for (const preset of THEME_PRESET_LIST) {
    if (preset.accentHex.toLowerCase() === normalized) {
      return preset.accentTextHex;
    }
  }
  const [r, g, b] = hexToRgbTuple(normalized);
  const luminance = computeRelativeLuminance(r, g, b);
  return luminance >= 0.3 ? "#09090b" : "#fafafa";
}

function computeAmbientHex(accentHex: string, isLight: boolean): string {
  const [r, g, b] = hexToRgbTuple(accentHex);
  // Deterministic shifted harmonic accent for Aurora and reactive artwork duality
  const shifted = rgbTupleToHex(
    Math.round(b * 0.65 + (isLight ? 45 : 70)),
    Math.round(r * 0.4 + g * 0.5 + 35),
    Math.round(g * 0.55 + r * 0.35 + 80),
  );
  return mixHex(accentHex, shifted, 0.55);
}

function resolveAccentHex(
  globalSettings?: ThemeSettingsInput | null,
  linkOverride?: LinkThemeOverride | null,
): string {
  if (linkOverride) {
    if (
      linkOverride.preset === "custom" &&
      isValidHexColor(linkOverride.accentHex)
    ) {
      return linkOverride.accentHex.trim().toLowerCase();
    }
    if (isThemePresetId(linkOverride.preset)) {
      return THEME_PRESETS[linkOverride.preset].accentHex;
    }
    if (isValidHexColor(linkOverride.accentHex)) {
      return linkOverride.accentHex.trim().toLowerCase();
    }
  }

  if (globalSettings) {
    if (
      globalSettings.themePreset === "custom" &&
      isValidHexColor(globalSettings.customAccentHex)
    ) {
      return globalSettings.customAccentHex.trim().toLowerCase();
    }
    if (isThemePresetId(globalSettings.themePreset)) {
      return THEME_PRESETS[globalSettings.themePreset].accentHex;
    }
    if (isValidHexColor(globalSettings.customAccentHex)) {
      return globalSettings.customAccentHex.trim().toLowerCase();
    }
  }

  return THEME_PRESETS["arctic-mono"].accentHex;
}

export function resolveThemeTokens(
  globalSettings?: ThemeSettingsInput | null,
  linkOverride?: LinkThemeOverride | null,
): ResolvedThemeTokens {
  const accentHex = resolveAccentHex(globalSettings, linkOverride);
  const [r, g, b] = hexToRgbTuple(accentHex);

  const presetDefaultTone =
    globalSettings && isThemePresetId(globalSettings.themePreset)
      ? THEME_PRESETS[globalSettings.themePreset].defaultSurfaceTone
      : undefined;

  const surfaceTone: SurfaceTone = isSurfaceTone(linkOverride?.surfaceTone)
    ? linkOverride.surfaceTone
    : isSurfaceTone(globalSettings?.surfaceTone)
      ? globalSettings.surfaceTone
      : (presetDefaultTone ?? "obsidian");

  const glowIntensity: GlowIntensity = isGlowIntensity(
    linkOverride?.glowIntensity,
  )
    ? linkOverride.glowIntensity
    : isGlowIntensity(globalSettings?.glowIntensity)
      ? globalSettings.glowIntensity
      : "subtle";

  const cardStyle: CardStyle = isCardStyle(globalSettings?.cardStyle)
    ? globalSettings.cardStyle
    : "glass";

  const backgroundStyle: BackgroundStyle = isBackgroundStyle(
    globalSettings?.backgroundStyle,
  )
    ? globalSettings.backgroundStyle
    : "minimal";

  const backgroundImageUrl =
    typeof globalSettings?.backgroundImageUrl === "string" &&
    globalSettings.backgroundImageUrl.trim().length > 0
      ? globalSettings.backgroundImageUrl.trim()
      : null;

  const rawScrim = globalSettings?.backgroundScrimOpacity;
  const backgroundScrimOpacity =
    typeof rawScrim === "number" && Number.isFinite(rawScrim)
      ? Math.min(95, Math.max(0, Math.round(rawScrim)))
      : 62;

  const rawBlur = globalSettings?.backgroundBlur;
  const backgroundBlur =
    typeof rawBlur === "number" && Number.isFinite(rawBlur)
      ? Math.min(24, Math.max(0, Math.round(rawBlur)))
      : 0;

  const fontPair: FontPairId = isFontPairId(globalSettings?.fontPair)
    ? globalSettings.fontPair
    : "geist-jetbrains";
  const fontDef = FONT_PAIRS[fontPair];

  const ambientParticles: AmbientParticleMode = isAmbientParticleMode(
    globalSettings?.ambientParticles,
  )
    ? globalSettings.ambientParticles
    : "none";

  const titleEffect: TitleEffect = isTitleEffect(globalSettings?.titleEffect)
    ? globalSettings.titleEffect
    : "static";

  const heroStyle: HeroStyle = isHeroStyle(globalSettings?.heroStyle)
    ? globalSettings.heroStyle
    : "compact";

  const heroBannerUrl =
    typeof globalSettings?.heroBannerUrl === "string" &&
    globalSettings.heroBannerUrl.trim().length > 0
      ? globalSettings.heroBannerUrl.trim()
      : null;

  const socialChipsStyle: SocialChipsStyle = isSocialChipsStyle(
    globalSettings?.socialChipsStyle,
  )
    ? globalSettings.socialChipsStyle
    : "default";

  const scrollAutoActivate = Boolean(
    globalSettings?.scrollAutoActivate ?? false,
  );
  const stickyMobileBar = Boolean(globalSettings?.stickyMobileBar ?? false);

  const surface = SURFACE_PALETTES[surfaceTone];
  const accentTextHex = computePrimaryButtonTextHex(accentHex);
  const accentHoverHex = surface.isLight
    ? mixHex(accentHex, "#09090b", 0.14)
    : mixWithWhite(accentHex, 0.16);
  const accentMutedHex = surface.isLight
    ? suggestAccessibleAccentHex(accentHex, surface.cardHex)
    : mixWithWhite(accentHex, 0.45);
  const ambientHex = computeAmbientHex(accentHex, surface.isLight);

  return {
    accentHex,
    accentRgb: `${r}, ${g}, ${b}`,
    ambientHex,
    ambientRgb: hexToRgbString(ambientHex),
    accentTextHex,
    accentHoverHex,
    accentMutedHex,
    canvasHex: surface.canvasHex,
    cardHex: surface.cardHex,
    elevatedHex: surface.elevatedHex,
    foregroundHex: surface.foregroundHex,
    mutedForegroundHex: surface.mutedForegroundHex,
    borderHex: surface.borderHex,
    isLight: surface.isLight,
    glowAlpha: GLOW_ALPHA_MAP[glowIntensity],
    cardStyle,
    backgroundStyle,
    backgroundImageUrl,
    backgroundScrimOpacity,
    backgroundBlur,
    fontPair,
    displayFontStack: fontDef.displayStack,
    bodyFontStack: fontDef.bodyStack,
    monoFontStack: fontDef.monoStack,
    ambientParticles,
    titleEffect,
    heroStyle,
    heroBannerUrl,
    socialChipsStyle,
    scrollAutoActivate,
    stickyMobileBar,
  };
}

export function themeTokensToCssVars(
  tokens: ResolvedThemeTokens,
): Record<string, string> {
  return {
    "--il-accent": tokens.accentHex,
    "--il-accent-rgb": tokens.accentRgb,
    "--il-ambient": tokens.ambientHex,
    "--il-ambient-rgb": tokens.ambientRgb,
    "--il-accent-text": tokens.accentTextHex,
    "--il-accent-hover": tokens.accentHoverHex,
    "--il-accent-muted": tokens.accentMutedHex,
    "--il-canvas": tokens.canvasHex,
    "--il-card": tokens.cardHex,
    "--il-elevated": tokens.elevatedHex,
    "--il-foreground": tokens.foregroundHex,
    "--il-muted": tokens.mutedForegroundHex,
    "--il-border": tokens.borderHex,
    "--il-glow-alpha": String(tokens.glowAlpha),
    "--il-display-font": tokens.displayFontStack,
    "--il-body-font": tokens.bodyFontStack,
    "--il-mono-font": tokens.monoFontStack,
  };
}

export function themeTokensToInlineStyle(tokens: ResolvedThemeTokens): string {
  const vars = themeTokensToCssVars(tokens);
  return Object.entries(vars)
    .map(([key, val]) => `${key}:${val}`)
    .join(";");
}
