"use client";

import React, { useState } from "react";
import { isSafeWallpaperUrl } from "@/lib/hub-treatments";
import { cn } from "@/lib/utils";

export interface KineticHeroBannerProps {
  heroBannerUrl: string | null;
  displayName: string;
  canvasHex: string;
  accentRgb: string;
  ambientRgb: string;
  compactPreview?: boolean;
  className?: string;
}

export function KineticHeroBanner({
  heroBannerUrl,
  displayName,
  canvasHex,
  accentRgb,
  ambientRgb,
  compactPreview = false,
  className = "",
}: KineticHeroBannerProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeBanner = isSafeWallpaperUrl(heroBannerUrl) ? heroBannerUrl : null;
  const showImage = Boolean(safeBanner && !imgFailed);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative w-full overflow-hidden",
        compactPreview
          ? "h-24 rounded-t-xl"
          : "h-[min(36vh,18rem)] sm:h-[min(44vh,22rem)]",
        className,
      )}
      style={{
        backgroundColor: canvasHex,
      }}
    >
      {showImage && safeBanner ? (
        <img
          src={safeBanner}
          alt={`${displayName} banner backdrop`}
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-center opacity-85"
        />
      ) : (
        <div
          className="h-full w-full"
          style={{
            backgroundImage: `radial-gradient(ellipse 75% 85% at 22% 28%, rgba(${accentRgb}, 0.34), transparent 70%), radial-gradient(ellipse 70% 80% at 82% 22%, rgba(${ambientRgb}, 0.28), transparent 68%), linear-gradient(135deg, rgba(${accentRgb}, 0.14) 0%, transparent 65%)`,
          }}
        />
      )}

      {/* Subtle architectural scanline sheen */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.04) 4px)",
        }}
      />

      {/* Smooth 55% bottom fade into page canvas */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%]"
        style={{
          backgroundImage: `linear-gradient(180deg, transparent 0%, ${canvasHex} 92%)`,
        }}
      />
    </div>
  );
}
