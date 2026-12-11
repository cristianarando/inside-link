import { z } from "zod";

export const TEASER_TINTS = [
  "accent",
  "ember",
  "crimson",
  "cyan",
  "emerald",
  "neutral",
] as const;

export const TeaserTintSchema = z.enum(TEASER_TINTS);
export type TeaserTint = z.infer<typeof TeaserTintSchema>;

export interface TeaserTintPalette {
  id: TeaserTint;
  label: string;
  swatchHex: string;
  radialPrimary: string;
  radialSecondary: string;
  linearOverlay: string;
  badgeClass: string;
}

export const TEASER_TINT_PALETTES: Record<TeaserTint, TeaserTintPalette> = {
  accent: {
    id: "accent",
    label: "Theme Accent",
    swatchHex: "#10b981",
    radialPrimary: "rgba(var(--il-accent-rgb), 0.45)",
    radialSecondary: "rgba(var(--il-ambient-rgb), 0.35)",
    linearOverlay:
      "linear-gradient(135deg, rgba(var(--il-accent-rgb), 0.18), rgba(9, 9, 11, 0.74))",
    badgeClass: "border-white/25 bg-white/10 text-zinc-100",
  },
  ember: {
    id: "ember",
    label: "Kinetic Ember",
    swatchHex: "#e8763a",
    radialPrimary: "rgba(232, 118, 58, 0.48)",
    radialSecondary: "rgba(245, 158, 11, 0.32)",
    linearOverlay:
      "linear-gradient(135deg, rgba(232, 118, 58, 0.22), rgba(9, 9, 11, 0.76))",
    badgeClass: "border-orange-400/40 bg-orange-500/15 text-orange-200",
  },
  crimson: {
    id: "crimson",
    label: "Velvet Crimson",
    swatchHex: "#f43f5e",
    radialPrimary: "rgba(244, 63, 94, 0.48)",
    radialSecondary: "rgba(225, 29, 72, 0.32)",
    linearOverlay:
      "linear-gradient(135deg, rgba(244, 63, 94, 0.22), rgba(9, 9, 11, 0.76))",
    badgeClass: "border-rose-400/40 bg-rose-500/15 text-rose-200",
  },
  cyan: {
    id: "cyan",
    label: "Neon Cyan",
    swatchHex: "#38bdf8",
    radialPrimary: "rgba(56, 189, 248, 0.46)",
    radialSecondary: "rgba(14, 165, 233, 0.3)",
    linearOverlay:
      "linear-gradient(135deg, rgba(56, 189, 248, 0.2), rgba(9, 9, 11, 0.76))",
    badgeClass: "border-sky-400/40 bg-sky-500/15 text-sky-200",
  },
  emerald: {
    id: "emerald",
    label: "Obsidian Emerald",
    swatchHex: "#10b981",
    radialPrimary: "rgba(16, 185, 129, 0.46)",
    radialSecondary: "rgba(5, 150, 105, 0.3)",
    linearOverlay:
      "linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(9, 9, 11, 0.76))",
    badgeClass: "border-emerald-400/40 bg-emerald-500/15 text-emerald-200",
  },
  neutral: {
    id: "neutral",
    label: "Frosted Slate",
    swatchHex: "#71717a",
    radialPrimary: "rgba(161, 161, 170, 0.32)",
    radialSecondary: "rgba(63, 63, 70, 0.28)",
    linearOverlay:
      "linear-gradient(135deg, rgba(113, 113, 122, 0.2), rgba(9, 9, 11, 0.8))",
    badgeClass: "border-zinc-400/35 bg-zinc-500/20 text-zinc-200",
  },
};

export const CONTACT_CTA_PRESETS_ENUM = [
  "whatsapp",
  "calcom",
  "calendly",
  "telegram",
  "email",
  "custom",
] as const;

export const ContactCtaPresetSchema = z.enum(CONTACT_CTA_PRESETS_ENUM);
export type ContactCtaPreset = z.infer<typeof ContactCtaPresetSchema>;

export const CONTACT_CTA_PRESETS: Record<
  ContactCtaPreset,
  {
    id: ContactCtaPreset;
    label: string;
    defaultHeadline: string;
    defaultButtonLabel: string;
    placeholderUrl: string;
  }
