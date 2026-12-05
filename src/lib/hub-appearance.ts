import { z } from "zod";
import {
  HUB_LAYOUT_PRESET_IDS,
  HUB_LAYOUT_PRESETS,
  type HubBackgroundStyle,
  type HubHeroComposition,
  type HubLayoutPresetDefinition,
  type HubLayoutPresetId,
  type HubOverlayGradient,
} from "./hub-presets";
import { HEX_COLOR_REGEX } from "./themes";

export {
  HUB_LAYOUT_PRESET_IDS,
  HUB_LAYOUT_PRESET_LIST,
  HUB_LAYOUT_PRESETS,
  type HubBackgroundStyle,
  type HubHeroComposition,
  type HubLayoutPresetDefinition,
  type HubLayoutPresetId,
  type HubOverlayGradient,
} from "./hub-presets";

export const HUB_COVER_FITS = ["cover", "contain"] as const;
export type HubCoverFit = (typeof HUB_COVER_FITS)[number];

export const HUB_COVER_ASPECT_RATIOS = [
  "16:9",
  "2:1",
  "3:2",
  "21:9",
  "4:3",
] as const;
export type HubCoverAspectRatio = (typeof HUB_COVER_ASPECT_RATIOS)[number];

export const HUB_COVER_POSITIONS = [
  "center",
  "top",
  "bottom",
  "left",
  "right",
] as const;
export type HubCoverPosition = (typeof HUB_COVER_POSITIONS)[number];

export const HUB_LAYOUT_MODES = ["showcase", "classic"] as const;
export type HubLayoutMode = (typeof HUB_LAYOUT_MODES)[number];

export const HUB_HERO_COMPOSITIONS = [
  "conceptual",
  "framed",
  "split",
  "minimal",
] as const satisfies readonly HubHeroComposition[];

export const HUB_BACKGROUND_STYLES = [
  "aurora",
  "grid",
  "dots",
  "contour",
  "minimal",
] as const satisfies readonly HubBackgroundStyle[];

export const HUB_OVERLAY_GRADIENTS = [
  "none",
  "subtle",
  "vignette",
  "bottom-fade",
] as const satisfies readonly HubOverlayGradient[];

export const HUB_HERO_ARTWORK_IDS = [
  "kerr-black-hole",
  "crowdsafe-evacuation",
  "onelink-architecture",
  "fluenttube-waveform",
  "insidelink-network",
  "reservations-timeline",
  "portfolio-constellation",
  "research-lattice",
  "abstract-grid",
  "abstract-orbital",
  "abstract-nodes",
] as const;

export type HubHeroArtworkId = (typeof HUB_HERO_ARTWORK_IDS)[number];

export interface HubHeroArtworkOption {
  id: HubHeroArtworkId;
  label: string;
  subtitle: string;
}

export const HUB_HERO_ARTWORK_OPTIONS: readonly HubHeroArtworkOption[] = [
  {
    id: "kerr-black-hole",
    label: "Kerr Black Hole & Relativistic Disk",
    subtitle: "Astrophysics · Accretion disk, photon ring & geodesics",
  },
  {
    id: "crowdsafe-evacuation",
    label: "CrowdSafe Evacuation Flow Field",
    subtitle: "Scientific Lab · Agents, trajectories & bottleneck arching",
  },
  {
    id: "onelink-architecture",
    label: "OneLink Distributed SaaS Fabric",
    subtitle: "SaaS · Edge cache-aside, hexagonal core & telemetry streams",
  },
  {
    id: "fluenttube-waveform",
    label: "FluentTube Acoustic & IPA Spectrum",
    subtitle: "Audio AI · Multi-band waveforms & phonetics alignment",
  },
  {
    id: "insidelink-network",
    label: "InsideLink Edge Routing Graph",
    subtitle: "Infrastructure · Slug resolution, smart routing & vaults",
  },
  {
    id: "reservations-timeline",
    label: "Reservation Scheduling Matrix",
    subtitle: "Workflow · Atomic calendar slots & push confirmations",
  },
  {
    id: "portfolio-constellation",
    label: "Editorial Cosmic Constellation",
    subtitle: "Identity · Meridian orbits & multilingual engineering graph",
  },
  {
    id: "research-lattice",
    label: "Security & Academic Lattice",
    subtitle: "Research · Structured OWASP verification layers",
  },
  {
    id: "abstract-grid",
    label: "Abstract Perspective Grid",
    subtitle: "Reusable atmospheric perspective horizon",
  },
  {
    id: "abstract-orbital",
    label: "Abstract Orbital Rings",
    subtitle: "Reusable precision orbital geometry",
  },
  {
    id: "abstract-nodes",
    label: "Abstract Systems Topology",
    subtitle: "Reusable architectural node mesh",
  },
] as const;

