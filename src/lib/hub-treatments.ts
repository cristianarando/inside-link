import type { HubBackgroundStyle, HubOverlayGradient } from "./hub-presets";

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
