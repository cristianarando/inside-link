import { describe, expect, it } from "vitest";
import { renderHeroArtworkSvg } from "@/components/hub/hero-artworks";
import { HUB_HERO_ARTWORK_IDS } from "@/lib/hub-appearance";
import {
  buildDirectoryBackgroundLayers,
  isSafeWallpaperUrl,
} from "@/lib/hub-treatments";
import {
  BACKGROUND_STYLES,
  FONT_PAIR_IDS,
  SURFACE_TONES,
  THEME_PRESET_IDS,
  THEME_PRESETS,
  getContrastRatio,
  getWcagRating,
  isLightSurface,
  resolveThemeTokens,
  suggestAccessibleAccentHex,
  themeTokensToCssVars,
} from "@/lib/themes";

describe("Visual Studio 3.0 — Light Themes, Contrast, Substrates & Reactive Artworks", () => {
  it("supports 9 dark and 4 light editorial presets plus 7 surface tones", () => {
    expect(THEME_PRESET_IDS).toHaveLength(13);
    expect(SURFACE_TONES).toHaveLength(7);

    const lightPresets = THEME_PRESET_IDS.filter(
      (id) => THEME_PRESETS[id].mode === "light",
    );
    expect(lightPresets).toEqual([
      "alpine-snow",
      "bento-linen",
      "tokyo-sakura",
      "neo-brutalist",
    ]);

    const alpine = resolveThemeTokens({ themePreset: "alpine-snow" });
    expect(alpine.isLight).toBe(true);
    expect(alpine.canvasHex).toBe("#f8fafc");
    expect(alpine.foregroundHex).toBe("#0f172a");

    const overriddenDark = resolveThemeTokens({
      themePreset: "alpine-snow",
      surfaceTone: "obsidian",
    });
    expect(overriddenDark.isLight).toBe(false);
    expect(overriddenDark.canvasHex).toBe("#09090b");
  });

  it("evaluates surface lightness and repairs failing WCAG accent colors on dark and light canvases", () => {
    expect(isLightSurface("alpine")).toBe(true);
    expect(isLightSurface("obsidian")).toBe(false);
    expect(isLightSurface("#f8fafc")).toBe(true);
    expect(isLightSurface("#09090b")).toBe(false);

    const lowOnLight = getContrastRatio("#fef08a", "#ffffff");
    expect(getWcagRating(lowOnLight).pass).toBe(false);
    const fixedOnLight = suggestAccessibleAccentHex("#fef08a", "#ffffff");
    expect(getContrastRatio(fixedOnLight, "#ffffff")).toBeGreaterThanOrEqual(
      4.5,
    );

    const lowOnDark = getContrastRatio("#18181b", "#09090b");
    expect(getWcagRating(lowOnDark).pass).toBe(false);
    const fixedOnDark = suggestAccessibleAccentHex("#18181b", "#09090b");
    expect(getContrastRatio(fixedOnDark, "#09090b")).toBeGreaterThanOrEqual(
      4.5,
    );
  });

  it("builds procedural CSS layers for all 6 substrates and enforces HTTPS SSRF validation on wallpapers", () => {
    expect(isSafeWallpaperUrl("https://images.unsplash.com/photo-1.jpg")).toBe(
      true,
    );
    expect(isSafeWallpaperUrl("http://images.unsplash.com/photo-1.jpg")).toBe(
      false,
    );
    expect(isSafeWallpaperUrl("https://127.0.0.1/secret.png")).toBe(false);
    expect(isSafeWallpaperUrl("https://192.168.0.10/img.png")).toBe(false);
    expect(isSafeWallpaperUrl("https://user:pass@example.com/bg.png")).toBe(
      false,
    );
    expect(isSafeWallpaperUrl("javascript:alert(1)")).toBe(false);

    for (const style of BACKGROUND_STYLES) {
      const tokens = resolveThemeTokens({
        themePreset: "obsidian-emerald",
        backgroundStyle: style,
        backgroundImageUrl:
          style === "wallpaper"
            ? "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe"
            : null,
        backgroundScrimOpacity: 70,
        backgroundBlur: 8,
      });
      const layers = buildDirectoryBackgroundLayers(tokens);
      expect(layers.surfaceStyle.backgroundColor).toBe("#09090b");
      if (style === "wallpaper") {
        expect(layers.wallpaperStyle?.filter).toBe("blur(8px)");
        expect(layers.scrimStyle?.backgroundColor).toBe("rgba(9, 9, 11, 0.70)");
      } else {
        expect(layers.wallpaperStyle).toBeNull();
        expect(layers.scrimStyle).toBeNull();
      }
    }
  });

  it("resolves all 5 font pairs and emits display/ambient CSS custom properties", () => {
    expect(FONT_PAIR_IDS).toHaveLength(5);
    for (const pair of FONT_PAIR_IDS) {
      const tokens = resolveThemeTokens({ fontPair: pair });
      const vars = themeTokensToCssVars(tokens);
      expect(tokens.fontPair).toBe(pair);
      expect(vars["--il-display-font"]).toBe(tokens.displayFontStack);
      expect(vars["--il-ambient"]).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("renders all 11 hero artworks reactively using --il-accent and --il-ambient", () => {
    for (const artworkId of HUB_HERO_ARTWORK_IDS) {
      const svg = renderHeroArtworkSvg(artworkId, { uid: `test-${artworkId}` });
      expect(svg).toContain("var(--il-accent");
      expect(svg).toContain("var(--il-ambient");
    }
  });
});
