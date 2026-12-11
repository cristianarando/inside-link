"use client";

import React, { useState } from "react";
import {
  ArrowUpRight,
  CalendarCheck,
  Mail,
  MessageCircle,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import {
  CONTACT_CTA_PRESETS,
  isSafeContactHref,
  type ContactCtaPreset,
  type ProWidgetsConfig,
} from "@/lib/pro-widgets";
import { cn } from "@/lib/utils";

function PresetIcon({
  preset,
  className = "h-4 w-4",
}: {
  preset: ContactCtaPreset;
  className?: string;
}) {
  switch (preset) {
    case "whatsapp":
      return <MessageCircle className={className} />;
    case "calcom":
    case "calendly":
      return <CalendarCheck className={className} />;
    case "telegram":
      return <Send className={className} />;
    case "email":
      return <Mail className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

export interface ContactCtaCardProps {
  config: ProWidgetsConfig["contactCta"];
  className?: string;
}

export function ContactCtaCard({ config, className }: ContactCtaCardProps) {
  const [dismissedFloating, setDismissedFloating] = useState(false);

  if (!config.enabled || !config.href || !isSafeContactHref(config.href)) {
    return null;
  }

  const presetMeta =
    CONTACT_CTA_PRESETS[config.preset] ?? CONTACT_CTA_PRESETS.custom;
  const isExternal =
    config.href.startsWith("http://") || config.href.startsWith("https://");

  if (config.placement === "floating") {
    if (dismissedFloating) return null;

    return (
      <aside
        aria-label="Direct contact shortcut"
        className={cn(
          "fixed bottom-4 right-4 z-40 max-w-xs sm:bottom-6 sm:right-6",
          className,
        )}
      >
        <div
          className={cn(
            "il-themed-card relative flex items-center gap-3 overflow-hidden rounded-2xl border p-3 pr-9 shadow-2xl backdrop-blur-md",
            config.pulseGlow && "ring-1 ring-[rgba(var(--il-accent-rgb),0.45)]",
          )}
        >
          <span className="il-icon-box flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[rgba(var(--il-accent-rgb),0.4)] text-[var(--il-accent)]">
            <PresetIcon preset={config.preset} />
          </span>

          <div className="min-w-0 flex-1">
            <p className="il-text-primary truncate text-xs font-semibold">
              {config.headline || presetMeta.defaultHeadline}
            </p>
            <a
              href={config.href}
              target={isExternal ? "_blank" : undefined}
              rel={isExternal ? "noopener noreferrer" : undefined}
              className="il-accent-btn mt-1.5 inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition hover:brightness-110"
            >
              <span>{config.buttonLabel || presetMeta.defaultButtonLabel}</span>
              <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>

          <button
            type="button"
            onClick={() => setDismissedFloating(true)}
            aria-label="Dismiss floating contact CTA"
            className="il-text-subtle absolute right-2 top-2 rounded-full p-1 transition hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </aside>
    );
  }

  return (
    <section
      aria-label="Direct booking and contact call to action"
      className={cn(
        "il-themed-card relative overflow-hidden rounded-2xl border p-5 sm:p-6",
        config.pulseGlow && "ring-1 ring-[rgba(var(--il-accent-rgb),0.35)]",
        className,
      )}
    >
      {config.pulseGlow ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-85"
          style={{
            background:
              "radial-gradient(ellipse 65% 85% at 100% 50%, rgba(var(--il-accent-rgb), 0.16), transparent 70%)",
          }}
        />
      ) : null}

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3.5">
          <span className="il-icon-box flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[rgba(var(--il-accent-rgb),0.4)] text-[var(--il-accent)]">
            <PresetIcon preset={config.preset} className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--il-accent-muted)]">
              {presetMeta.label} · Direct Contact
            </span>
            <h2 className="il-display-font il-text-primary mt-0.5 text-base font-semibold tracking-tight sm:text-lg">
              {config.headline || presetMeta.defaultHeadline}
            </h2>
            {config.sublabel ? (
              <p className="il-text-muted mt-1 text-xs leading-relaxed">
                {config.sublabel}
              </p>
            ) : null}
          </div>
        </div>

        <a
          href={config.href}
          target={isExternal ? "_blank" : undefined}
          rel={isExternal ? "noopener noreferrer" : undefined}
          className="il-accent-btn inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-sm transition hover:brightness-110"
        >
          <span>{config.buttonLabel || presetMeta.defaultButtonLabel}</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </section>
  );
}