/** Stable sub-link ID recorded only when an interactive cover target is clicked. */
export const HUB_COVER_SUB_LINK_ID = "__cover__" as const;

export const LOCAL_COVER_ASSET_OPTIONS = [
  {
    label: "Kerr Spacetime Workstation",
    path: "/covers/kerr-spacetime-workstation.webp",
  },
  { label: "OneLink SaaS", path: "/covers/onelink-saas.webp" },
  { label: "FluentTube Overview", path: "/covers/fluenttube.webp" },
  {
    label: "FluentTube Dictation",
    path: "/covers/fluenttube-dictation.webp",
  },
  {
    label: "FluentTube Speaking",
    path: "/covers/fluenttube-speaking.webp",
  },
  { label: "CrowdSafe Physics", path: "/covers/crowdsafe-physics.webp" },
  {
    label: "Reservation Microsystem",
    path: "/covers/reservation-microsystem.webp",
  },
  { label: "InsideLink Directory", path: "/covers/inside-link.webp" },
  { label: "My Portfolio", path: "/covers/my-portfolio.webp" },
] as const;

const SAFE_LOCAL_EDITORIAL_IMAGE_REGEX =
  /^\/(?:covers|brand|screenshots)\/[a-zA-Z0-9._-]+(?:\/[a-zA-Z0-9._-]+)*\.(?:webp|avif|png|jpe?g|svg)$/i;

const FORBIDDEN_REMOTE_EXTENSIONS = /\.(?:svg|svgz|html|htm|xhtml|xml)$/i;

const FIRST_PARTY_HOSTS = new Set([
  "cristianarando.dev",
  "www.cristianarando.dev",
  "links.cristianarando.dev",
  "cristianarando.github.io",
]);

function hasUnsafePathTokens(value: string): boolean {
  return (
    value.includes("..") ||
    value.includes("//") ||
    value.includes("\\") ||
    value.includes("?") ||
    value.includes("#")
  );
}

/** Validates same-origin `/covers/...` (raster) or credential-free `https://` raster image URLs. */
export function validateEditorialImageUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return "Image URL is required";
  if (trimmed.length > 500) {
    return "Image URL must be 500 characters or fewer";
  }

  const lower = trimmed.toLowerCase();
  if (lower.includes("/src/assets/") || lower.startsWith("src/assets/")) {
    return "Internal Astro /src/assets/ paths are not public URLs; use /covers/... or an https:// URL";
  }

  if (trimmed.startsWith("/")) {
    if (hasUnsafePathTokens(trimmed)) {
      return "Local image paths cannot contain '..', '//', query params, or fragments";
    }
    if (!SAFE_LOCAL_EDITORIAL_IMAGE_REGEX.test(trimmed)) {
      return "Local image paths must live under /covers/, /brand/, or /screenshots/ as .webp, .avif, .png, .jpg, or .svg";
    }
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return "Image URL must be a /covers/... path or a valid https:// URL";
  }

  if (parsed.protocol !== "https:") {
    return "Remote editorial images must use https://";
  }
  if (parsed.username || parsed.password) {
    return "Image URLs cannot contain embedded credentials";
  }
  if (FORBIDDEN_REMOTE_EXTENSIONS.test(parsed.pathname)) {
    return "SVG and HTML URLs are not allowed for editorial images";
  }
  return null;
}

export function isSafeEditorialImageUrl(
  value: string | null | undefined,
): value is string {
  return typeof value === "string" && validateEditorialImageUrl(value) === null;
}

export type EditorialImageOriginKind = "local" | "first-party" | "third-party";

