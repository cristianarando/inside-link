"use client";

import React from "react";
import {
  HUB_HERO_ARTWORK_IDS,
  type HubHeroArtworkId,
} from "@/lib/hub-appearance";
import { renderHeroArtworkSvg } from "./hero-artworks";

function isValidArtworkId(value: string): value is HubHeroArtworkId {
  return (HUB_HERO_ARTWORK_IDS as readonly string[]).includes(value);
}

export function HeroArtworkThumb({
  artworkId,
  uid,
  slice = false,
  className = "",
}: {
  artworkId: HubHeroArtworkId;
  uid: string;
  slice?: boolean;
  className?: string;
}) {
  if (!isValidArtworkId(artworkId)) return null;
  const svgMarkup = renderHeroArtworkSvg(artworkId, {
    compact: true,
    animated: false,
    slice,
    uid: `thumb-${uid}`,
  });

  return (
    <div
      className={`h-full w-full overflow-hidden bg-[#05060a] [&>svg]:h-full [&>svg]:w-full [&>svg]:transition-transform [&>svg]:duration-500 group-hover:[&>svg]:scale-[1.02] ${className}`}
      dangerouslySetInnerHTML={{ __html: svgMarkup }}
    />
  );
}
