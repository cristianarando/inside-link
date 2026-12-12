"use client";

import React, { useState } from "react";
import {
  ArrowUpRight,
  Check,
  Copy,
  Lock,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { LinkIcon } from "@/components/ui/icons";
import { TEASER_TINT_PALETTES, type TeaserTint } from "@/lib/pro-widgets";
import type { PublicLinkDTO } from "@/lib/types/link-dto";
import { cn } from "@/lib/utils";

export interface BlurredGatedTeaserProps {
  item: PublicLinkDTO;
  isCopied: boolean;
  isKinetic?: boolean;
  tint?: TeaserTint;
  cardAccentStyle?: React.CSSProperties;
  onCopy: (e: React.MouseEvent<HTMLButtonElement>, item: PublicLinkDTO) => void;
  className?: string;
}

export function BlurredGatedTeaser({
  item,
  isCopied,
  isKinetic = false,
  tint = "accent",
  cardAccentStyle,
  onCopy,
  className = "",
}: BlurredGatedTeaserProps) {
  const [showModal, setShowModal] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const isAgeOnly = item.isAgeRestricted && !item.hasPin;
  const palette = TEASER_TINT_PALETTES[tint] ?? TEASER_TINT_PALETTES.accent;
  const hasCustomTint = tint !== "accent";

  return (
    <>
      <article
        style={cardAccentStyle}
        className={cn(
          "il-themed-card group relative flex min-w-0 flex-col justify-between overflow-hidden border p-4 transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
          isKinetic
            ? "rounded-sm border-l-[3px] border-l-[var(--il-accent)]"
            : "rounded-2xl",
          className,
        )}
      >
        {/* Blurred chromatic backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {item.coverImageUrl && !imgFailed ? (
            <img
              src={item.coverImageUrl}
              alt=""
              loading="lazy"
              referrerPolicy={
                item.coverImageUrl.startsWith("https://")
                  ? "no-referrer"
                  : undefined
              }
              onError={() => setImgFailed(true)}
              className="h-full w-full scale-110 object-cover opacity-55 blur-[14px]"
            />
          ) : (
            <div
              className="h-full w-full scale-110 blur-[14px]"
              style={{
                backgroundImage: `radial-gradient(ellipse 75% 75% at 25% 25%, ${palette.radialPrimary}, transparent 65%), radial-gradient(ellipse 70% 70% at 80% 80%, ${palette.radialSecondary}, transparent 65%)`,
              }}
            />
          )}
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: palette.linearOverlay,
            }}
          />
        </div>

        <a className="directory-card-link" href={`/${item.slug}`}>
          <span className="sr-only">Unlock {item.title}</span>
        </a>

        <div className="relative z-2 flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              style={
                hasCustomTint
                  ? {
                      borderColor: palette.swatchHex,
                      color: palette.swatchHex,
                    }
                  : undefined
              }
              className="il-icon-box flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[rgba(var(--il-accent-rgb),0.45)] text-[var(--il-accent)]"
            >
              <LinkIcon name={item.icon} className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                {item.hasPin ? (
                  <span className="inline-flex items-center gap-1 rounded-sm border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-200">
                    <Lock className="h-2.5 w-2.5" />
                    PIN Vault
                  </span>
                ) : null}
                {item.isAgeRestricted ? (
                  <span className="inline-flex items-center gap-1 rounded-sm border border-rose-400/40 bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-rose-200">
                    <ShieldAlert className="h-2.5 w-2.5" />
                    18+
                  </span>
                ) : null}
              </div>
              <h3 className="mt-1 truncate text-sm font-semibold text-white">
                {item.title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => onCopy(e, item)}
            aria-label={`Copy short link for ${item.title}`}
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-black/50 text-zinc-200 transition hover:border-[var(--il-accent)] hover:text-white"
          >
            {isCopied ? (
              <Check className="h-3.5 w-3.5 text-[var(--il-accent)]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        <p className="relative z-2 mt-2.5 line-clamp-2 text-xs text-zinc-200/85">
          {item.description?.trim() ||
            (isAgeOnly
              ? "Mature content requiring 18+ age verification before proceeding."
              : "Protected destination guarded behind an encrypted PIN vault.")}
        </p>

        <div className="relative z-2 mt-3.5 flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-zinc-300">
            /{item.slug}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setShowModal(true);
            }}
            style={isKinetic ? { transform: "skewX(-6deg)" } : undefined}
            className="il-accent-btn inline-flex cursor-pointer items-center gap-1.5 rounded-sm px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider shadow-sm transition hover:brightness-110"
          >
            <span
              className="inline-flex items-center gap-1"
              style={isKinetic ? { transform: "skewX(6deg)" } : undefined}
            >
              {isAgeOnly ? (
                <ShieldAlert className="h-3 w-3" />
              ) : (
                <Lock className="h-3 w-3" />
              )}
              {isAgeOnly ? "Verify 18+" : "Unlock"}
            </span>
          </button>
        </div>
      </article>

      {showModal ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`teaser-modal-${item.slug}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        >
          <div className="relative w-full max-w-sm rounded-sm border border-[var(--il-accent)] bg-[#0c0c10] p-6 text-white shadow-2xl">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              aria-label="Close teaser dialog"
              className="absolute right-3 top-3 cursor-pointer rounded-sm p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-sm border border-[rgba(var(--il-accent-rgb),0.55)] bg-[rgba(var(--il-accent-rgb),0.15)] text-[var(--il-accent)]">
              <ShieldCheck className="h-5 w-5" />
            </div>

            <div className="text-center">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[var(--il-accent-muted)]">
                {isAgeOnly
                  ? "Age Verification Required (18+)"
                  : item.isAgeRestricted
                    ? "PIN & 18+ Protected Resource"
                    : "PIN Protected Resource"}
              </p>
              <h4
                id={`teaser-modal-${item.slug}`}
                className="il-display-font mt-1 text-lg font-semibold text-white"
              >
                {item.title}
              </h4>
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                {item.description?.trim() ||
                  (isAgeOnly
                    ? "Confirm you are 18 or older to proceed to this destination."
                    : "Continue to verify your passphrase or PIN code and unlock access.")}
              </p>
            </div>

            <div className="mt-5 flex flex-col gap-2">
              <a
                href={`/${item.slug}`}
                style={{ transform: "skewX(-6deg)" }}
                className="il-accent-btn flex w-full items-center justify-center gap-1.5 rounded-sm px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition hover:brightness-110"
              >
                <span
                  className="inline-flex items-center gap-1.5"
                  style={{ transform: "skewX(6deg)" }}
                >
                  Continue to Unlock
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </a>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="w-full cursor-pointer rounded-sm border border-white/10 bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