export function classifyEditorialImageOrigin(
  url: string | null | undefined,
): EditorialImageOriginKind {
  if (!url) return "local";
  const trimmed = url.trim();
  if (trimmed.startsWith("/")) return "local";

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.trim().toLowerCase().replace(/\.+$/, "");
    if (FIRST_PARTY_HOSTS.has(host)) return "first-party";
    if (
      host === "raw.githubusercontent.com" &&
      parsed.pathname.toLowerCase().startsWith("/cristianarando/")
    ) {
      return "first-party";
    }
    return "third-party";
  } catch {
    return "third-party";
  }
}

export const SafeEditorialImageUrlSchema = z
  .string()
  .trim()
  .max(500, "Image URL must be 500 characters or fewer")
  .superRefine((val, ctx) => {
    const error = validateEditorialImageUrl(val);
    if (error) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: error,
      });
    }
  });

const OptionalNullableEditorialImageUrlSchema = z.preprocess(
  (val) => (typeof val === "string" && val.trim() === "" ? null : val),
  SafeEditorialImageUrlSchema.optional().nullable(),
);

const SafeCoverTargetUrlSchema = z
  .string()
  .trim()
  .url("Must be a valid URL")
  .refine((url) => {
    try {
      const parsed = new URL(url);
      return (
        (parsed.protocol === "http:" || parsed.protocol === "https:") &&
        !parsed.username &&
        !parsed.password
      );
    } catch {
      return false;
    }
  }, "Cover target URL must use http:// or https:// without credentials");

const OptionalNullableCoverTargetUrlSchema = z.preprocess(
  (val) => (typeof val === "string" && val.trim() === "" ? null : val),
  SafeCoverTargetUrlSchema.optional().nullable(),
);

const OptionalNullableTrimmedText = (max: number) =>
  z.preprocess(
    (val) => (typeof val === "string" && val.trim() === "" ? null : val),
    z.string().trim().max(max).optional().nullable(),
  );

const OptionalNullableHexColorSchema = z.preprocess(
  (val) => (typeof val === "string" && val.trim() === "" ? null : val),
  z
    .string()
    .trim()
    .regex(HEX_COLOR_REGEX, "Must be a 6-digit HEX color (e.g. #f59e0b)")
    .transform((v) => v.toLowerCase())
    .optional()
    .nullable(),
);

export const HubTechCardSchema = z.object({
  name: z.string().trim().min(1, "Technology name is required").max(48),
  role: z.string().trim().min(1, "Technology role is required").max(100),
  icon: z.string().trim().max(32).optional(),
});

export interface HubTechCard {
  name: string;
  role: string;
  icon?: string;
}

export const HubGalleryItemSchema = z.object({
  id: z.string().trim().min(1).max(32),
  imageUrl: SafeEditorialImageUrlSchema,
  imageAlt: z.string().trim().min(1, "Alt text is required").max(180),
  label: OptionalNullableTrimmedText(80),
  caption: OptionalNullableTrimmedText(180),
  fit: z.enum(HUB_COVER_FITS).optional(),
  aspectRatio: z.enum(HUB_COVER_ASPECT_RATIOS).optional(),
});

export interface HubGalleryItem {
  id: string;
  imageUrl: string;
  imageAlt: string;
  label?: string | null;
  caption?: string | null;
  fit?: HubCoverFit;
  aspectRatio?: HubCoverAspectRatio;
}

export const HubSectionVisibilitySchema = z.object({
  hero: z.boolean().optional(),
  repo: z.boolean().optional(),
  techStack: z.boolean().optional(),
  gallery: z.boolean().optional(),
  tags: z.boolean().optional(),
  footer: z.boolean().optional(),
});

export interface HubSectionVisibility {
  hero?: boolean;
  repo?: boolean;
  techStack?: boolean;
  gallery?: boolean;
  tags?: boolean;
  footer?: boolean;
}

