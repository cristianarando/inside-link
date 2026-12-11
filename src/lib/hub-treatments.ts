import type { CSSProperties } from "react";
import type { HubBackgroundStyle, HubOverlayGradient } from "./hub-presets";
import type { ResolvedThemeTokens } from "./themes";

// CSS shorthands shared by the public document and the editor swatches.
export function hubBackground(style: HubBackgroundStyle): string {
  const ink = "color-mix(in srgb, var(--il-accent) 25%, transparent)";
  switch (style) {
    case "grid":
      return `linear-gradient(${ink} 1px, transparent 1px) 0 0 / 16px 16px, linear-gradient(90deg, ${ink} 1px, transparent 1px) 0 0 / 16px 16px, var(--il-canvas)`;
    case "dots":
      return `radial-gradient(circle, ${ink} 1.6px, transparent 1.9px) 0 0 / 10px 10px, var(--il-canvas)`;
    case "contour":
      return `repeating-radial-gradient(ellipse at 10% 20%, transparent 0 10px, ${ink} 11px, transparent 12px 18px), var(--il-canvas)`;
    case "aurora":
      return "radial-gradient(ellipse at 10% 15%, color-mix(in srgb, var(--il-accent) 30%, transparent), transparent 60%), radial-gradient(ellipse at 95% 85%, color-mix(in srgb, var(--il-ambient) 28%, transparent), transparent 65%), var(--il-canvas)";
    default:
      return "var(--il-canvas)";
  }
}

export const heroOverlay: Record<HubOverlayGradient, string> = {
  none: "none",
  subtle: "linear-gradient(130deg, transparent 40%, rgba(0,0,0,.28))",
  vignette:
    "radial-gradient(ellipse at center, transparent 35%, rgba(0,0,0,.65))",
  "bottom-fade": "linear-gradient(transparent 30%, rgba(0,0,0,.78))",
};

/**
 * Validates that an external background wallpaper URL is a credential-free, public https:// URL
 * free of unsafe CSS injection tokens or loopback/private network targets.
 */
export function isSafeWallpaperUrl(raw?: string | null): boolean {
  if (!raw || typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500 || /[\s"'();\\{}]/.test(trimmed)) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;

    const rawHost = parsed.hostname.toLowerCase();
    const host =
      rawHost.startsWith("[") && rawHost.endsWith("]")
        ? rawHost.slice(1, -1)
        : rawHost;

    if (
      !host ||
      !host.includes(".") ||
      host === "localhost" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host.endsWith(".localhost") ||
      host.includes(":")
    ) {
      return false;
    }

    const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4) {
      const octets = ipv4.slice(1).map((n) => Number.parseInt(n, 10));
      if (
        octets.length !== 4 ||
        octets.some((n) => Number.isNaN(n) || n > 255)
      ) {
        return false;
      }
      const a = octets[0]!;
      const b = octets[1]!;
      if (
        a === 0 ||
        a === 10 ||
        a === 127 ||
        (a === 100 && b >= 64 && b <= 127) ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        a >= 224
      ) {
        return false;
      }
    }

    return true;
  } catch {
    return false;
  }
}

export interface DirectoryBackgroundLayers {
  surfaceStyle: CSSProperties;
  wallpaperStyle: CSSProperties | null;
  scrimStyle: CSSProperties | null;
}

/**
 * Generates CSS styles for the directory canvas and optional blurred wallpaper + scrim layers.
 * Used identically by SSR (`src/app/page.tsx`) and Admin Live Preview (`live-mini-preview.tsx`).
 */
export function buildDirectoryBackgroundLayers(
  tokens: ResolvedThemeTokens,
): DirectoryBackgroundLayers {
  const glow = tokens.glowAlpha;
  const accentGlow = `radial-gradient(ellipse 80% 45% at 50% -10%, rgba(${tokens.accentRgb}, ${glow}), transparent 70%)`;
  const gridAlpha = tokens.isLight ? 0.14 : 0.18;
  const ink = `rgba(${tokens.accentRgb}, ${gridAlpha})`;

  if (
    tokens.backgroundStyle === "wallpaper" &&
    isSafeWallpaperUrl(tokens.backgroundImageUrl)
  ) {
    const safeUrl = tokens.backgroundImageUrl!.replace(/"/g, "%22");
    const scrimAlpha = Math.min(
      0.95,
      Math.max(0, tokens.backgroundScrimOpacity / 100),
    );
    return {
      surfaceStyle: {
        backgroundColor: tokens.canvasHex,
      },
      wallpaperStyle: {
        backgroundImage: `url("${safeUrl}")`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        filter:
          tokens.backgroundBlur > 0
            ? `blur(${tokens.backgroundBlur}px)`
            : undefined,
        transform: tokens.backgroundBlur > 0 ? "scale(1.06)" : undefined,
      },
      scrimStyle: {
        backgroundColor: `rgba(9, 9, 11, ${scrimAlpha.toFixed(2)})`,
      },
    };
  }

  let backgroundImage = accentGlow;
  switch (tokens.backgroundStyle) {
    case "aurora": {
      const topLeftAlpha = Math.max(0.18, glow * 1.15);
      const bottomRightAlpha = Math.max(0.14, glow * 0.9);
      backgroundImage = `radial-gradient(ellipse 68% 48% at 12% 10%, rgba(${tokens.accentRgb}, ${topLeftAlpha}), transparent 62%), radial-gradient(ellipse 60% 46% at 92% 88%, rgba(${tokens.ambientRgb}, ${bottomRightAlpha}), transparent 65%), ${accentGlow}`;
      break;
    }
    case "grid":
      backgroundImage = `${accentGlow}, linear-gradient(${ink} 1px, transparent 1px), linear-gradient(90deg, ${ink} 1px, transparent 1px)`;
      break;
    case "dots":
      backgroundImage = `${accentGlow}, radial-gradient(circle, ${ink} 1.35px, transparent 1.65px)`;
      break;
    case "contour":
      backgroundImage = `${accentGlow}, repeating-radial-gradient(ellipse at 12% 18%, transparent 0 14px, ${ink} 15px, transparent 16px 26px)`;
      break;
    case "minimal":
    default:
      backgroundImage = `${accentGlow}, radial-gradient(ellipse 50% 30% at 85% 0%, rgba(${tokens.accentRgb}, ${(glow * 0.45).toFixed(3)}), transparent 60%)`;
      break;
  }

  const surfaceStyle: CSSProperties = {
    backgroundColor: tokens.canvasHex,
    backgroundImage,
  };

  if (tokens.backgroundStyle === "grid") {
    surfaceStyle.backgroundSize = "100% 100%, 24px 24px, 24px 24px";
    surfaceStyle.backgroundPosition = "0 0, 0 0, 0 0";
  } else if (tokens.backgroundStyle === "dots") {
    surfaceStyle.backgroundSize = "100% 100%, 18px 18px";
    surfaceStyle.backgroundPosition = "0 0, 0 0";
  }

  return {
    surfaceStyle,
    wallpaperStyle: null,
    scrimStyle: null,
  };
}
