import { describe, expect, it } from "vitest";
import {
  AMBIENT_PARTICLE_MODES,
  CARD_STYLES,
  DIRECTORY_LAYOUTS,
  HERO_STYLES,
  KINETIC_ONE_CLICK_PRESETS,
  SOCIAL_CHIPS_STYLES,
  TITLE_EFFECTS,
  resolveThemeTokens,
} from "@/lib/themes";

describe("Kinetic Slash FX & Modular Primitives", () => {
  it("exports all modular FX enums and starter recipes", () => {
    expect(AMBIENT_PARTICLE_MODES).toEqual([
      "none",
      "embers",
      "starfield",
      "snow",
      "matrix",
    ]);
    expect(TITLE_EFFECTS).toEqual(["static", "typewriter", "glow", "shimmer"]);
    expect(HERO_STYLES).toEqual(["compact", "full-bleed"]);
    expect(SOCIAL_CHIPS_STYLES).toEqual([
      "default",
      "kinetic-static",
      "kinetic-wave",
    ]);
    expect(CARD_STYLES).toContain("kinetic-slash");
    expect(DIRECTORY_LAYOUTS).toContain("kinetic");
    expect(KINETIC_ONE_CLICK_PRESETS).toHaveLength(3);
  });

  it("allows combining kinetic-slash cardStyle and particles with light surfaces and custom accent colors", () => {
    const customLightKinetic = resolveThemeTokens({
      themePreset: "alpine-snow",
      surfaceTone: "alpine",
      cardStyle: "kinetic-slash",
      ambientParticles: "snow",
      titleEffect: "shimmer",
      heroStyle: "full-bleed",
      heroBannerUrl:
        "https://images.unsplash.com/photo-1519681393784-d120267933ba",
      socialChipsStyle: "kinetic-wave",
      scrollAutoActivate: true,
      stickyMobileBar: true,
      customAccentHex: "#0ea5e9",
    });

    expect(customLightKinetic.isLight).toBe(true);
    expect(customLightKinetic.canvasHex).toBe("#f8fafc");
    expect(customLightKinetic.cardStyle).toBe("kinetic-slash");
    expect(customLightKinetic.ambientParticles).toBe("snow");
    expect(customLightKinetic.titleEffect).toBe("shimmer");
    expect(customLightKinetic.heroStyle).toBe("full-bleed");
    expect(customLightKinetic.heroBannerUrl).toBe(
      "https://images.unsplash.com/photo-1519681393784-d120267933ba",
    );
    expect(customLightKinetic.socialChipsStyle).toBe("kinetic-wave");
    expect(customLightKinetic.scrollAutoActivate).toBe(true);
    expect(customLightKinetic.stickyMobileBar).toBe(true);
  });

  it("falls back safely to clean non-kinetic defaults when FX values are omitted or invalid", () => {
    const fallback = resolveThemeTokens({
      themePreset: "obsidian-emerald",
      ambientParticles: "unknown-fx",
      titleEffect: "invalid",
      heroStyle: "bad",
      socialChipsStyle: "nope",
    });

    expect(fallback.ambientParticles).toBe("none");
    expect(fallback.titleEffect).toBe("static");
    expect(fallback.heroStyle).toBe("compact");
    expect(fallback.heroBannerUrl).toBeNull();
    expect(fallback.socialChipsStyle).toBe("default");
    expect(fallback.scrollAutoActivate).toBe(false);
    expect(fallback.stickyMobileBar).toBe(false);
  });
});