export const HubAppearanceSchema = z.object({
  coverImageUrl: OptionalNullableEditorialImageUrlSchema,
  coverAlt: OptionalNullableTrimmedText(180),
  coverTargetUrl: OptionalNullableCoverTargetUrlSchema,
  eyebrow: OptionalNullableTrimmedText(80),
  coverFit: z.enum(HUB_COVER_FITS).optional(),
  coverAspectRatio: z.enum(HUB_COVER_ASPECT_RATIOS).optional(),
  coverPosition: z.enum(HUB_COVER_POSITIONS).optional(),
  layout: z.enum(HUB_LAYOUT_MODES).optional(),
  layoutPreset: z.enum(HUB_LAYOUT_PRESET_IDS).optional(),
  heroComposition: z.enum(HUB_HERO_COMPOSITIONS).optional(),
  heroArtwork: z.preprocess(
    (val) => (typeof val === "string" && val.trim() === "" ? null : val),
    z.enum(HUB_HERO_ARTWORK_IDS).optional().nullable(),
  ),
  secondaryAccentHex: OptionalNullableHexColorSchema,
  backgroundStyle: z.enum(HUB_BACKGROUND_STYLES).optional(),
  overlayGradient: z.enum(HUB_OVERLAY_GRADIENTS).optional(),
  heroAnimated: z.boolean().optional(),
  techStackTitle: OptionalNullableTrimmedText(60),
  techStack: z.array(HubTechCardSchema).max(12).optional(),
  galleryTitle: OptionalNullableTrimmedText(60),
  gallery: z.array(HubGalleryItemSchema).max(8).optional(),
  sectionVisibility: HubSectionVisibilitySchema.optional(),
});

export interface HubAppearance {
  coverImageUrl?: string | null;
  coverAlt?: string | null;
  coverTargetUrl?: string | null;
  eyebrow?: string | null;
  coverFit?: HubCoverFit;
  coverAspectRatio?: HubCoverAspectRatio;
  coverPosition?: HubCoverPosition;
  layout?: HubLayoutMode;
  layoutPreset?: HubLayoutPresetId;
  heroComposition?: HubHeroComposition;
  heroArtwork?: HubHeroArtworkId | null;
  secondaryAccentHex?: string | null;
  backgroundStyle?: HubBackgroundStyle;
  overlayGradient?: HubOverlayGradient;
  heroAnimated?: boolean;
  techStackTitle?: string | null;
  techStack?: HubTechCard[];
  galleryTitle?: string | null;
  gallery?: HubGalleryItem[];
  sectionVisibility?: HubSectionVisibility;
}

function normalizeSectionVisibility(
  vis: HubSectionVisibility | undefined,
): HubSectionVisibility | undefined {
  if (!vis) return undefined;
  const clean: HubSectionVisibility = {};
  if (typeof vis.hero === "boolean") clean.hero = vis.hero;
  if (typeof vis.repo === "boolean") clean.repo = vis.repo;
  if (typeof vis.techStack === "boolean") clean.techStack = vis.techStack;
  if (typeof vis.gallery === "boolean") clean.gallery = vis.gallery;
  if (typeof vis.tags === "boolean") clean.tags = vis.tags;
  if (typeof vis.footer === "boolean") clean.footer = vis.footer;
  return Object.keys(clean).length > 0 ? clean : undefined;
}

