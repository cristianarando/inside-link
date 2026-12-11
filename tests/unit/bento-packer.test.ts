import { describe, expect, it } from "vitest";
import {
  computeBentoPlan,
  hasCardVisual,
  isSpotlightEligible,
} from "@/lib/bento-packer";
import type { PublicLinkDTO } from "@/lib/types/link-dto";

function makeItem(overrides: Partial<PublicLinkDTO>): PublicLinkDTO {
  return {
    slug: "item",
    shortUrl: "https://links.cristianarando.dev/item",
    type: "DIRECT",
    title: "Item",
    description: null,
    category: "project",
    tags: [],
    icon: "link",
    isPinned: false,
    sortOrder: 10,
    hasPin: false,
    isAgeRestricted: false,
    isScheduled: false,
    startsAt: null,
    theme: null,
    coverImageUrl: null,
    coverAlt: null,
    coverFit: null,
    heroArtwork: null,
    eyebrow: null,
    layoutPreset: null,
    ...overrides,
  };
}

describe("Bento Packer & Spotlight Allocation", () => {
  it("prevents pinned DIRECT links from stealing spotlight slots from pinned HUBs", () => {
    const items = [
      makeItem({
        slug: "portfolio",
        type: "DIRECT",
        isPinned: true,
        sortOrder: 10,
      }),
      makeItem({
        slug: "resume",
        type: "DIRECT",
        isPinned: false,
        sortOrder: 20,
      }),
      makeItem({
        slug: "inside-link",
        type: "HUB",
        isPinned: true,
        coverImageUrl: "/covers/inside-link.webp",
        sortOrder: 30,
      }),
      makeItem({
        slug: "projects",
        type: "DIRECT",
        isPinned: false,
        sortOrder: 40,
      }),
      makeItem({
        slug: "onelink-saas",
        type: "HUB",
        isPinned: true,
        heroArtwork: "onelink-architecture",
        sortOrder: 50,
      }),
    ];

    expect(isSpotlightEligible(items[0]!, true)).toBe(false);
    expect(isSpotlightEligible(items[2]!, true)).toBe(true);
    expect(isSpotlightEligible(items[4]!, true)).toBe(true);

    const plan = computeBentoPlan(items, true, 2);

    expect(plan.get("portfolio")).toEqual({
      isSpotlight: false,
      colSpan: 1,
      rowSpan: 1,
      hasVisual: false,
      isCompactDirect: false,
    });
    expect(plan.get("resume")).toEqual({
      isSpotlight: false,
      colSpan: 1,
      rowSpan: 1,
      hasVisual: false,
      isCompactDirect: true,
    });
    expect(plan.get("inside-link")).toEqual({
      isSpotlight: true,
      colSpan: 2,
      rowSpan: 2,
      hasVisual: true,
      isCompactDirect: false,
    });
    expect(plan.get("onelink-saas")).toEqual({
      isSpotlight: true,
      colSpan: 2,
      rowSpan: 2,
      hasVisual: true,
      isCompactDirect: false,
    });
  });

  it("caps spotlights at maxSpotlights and disables visuals when Covers are Off or link is gated", () => {
    const gatedHub = makeItem({
      slug: "locked",
      type: "HUB",
      isPinned: true,
      hasPin: true,
      coverImageUrl: "/covers/inside-link.webp",
    });
    const scheduledHub = makeItem({
      slug: "soon",
      type: "HUB",
      isPinned: true,
      isScheduled: true,
      heroArtwork: "kerr-black-hole",
    });
    const visualHubs = [
      makeItem({
        slug: "h1",
        type: "HUB",
        isPinned: true,
        heroArtwork: "abstract-grid",
      }),
      makeItem({
        slug: "h2",
        type: "HUB",
        isPinned: true,
        heroArtwork: "abstract-nodes",
      }),
      makeItem({
        slug: "h3",
        type: "HUB",
        isPinned: true,
        heroArtwork: "abstract-orbital",
      }),
    ];

    expect(hasCardVisual(gatedHub, true)).toBe(false);
    expect(hasCardVisual(scheduledHub, true)).toBe(false);

    const planOn = computeBentoPlan(
      [gatedHub, scheduledHub, ...visualHubs],
      true,
      2,
    );
    expect(planOn.get("h1")?.isSpotlight).toBe(true);
    expect(planOn.get("h2")?.isSpotlight).toBe(true);
    expect(planOn.get("h3")?.isSpotlight).toBe(false);
    expect(planOn.get("h3")?.rowSpan).toBe(2);

    const planOff = computeBentoPlan(
      [gatedHub, scheduledHub, ...visualHubs],
      false,
      2,
    );
    for (const slot of planOff.values()) {
      expect(slot.isSpotlight).toBe(false);
      expect(slot.colSpan).toBe(1);
      expect(slot.rowSpan).toBe(1);
      expect(slot.hasVisual).toBe(false);
    }
  });
});
