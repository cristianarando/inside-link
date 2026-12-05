import { describe, expect, it } from "vitest";
import {
  classifyEditorialImageOrigin,
  getCoverAspectCssValue,
  getCoverPositionCssValue,
  HUB_LAYOUT_PRESET_IDS,
  HubAppearanceSchema,
  isHubSectionVisible,
  normalizeHubAppearance,
  partitionHubBlocks,
  resolveEffectiveHeroComposition,
  resolveHubLayout,
  resolveHubPreset,
  validateEditorialImageUrl,
} from "@/lib/hub-appearance";
import { HubLinkItemSchema } from "@/lib/validations/link.schema";

describe("HubAppearance & Editorial Image Validation", () => {
  it("accepts safe local /covers/ paths (including SVG artworks) and credential-free HTTPS raster URLs", () => {
    expect(
      validateEditorialImageUrl("/covers/kerr-spacetime-workstation.webp"),
    ).toBeNull();
    expect(
      validateEditorialImageUrl("/covers/kerr-custom-vector.svg"),
    ).toBeNull();
    expect(
      validateEditorialImageUrl(
        "https://cdn.example.com/images/preview-card.png",
      ),
    ).toBeNull();
    expect(
      classifyEditorialImageOrigin("/covers/kerr-spacetime-workstation.webp"),
    ).toBe("local");
    expect(
      classifyEditorialImageOrigin("https://cristianarando.dev/shot.webp"),
    ).toBe("first-party");
    expect(
      classifyEditorialImageOrigin("https://images.otherdomain.com/card.webp"),
    ).toBe("third-party");
  });

  it("rejects dangerous schemes, credentials, SVGs, traversal paths, and Astro /src/assets/ paths", () => {
    const invalidUrls = [
      "/src/assets/images/projects/kerr-spacetime-workstation.webp",
      "src/assets/images/projects/onelink.webp",
      "javascript:alert(1)",
      "data:image/png;base64,iVBORw0KGgo=",
      "file:///etc/passwd",
      "blob:https://links.cristianarando.dev/123",
      "http://insecure.example.com/cover.webp",
      "https://user:pass@cdn.example.com/cover.webp",
      "https://cdn.example.com/vector.svg",
      "/covers/../secret.webp",
      "/covers/bad.webp?token=123",
      "/unknown-dir/photo.webp",
    ];

    for (const url of invalidUrls) {
      expect(validateEditorialImageUrl(url)).not.toBeNull();
      expect(
        HubAppearanceSchema.safeParse({ coverImageUrl: url }).success,
      ).toBe(false);
    }
  });

  it("resolves showcase vs classic layouts and aspect ratios deterministically", () => {
    expect(resolveHubLayout(null)).toBe("classic");
    expect(resolveHubLayout({ coverImageUrl: "/covers/kerr.webp" })).toBe(
      "showcase",
    );
    expect(resolveHubLayout({ eyebrow: "RESEARCH NOTE" })).toBe("showcase");
    expect(
      resolveHubLayout({
        coverImageUrl: "/covers/kerr.webp",
        layout: "classic",
      }),
    ).toBe("classic");
    expect(getCoverAspectCssValue("2:1")).toBe("2 / 1");
    expect(getCoverAspectCssValue("3:2")).toBe("3 / 2");
    expect(getCoverAspectCssValue(undefined)).toBe("16 / 9");
    expect(normalizeHubAppearance({})).toBeNull();
  });

  it("validates image HUB blocks with required imageUrl + imageAlt and optional destination url", () => {
    const validPassive = HubLinkItemSchema.safeParse({
      id: "dictation-shot",
      kind: "image",
      label: "Dictation Workspace",
      imageUrl: "/covers/fluenttube-dictation.webp",
      imageAlt: "FluentTube sentence dictation screen",
      caption: "Offline Whisper transcription workflow",
      imageFit: "cover",
    });
    expect(validPassive.success).toBe(true);

    const missingAlt = HubLinkItemSchema.safeParse({
      id: "broken-shot",
      kind: "image",
      label: "Dictation",
      imageUrl: "/covers/fluenttube-dictation.webp",
      imageAlt: "",
    });
    expect(missingAlt.success).toBe(false);
  });

  it("groups adjacent image blocks into gallery segments without affecting single images or buttons", () => {
    const segments = partitionHubBlocks([
      { kind: "button" },
      { kind: "image" },
      { kind: "image" },
      { kind: "github-repo" },
      { kind: "image" },
    ]);

    expect(segments.map((s) => s.type)).toEqual([
      "single",
      "gallery",
      "single",
      "single",
    ]);
  });

  it("validates 7 layout presets, hero compositions, bespoke artwork enums, tech cards, gallery, and visibility rules", () => {
    expect(HUB_LAYOUT_PRESET_IDS).toEqual([
      "cinematic",
      "scientific-research",
      "saas-product",
      "developer-infrastructure",
      "editorial",
      "minimal",
      "professional",
    ]);

    expect(resolveHubPreset(null, "project").id).toBe("minimal");
    expect(resolveHubPreset(null, "research").id).toBe("scientific-research");
    expect(resolveHubPreset({ coverImageUrl: "/covers/kerr.webp" }).id).toBe(
      "editorial",
    );
    expect(
      resolveHubPreset({ layoutPreset: "developer-infrastructure" }).id,
    ).toBe("developer-infrastructure");

    const saasPreset = resolveHubPreset({ layoutPreset: "saas-product" });
    expect(
      resolveEffectiveHeroComposition(
        { heroArtwork: "onelink-architecture" },
        saasPreset,
      ),
    ).toBe("split");
    expect(resolveEffectiveHeroComposition(null, saasPreset)).toBe("minimal");
    expect(isHubSectionVisible(undefined, "hero")).toBe(true);
    expect(isHubSectionVisible(undefined, "repo")).toBe(true);
    expect(isHubSectionVisible(undefined, "footer")).toBe(true);
    expect(isHubSectionVisible(undefined, "techStack")).toBe(false);
    expect(isHubSectionVisible(undefined, "gallery")).toBe(false);
    expect(isHubSectionVisible(undefined, "tags")).toBe(false);
    expect(
      isHubSectionVisible({ techStack: true, gallery: true }, "techStack"),
    ).toBe(true);
    expect(
      isHubSectionVisible({ techStack: true, gallery: true }, "gallery"),
    ).toBe(true);
    expect(getCoverAspectCssValue("21:9")).toBe("21 / 9");
    expect(getCoverAspectCssValue("4:3")).toBe("4 / 3");
    expect(getCoverPositionCssValue("top")).toBe("50% 15%");

    const parsed = HubAppearanceSchema.safeParse({
      layoutPreset: "scientific-research",
      heroComposition: "conceptual",
      heroArtwork: "crowdsafe-evacuation",
      secondaryAccentHex: "#F59E0B",
      backgroundStyle: "grid",
      overlayGradient: "subtle",
      coverPosition: "top",
      heroAnimated: true,
      techStack: [
        { name: "Python", role: "Numerical computation", icon: "terminal" },
        { name: "NumPy", role: "Vectorized force math", icon: "cpu" },
      ],
      gallery: [
        {
          id: "studio",
          imageUrl: "/covers/crowdsafe-physics.webp",
          imageAlt: "CrowdSafe live evacuation scenario view",
          label: "Studio Workspace",
          fit: "cover",
          aspectRatio: "16:9",
        },
      ],
      sectionVisibility: {
        hero: true,
        repo: true,
        techStack: true,
        gallery: false,
        tags: false,
      },
    });
    expect(parsed.success).toBe(true);
    const normalized = normalizeHubAppearance(parsed.data!);
    expect(normalized?.secondaryAccentHex).toBe("#f59e0b");
    expect(normalized?.techStack).toHaveLength(2);
    expect(normalized?.gallery).toHaveLength(1);
    expect(normalized?.sectionVisibility?.gallery).toBe(false);

    // Invalid artwork enum must be rejected cleanly
    expect(
      HubAppearanceSchema.safeParse({ heroArtwork: "<svg>xss</svg>" }).success,
    ).toBe(false);
  });

  it("normalizes optional custom techStackTitle and galleryTitle", () => {
    const parsed = HubAppearanceSchema.safeParse({
      techStackTitle: "  Tracklist & Credits  ",
      galleryTitle: "   ",
    });
    expect(parsed.success).toBe(true);
    const normalized = normalizeHubAppearance(parsed.data!);
    expect(normalized?.techStackTitle).toBe("Tracklist & Credits");
    expect(normalized?.galleryTitle).toBeUndefined();

    expect(
      HubAppearanceSchema.safeParse({ techStackTitle: "x".repeat(61) }).success,
    ).toBe(false);
  });
});