/** Strips unset defaults and returns `null` when a HUB has no editorial appearance config. */
export function normalizeHubAppearance(
  input: HubAppearance | null | undefined,
): HubAppearance | null {
  if (!input) return null;

  const normalized: HubAppearance = {};
  if (input.coverImageUrl && isSafeEditorialImageUrl(input.coverImageUrl)) {
    normalized.coverImageUrl = input.coverImageUrl.trim();
  }
  const cleanAlt = input.coverAlt?.trim();
  if (cleanAlt) normalized.coverAlt = cleanAlt;

  const cleanTarget = input.coverTargetUrl?.trim();
  if (cleanTarget) normalized.coverTargetUrl = cleanTarget;

  const cleanEyebrow = input.eyebrow?.trim();
  if (cleanEyebrow) normalized.eyebrow = cleanEyebrow;

  if (input.coverFit && input.coverFit !== "cover") {
    normalized.coverFit = input.coverFit;
  } else if (normalized.coverImageUrl && input.coverFit === "cover") {
    normalized.coverFit = "cover";
  }

  if (input.coverAspectRatio && input.coverAspectRatio !== "16:9") {
    normalized.coverAspectRatio = input.coverAspectRatio;
  } else if (normalized.coverImageUrl && input.coverAspectRatio === "16:9") {
    normalized.coverAspectRatio = "16:9";
  }

  if (input.coverPosition && input.coverPosition !== "center") {
    normalized.coverPosition = input.coverPosition;
  }

  if (input.layout) {
    normalized.layout = input.layout;
  }

  if (input.layoutPreset) {
    normalized.layoutPreset = input.layoutPreset;
  }

  if (input.heroComposition) {
    normalized.heroComposition = input.heroComposition;
  }

  if (input.heroArtwork) {
    normalized.heroArtwork = input.heroArtwork;
  }

  if (
    input.secondaryAccentHex &&
    HEX_COLOR_REGEX.test(input.secondaryAccentHex.trim())
  ) {
    normalized.secondaryAccentHex = input.secondaryAccentHex
      .trim()
      .toLowerCase();
  }

  if (input.backgroundStyle) {
    normalized.backgroundStyle = input.backgroundStyle;
  }

  if (input.overlayGradient) {
    normalized.overlayGradient = input.overlayGradient;
  }

  if (typeof input.heroAnimated === "boolean" && input.heroAnimated) {
    normalized.heroAnimated = true;
  }

  const cleanTechTitle = input.techStackTitle?.trim().slice(0, 60);
  if (cleanTechTitle) normalized.techStackTitle = cleanTechTitle;

  if (Array.isArray(input.techStack) && input.techStack.length > 0) {
    const cleanTech = input.techStack
      .map((item) => ({
        name: item.name.trim().slice(0, 48),
        role: item.role.trim().slice(0, 100),
        ...(item.icon?.trim()
          ? { icon: item.icon.trim().slice(0, 32) }
          : undefined),
      }))
      .filter((item) => item.name.length > 0 && item.role.length > 0)
      .slice(0, 12);
    if (cleanTech.length > 0) normalized.techStack = cleanTech;
  }

  const cleanGalleryTitle = input.galleryTitle?.trim().slice(0, 60);
  if (cleanGalleryTitle) normalized.galleryTitle = cleanGalleryTitle;

  if (Array.isArray(input.gallery) && input.gallery.length > 0) {
    const cleanGallery = input.gallery
      .filter(
        (item) =>
          isSafeEditorialImageUrl(item.imageUrl) && item.imageAlt.trim(),
      )
      .slice(0, 8)
      .map((item) => ({
        id: item.id.trim().slice(0, 32),
        imageUrl: item.imageUrl.trim(),
        imageAlt: item.imageAlt.trim().slice(0, 180),
        ...(item.label?.trim()
          ? { label: item.label.trim().slice(0, 80) }
          : undefined),
        ...(item.caption?.trim()
          ? { caption: item.caption.trim().slice(0, 180) }
          : undefined),
        ...(item.fit ? { fit: item.fit } : undefined),
        ...(item.aspectRatio ? { aspectRatio: item.aspectRatio } : undefined),
      }));
    if (cleanGallery.length > 0) normalized.gallery = cleanGallery;
  }

  const cleanVisibility = normalizeSectionVisibility(input.sectionVisibility);
  if (cleanVisibility) {
    normalized.sectionVisibility = cleanVisibility;
  }

  return Object.keys(normalized).length > 0 ? normalized : null;
}

export function safeParseHubAppearance(
  rawJson: string | null | undefined,
): HubAppearance | null {
  if (!rawJson) return null;
  try {
    const parsed = HubAppearanceSchema.safeParse(JSON.parse(rawJson));
    if (!parsed.success) return null;
    return normalizeHubAppearance(parsed.data);
  } catch {
    return null;
  }
}

export function resolveHubLayout(
  appearance: HubAppearance | null | undefined,
): HubLayoutMode {
  if (appearance?.layout) return appearance.layout;
  if (
    isSafeEditorialImageUrl(appearance?.coverImageUrl) ||
    Boolean(appearance?.eyebrow?.trim()) ||
    Boolean(appearance?.heroArtwork) ||
    Boolean(
      appearance?.layoutPreset && appearance.layoutPreset !== "minimal",
    ) ||
    Boolean(appearance?.techStack && appearance.techStack.length > 0) ||
    Boolean(appearance?.gallery && appearance.gallery.length > 0)
  ) {
    return "showcase";
  }
  return "classic";
}

