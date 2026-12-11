import type { PublicLinkDTO } from "@/lib/types/link-dto";

export interface BentoSlotPlan {
  isSpotlight: boolean;
  colSpan: 1 | 2;
  rowSpan: 1 | 2;
  hasVisual: boolean;
  isCompactDirect: boolean;
}

/** Returns true when a card renders a 16:9 visual cover/artwork thumbnail on the directory. */
export function hasCardVisual(
  item: PublicLinkDTO,
  showThumbnails: boolean,
  failedSlugs?: ReadonlySet<string>,
): boolean {
  if (
    !showThumbnails ||
    item.type !== "HUB" ||
    item.hasPin ||
    item.isScheduled
  ) {
    return false;
  }
  if (item.heroArtwork) return true;
  if (item.coverImageUrl && !(failedSlugs?.has(item.slug) ?? false)) {
    return true;
  }
  return false;
}

/**
 * Single source of truth for whether a link qualifies as a 2-column Bento spotlight.
 * Only pinned HUBs with active visual media qualify; pinned DIRECT links never consume spotlight slots.
 */
export function isSpotlightEligible(
  item: PublicLinkDTO,
  showThumbnails: boolean,
  failedSlugs?: ReadonlySet<string>,
): boolean {
  return (
    item.isPinned &&
    item.type === "HUB" &&
    hasCardVisual(item, showThumbnails, failedSlugs)
  );
}

/**
 * Computes deterministic grid span assignments for Bento mode so dense auto-placement
 * pairs 2-row visual HUBs cleanly beside stacked 1-row utility cards without empty top-right holes.
 */
export function computeBentoPlan(
  items: readonly PublicLinkDTO[],
  showThumbnails: boolean,
  maxSpotlights = 2,
  failedSlugs?: ReadonlySet<string>,
): Map<string, BentoSlotPlan> {
  const plan = new Map<string, BentoSlotPlan>();
  let remainingSpotlights = Math.max(0, maxSpotlights);

  for (const item of items) {
    const hasVisual = hasCardVisual(item, showThumbnails, failedSlugs);
    const eligible = isSpotlightEligible(item, showThumbnails, failedSlugs);
    const isSpotlight = eligible && remainingSpotlights > 0;
    if (isSpotlight) {
      remainingSpotlights--;
    }

    const isCompactDirect = item.type === "DIRECT" && !item.isPinned;

    plan.set(item.slug, {
      isSpotlight,
      colSpan: isSpotlight ? 2 : 1,
      rowSpan: hasVisual ? 2 : 1,
      hasVisual,
      isCompactDirect,
    });
  }

  return plan;
}
