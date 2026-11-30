export const HUB_LAYOUT_PRESET_IDS = [
  "cinematic",
  "scientific-research",
  "saas-product",
  "developer-infrastructure",
  "editorial",
  "minimal",
  "professional",
] as const;

export type HubLayoutPresetId = (typeof HUB_LAYOUT_PRESET_IDS)[number];

export type HubHeroComposition = "conceptual" | "framed" | "split" | "minimal";
export type HubBackgroundStyle =
  | "aurora"
  | "grid"
  | "dots"
  | "contour"
  | "minimal";
export type HubOverlayGradient = "none" | "subtle" | "vignette" | "bottom-fade";

export type HeroFrameChrome =
  | "bleed"
  | "lab"
  | "window"
  | "schematic"
  | "editorial"
  | "minimal";

export interface HubLayoutPresetDefinition {
  id: HubLayoutPresetId;
  label: string;
  description: string;
  desktopMaxWidthPx: number;
  wideMaxWidthPx: number;
  sectionGapPx: number;
  heroFrameChrome: HeroFrameChrome;
  defaultHeroComposition: HubHeroComposition;
  defaultBackgroundStyle: HubBackgroundStyle;
  defaultOverlayGradient: HubOverlayGradient;
  figureCodePrefix: string;
}

export const HUB_LAYOUT_PRESETS: Record<
  HubLayoutPresetId,
  HubLayoutPresetDefinition
> = {
  cinematic: {
    id: "cinematic",
    label: "Cinematic",
    description:
      "Theatrical hero stage with atmospheric bloom, soft bottom-fade horizon, and high-impact display typography.",
    desktopMaxWidthPx: 860,
    wideMaxWidthPx: 1080,
    sectionGapPx: 44,
    heroFrameChrome: "bleed",
    defaultHeroComposition: "conceptual",
    defaultBackgroundStyle: "aurora",
    defaultOverlayGradient: "bottom-fade",
    figureCodePrefix: "FIG. 01",
  },
  "scientific-research": {
    id: "scientific-research",
    label: "Scientific Research",
    description:
      "Calibrated laboratory layout with precision coordinate substrate, technical figure framing, and structured specification grids.",
    desktopMaxWidthPx: 840,
    wideMaxWidthPx: 1060,
    sectionGapPx: 40,
    heroFrameChrome: "lab",
    defaultHeroComposition: "conceptual",
    defaultBackgroundStyle: "grid",
    defaultOverlayGradient: "subtle",
    figureCodePrefix: "EXP. 01",
  },
  "saas-product": {
    id: "saas-product",
    label: "SaaS Product",
    description:
      "Modern Stripe/Linear product micro-landing with architectural studio window framing, split hero support, and clear capability matrix.",
    desktopMaxWidthPx: 860,
    wideMaxWidthPx: 1080,
    sectionGapPx: 40,
    heroFrameChrome: "window",
    defaultHeroComposition: "split",
    defaultBackgroundStyle: "aurora",
    defaultOverlayGradient: "subtle",
    figureCodePrefix: "STUDIO",
  },
  "developer-infrastructure": {
    id: "developer-infrastructure",
    label: "Developer Infrastructure",
    description:
      "Raycast/Vercel schematic aesthetic with subtle dot matrix, hairline geometry, and prominent repository & stack telemetry.",
    desktopMaxWidthPx: 840,
    wideMaxWidthPx: 1060,
    sectionGapPx: 38,
    heroFrameChrome: "schematic",
    defaultHeroComposition: "conceptual",
    defaultBackgroundStyle: "dots",
    defaultOverlayGradient: "subtle",
    figureCodePrefix: "SYS. NODE",
  },
  editorial: {
    id: "editorial",
    label: "Editorial",
    description:
      "Generous negative space, poised typographic cadence, and gallery-grade visual framing for flagship platforms and essays.",
    desktopMaxWidthPx: 780,
    wideMaxWidthPx: 1020,
    sectionGapPx: 42,
    heroFrameChrome: "editorial",
    defaultHeroComposition: "conceptual",
    defaultBackgroundStyle: "contour",
    defaultOverlayGradient: "vignette",
    figureCodePrefix: "PLATE I",
  },
  minimal: {
    id: "minimal",
    label: "Minimal",
    description:
      "Distraction-free typographic focus with crisp hairlines, calm contrast, and zero decorative background noise.",
    desktopMaxWidthPx: 720,
    wideMaxWidthPx: 920,
    sectionGapPx: 32,
    heroFrameChrome: "minimal",
    defaultHeroComposition: "minimal",
    defaultBackgroundStyle: "minimal",
    defaultOverlayGradient: "none",
    figureCodePrefix: "NOTE",
  },
  professional: {
    id: "professional",
    label: "Professional",
    description:
      "Executive and institutional presentation with balanced proportions, restrained accenting, and clear credential hierarchy.",
    desktopMaxWidthPx: 760,
    wideMaxWidthPx: 980,
    sectionGapPx: 36,
    heroFrameChrome: "editorial",
    defaultHeroComposition: "framed",
    defaultBackgroundStyle: "minimal",
    defaultOverlayGradient: "subtle",
    figureCodePrefix: "DOSSIER",
  },
};

export const HUB_LAYOUT_PRESET_LIST: HubLayoutPresetDefinition[] =
  HUB_LAYOUT_PRESET_IDS.map((id) => HUB_LAYOUT_PRESETS[id]);