export function resolveHubPresetId(
  appearance: HubAppearance | null | undefined,
  category?: string,
): HubLayoutPresetId {
  if (appearance?.layoutPreset) return appearance.layoutPreset;
  if (appearance?.layout === "classic") return "minimal";
  if (category === "research" || category === "security") {
    return "scientific-research";
  }
  if (resolveHubLayout(appearance) === "showcase") {
    return "editorial";
  }
  return "minimal";
}

export function resolveHubPreset(
  appearance: HubAppearance | null | undefined,
  category?: string,
): HubLayoutPresetDefinition {
  return HUB_LAYOUT_PRESETS[resolveHubPresetId(appearance, category)];
}

export function isHubSectionVisible(
  vis: HubSectionVisibility | null | undefined,
  key: keyof HubSectionVisibility,
): boolean {
  if (key === "techStack" || key === "gallery" || key === "tags") {
    return vis?.[key] === true;
  }
  return vis?.[key] !== false;
}

export function resolveEffectiveHeroComposition(
  appearance: HubAppearance | null | undefined,
  preset?: HubLayoutPresetDefinition,
): HubHeroComposition {
  if (appearance?.sectionVisibility?.hero === false) {
    return "minimal";
  }
  const hasArtwork = Boolean(appearance?.heroArtwork);
  const hasCover = isSafeEditorialImageUrl(appearance?.coverImageUrl);
  const requested =
    appearance?.heroComposition ?? preset?.defaultHeroComposition;
  if (requested === "split")
    return hasCover || hasArtwork ? "split" : "minimal";

  if (requested === "minimal") return "minimal";
  if (requested === "framed") {
    if (hasCover) return "framed";
    return hasArtwork ? "conceptual" : "minimal";
  }
  if (requested === "conceptual") {
    if (hasArtwork) return "conceptual";
    return hasCover ? "framed" : "minimal";
  }

  if (hasArtwork) return "conceptual";
  if (hasCover) return "framed";
  return "minimal";
}

export function hasClickableHubCover(
  appearance: HubAppearance | null | undefined,
): boolean {
  const hasVisualHero =
    isSafeEditorialImageUrl(appearance?.coverImageUrl) ||
    Boolean(appearance?.heroArtwork);
  return Boolean(
    hasVisualHero &&
    appearance?.coverTargetUrl &&
    /^https?:\/\//i.test(appearance.coverTargetUrl),
  );
}

export function getCoverAspectCssValue(
  ratio: HubCoverAspectRatio | null | undefined,
): string {
  switch (ratio) {
    case "21:9":
      return "21 / 9";
    case "2:1":
      return "2 / 1";
    case "3:2":
      return "3 / 2";
    case "4:3":
      return "4 / 3";
    case "16:9":
    default:
      return "16 / 9";
  }
}

export function getCoverPositionCssValue(
  position: HubCoverPosition | null | undefined,
): string {
  switch (position) {
    case "top":
      return "50% 15%";
    case "bottom":
      return "50% 85%";
    case "left":
      return "15% 50%";
    case "right":
      return "85% 50%";
    case "center":
    default:
      return "50% 50%";
  }
}

export type HubRenderSegment<T extends { kind?: string }> =
  | { type: "single"; item: T }
  | { type: "gallery"; items: T[] };

/** Groups 2+ consecutive `image` blocks into a multi-column gallery while keeping single images full-width. */
export function partitionHubBlocks<T extends { kind?: string }>(
  blocks: readonly T[],
): HubRenderSegment<T>[] {
  const segments: HubRenderSegment<T>[] = [];
  let imageRun: T[] = [];

  const flushImages = () => {
    if (imageRun.length === 0) return;
    if (imageRun.length === 1) {
      segments.push({ type: "single", item: imageRun[0]! });
    } else {
      segments.push({ type: "gallery", items: imageRun });
    }
    imageRun = [];
  };

  for (const block of blocks) {
    if ((block.kind ?? "button") === "image") {
      imageRun.push(block);
    } else {
      flushImages();
      segments.push({ type: "single", item: block });
    }
  }
  flushImages();

  return segments;
}