> = {
  whatsapp: {
    id: "whatsapp",
    label: "WhatsApp",
    defaultHeadline: "Start a quick WhatsApp chat",
    defaultButtonLabel: "Message on WhatsApp",
    placeholderUrl: "https://wa.me/15551234567",
  },
  calcom: {
    id: "calcom",
    label: "Cal.com",
    defaultHeadline: "Book a 1:1 discovery session",
    defaultButtonLabel: "Schedule on Cal.com",
    placeholderUrl: "https://cal.com/yourhandle/30min",
  },
  calendly: {
    id: "calendly",
    label: "Calendly",
    defaultHeadline: "Reserve a consultation slot",
    defaultButtonLabel: "Book on Calendly",
    placeholderUrl: "https://calendly.com/yourhandle/intro",
  },
  telegram: {
    id: "telegram",
    label: "Telegram",
    defaultHeadline: "Reach me directly on Telegram",
    defaultButtonLabel: "Open Telegram",
    placeholderUrl: "https://t.me/yourhandle",
  },
  email: {
    id: "email",
    label: "Direct Email",
    defaultHeadline: "Available for consulting & collaborations",
    defaultButtonLabel: "Send Email",
    placeholderUrl: "mailto:hello@example.com",
  },
  custom: {
    id: "custom",
    label: "Custom CTA",
    defaultHeadline: "Work with me directly",
    defaultButtonLabel: "Get in Touch",
    placeholderUrl: "https://example.com/contact",
  },
};

export const GITHUB_TARGET_REGEX =
  /^[a-zA-Z0-9-]{1,39}(?:\/[a-zA-Z0-9._-]{1,100})?$/;

export function isCredentialFreeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

export function isSafeContactHref(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "mailto:") {
      return Boolean(parsed.pathname && parsed.pathname.includes("@"));
    }
    return (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

const emptyStringToNull = (v: unknown): unknown =>
  typeof v === "string" && v.trim() === "" ? null : v;

const SafeHttpUrlNullableSchema = z.preprocess(
  emptyStringToNull,
  z
    .string()
    .trim()
    .max(500)
    .refine(isCredentialFreeHttpUrl, "Must be a credential-free http(s):// URL")
    .nullable(),
);

const SafeContactHrefNullableSchema = z.preprocess(
  emptyStringToNull,
  z
    .string()
    .trim()
    .max(500)
    .refine(
      isSafeContactHref,
      "Must be a valid http(s)://, mailto:, or relative /path URL",
    )
    .nullable(),
);

const SafeGitHubTargetNullableSchema = z.preprocess(
  emptyStringToNull,
  z
    .string()
    .trim()
    .max(140)
    .refine(
      (val) => GITHUB_TARGET_REGEX.test(val),
      "Enter a GitHub username (e.g. octocat) or owner/repo",
    )
    .nullable(),
);

export const AudioWidgetConfigSchema = z.object({
  enabled: z.boolean().default(false),
  title: z.string().trim().max(80).default("Ambient Focus Mix"),
  artist: z.preprocess(
    emptyStringToNull,
    z.string().trim().max(80).nullable().default(null),
  ),
  sourceUrl: SafeHttpUrlNullableSchema.default(null),
  coverUrl: SafeHttpUrlNullableSchema.default(null),
});

export const MetricPresenceConfigSchema = z.object({
  enabled: z.boolean().default(false),
  showLiveStats: z.boolean().default(true),
  showPresence: z.boolean().default(true),
  customLabel: z.preprocess(
    emptyStringToNull,
    z.string().trim().max(48).nullable().default(null),
  ),
  customValue: z.preprocess(
    emptyStringToNull,
    z.string().trim().max(32).nullable().default(null),
  ),
  customDelta: z.preprocess(
    emptyStringToNull,
    z.string().trim().max(32).nullable().default(null),
  ),
  githubTarget: SafeGitHubTargetNullableSchema.default(null),
});

export const TeaserWidgetConfigSchema = z.object({
  enabledEverywhere: z.boolean().default(false),
  tint: TeaserTintSchema.default("accent"),
});

export const ContactCtaConfigSchema = z.object({
  enabled: z.boolean().default(false),
  preset: ContactCtaPresetSchema.default("calcom"),
  headline: z.string().trim().max(100).default("Book a 1:1 discovery call"),
  sublabel: z.preprocess(
    emptyStringToNull,
    z.string().trim().max(140).nullable().default(null),
  ),
  buttonLabel: z.string().trim().max(40).default("Schedule Call"),
  href: SafeContactHrefNullableSchema.default(null),
  placement: z.enum(["inline", "floating"]).default("inline"),
  pulseGlow: z.boolean().default(true),
});

export const ProWidgetsConfigSchema = z.object({
  audio: AudioWidgetConfigSchema.default({
    enabled: false,
    title: "Ambient Focus Mix",
    artist: null,
    sourceUrl: null,
    coverUrl: null,
  }),
  metricTile: MetricPresenceConfigSchema.default({
    enabled: false,
    showLiveStats: true,
    showPresence: true,
    customLabel: null,
    customValue: null,
    customDelta: null,
    githubTarget: null,
  }),
  teaser: TeaserWidgetConfigSchema.default({
    enabledEverywhere: false,
    tint: "accent",
  }),
  contactCta: ContactCtaConfigSchema.default({
    enabled: false,
    preset: "calcom",
    headline: "Book a 1:1 discovery call",
    sublabel: null,
    buttonLabel: "Schedule Call",
    href: null,
    placement: "inline",
    pulseGlow: true,
  }),
});

export type ProWidgetsConfig = z.infer<typeof ProWidgetsConfigSchema>;

export const DEFAULT_PRO_WIDGETS_CONFIG: ProWidgetsConfig =
  ProWidgetsConfigSchema.parse({});

export function sanitizeProWidgets(raw: unknown): ProWidgetsConfig {
  if (raw == null) return DEFAULT_PRO_WIDGETS_CONFIG;
  let candidate: unknown = raw;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return DEFAULT_PRO_WIDGETS_CONFIG;
    try {
      candidate = JSON.parse(trimmed);
    } catch {
      return DEFAULT_PRO_WIDGETS_CONFIG;
    }
  }
  const parsed = ProWidgetsConfigSchema.safeParse(candidate);
  return parsed.success ? parsed.data : DEFAULT_PRO_WIDGETS_CONFIG;
}

