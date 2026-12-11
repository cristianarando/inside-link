"use client";

import React, { useEffect, useState } from "react";
import { STATUS_COLOR_STYLES } from "@/components/public-links/hero-header";
import type { StatusColor } from "@/lib/themes";
import { cn } from "@/lib/utils";

export interface MobileStickyBarProps {
  sentinelId: string;
  displayName: string;
  avatarUrl: string;
  canonicalHost: string;
  statusText?: string | null;
  statusColor: StatusColor;
  isLight?: boolean;
}

export function MobileStickyBar({
  sentinelId,
  displayName,
  avatarUrl,
  canonicalHost,
  statusText,
  statusColor,
  isLight = false,
}: MobileStickyBarProps) {
  const [visible, setVisible] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const sentinel = document.getElementById(sentinelId);
    if (!sentinel || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const scrolledPastHero =
          entry.boundingClientRect.top < 0 && entry.intersectionRatio <= 0.25;
        setVisible(scrolledPastHero);
      },
      { threshold: [0, 0.25, 0.5] },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [sentinelId]);

  const statusStyle =
    STATUS_COLOR_STYLES[statusColor] ?? STATUS_COLOR_STYLES.emerald;
  const effectiveAvatar =
    !imgFailed && avatarUrl.trim() ? avatarUrl : "/brand/author-avatar.png";

  return (
    <div
      aria-hidden={!visible}
      className={cn(
        "fixed inset-x-0 top-0 z-40 border-b-2 border-b-[var(--il-accent)] backdrop-blur-md transition-all duration-200 md:hidden",
        isLight
          ? "bg-white/85 text-zinc-950 shadow-sm"
          : "bg-[#09090b]/85 text-white shadow-lg",
        visible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none -translate-y-full opacity-0",
      )}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-3.5 py-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src={effectiveAvatar}
            alt=""
            width={28}
            height={28}
            onError={() => setImgFailed(true)}
            className="h-7 w-7 shrink-0 rounded-full border border-[var(--il-accent)] object-cover"
          />
          <div className="min-w-0">
            <p className="il-display-font truncate text-xs font-semibold">
              {displayName}
            </p>
            <p className="truncate font-mono text-[10px] opacity-65">
              {canonicalHost}
            </p>
          </div>
        </div>

        {statusText?.trim() ? (
          <span
            className={cn(
              "inline-flex max-w-[140px] items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium shrink-0",
              isLight ? statusStyle.lightPill : statusStyle.pill,
            )}
          >
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusStyle.dot}`}
            />
            <span className="truncate">{statusText.trim()}</span>
          </span>
        ) : null}
      </div>
    </div>
  );
}
