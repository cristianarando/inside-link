import { z } from "zod";

export const HUB_COVER_FITS = ["cover", "contain"] as const;
export type HubCoverFit = (typeof HUB_COVER_FITS)[number];

export const HUB_COVER_ASPECT_RATIOS = ["16:9", "2:1", "3:2"] as const;
export type HubCoverAspectRatio = (typeof HUB_COVER_ASPECT_RATIOS)[number];

export const HUB_LAYOUT_MODES = ["showcase", "classic"] as const;
export type HubLayoutMode = (typeof HUB_LAYOUT_MODES)[number];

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
  /^\/(?:covers|brand|screenshots)\/[a-zA-Z0-9._-]+(?:\/[a-zA-Z0-9._-]+)*\.(?:webp|avif|png|jpe?g)$/i;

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
      return "Local image paths must live under /covers/, /brand/, or /screenshots/ as .webp, .avif, .png, or .jpg";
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

export const HubAppearanceSchema = z.object({
  coverImageUrl: OptionalNullableEditorialImageUrlSchema,
  coverAlt: OptionalNullableTrimmedText(180),
  coverTargetUrl: OptionalNullableCoverTargetUrlSchema,
  eyebrow: OptionalNullableTrimmedText(80),
  coverFit: z.enum(HUB_COVER_FITS).optional(),
  coverAspectRatio: z.enum(HUB_COVER_ASPECT_RATIOS).optional(),
  layout: z.enum(HUB_LAYOUT_MODES).optional(),
});

export interface HubAppearance {
  coverImageUrl?: string | null;
  coverAlt?: string | null;
  coverTargetUrl?: string | null;
  eyebrow?: string | null;
  coverFit?: HubCoverFit;
  coverAspectRatio?: HubCoverAspectRatio;
  layout?: HubLayoutMode;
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

  if (input.layout) {
    normalized.layout = input.layout;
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
    Boolean(appearance?.eyebrow?.trim())
  ) {
    return "showcase";
  }
  return "classic";
}

export function hasClickableHubCover(
  appearance: HubAppearance | null | undefined,
): boolean {
  return Boolean(
    isSafeEditorialImageUrl(appearance?.coverImageUrl) &&
    appearance?.coverTargetUrl &&
    /^https?:\/\//i.test(appearance.coverTargetUrl),
  );
}

export function getCoverAspectCssValue(
  ratio: HubCoverAspectRatio | null | undefined,
): string {
  switch (ratio) {
    case "2:1":
      return "2 / 1";
    case "3:2":
      return "3 / 2";
    case "16:9":
    default:
      return "16 / 9";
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