export type ParsedAudioSource =
  | {
      kind: "spotify";
      embedUrl: string;
      originalUrl: string;
      label: string;
    }
  | {
      kind: "soundcloud";
      embedUrl: string;
      originalUrl: string;
      label: string;
    }
  | {
      kind: "direct-audio";
      audioUrl: string;
      format: string;
    };

const AUDIO_EXTENSION_REGEX = /\.(mp3|ogg|wav|m4a|aac|flac|webm)(?:[?#].*)?$/i;

export function parseAudioSource(
  rawUrl?: string | null,
): ParsedAudioSource | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || !isCredentialFreeHttpUrl(trimmed)) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");

    if (host === "open.spotify.com") {
      const match = parsed.pathname.match(
        /^\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode|show)\/([a-zA-Z0-9]+)/i,
      );
      if (match) {
        const kind = match[1]!.toLowerCase();
        const id = match[2]!;
        return {
          kind: "spotify",
          embedUrl: `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=0`,
          originalUrl: parsed.toString(),
          label: `Spotify ${kind}`,
        };
      }
      return null;
    }

    if (host === "soundcloud.com" || host === "m.soundcloud.com") {
      const segments = parsed.pathname.split("/").filter(Boolean);
      if (segments.length >= 1) {
        return {
          kind: "soundcloud",
          embedUrl: `https://w.soundcloud.com/player/?url=${encodeURIComponent(
            parsed.toString(),
          )}&color=%2310b981&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false`,
          originalUrl: parsed.toString(),
          label: "SoundCloud",
        };
      }
      return null;
    }

    const extMatch = parsed.pathname.match(AUDIO_EXTENSION_REGEX);
    return {
      kind: "direct-audio",
      audioUrl: parsed.toString(),
      format: extMatch ? extMatch[1]!.toUpperCase() : "AUDIO",
    };
  } catch {
    return null;
  }
}

export interface PublicSiteMetrics {
  publicLinksCount: number;
  hubCount: number;
  clicks7d: number;
  dailySeries7d: number[];
}
