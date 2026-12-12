"use client";

import React, { useState } from "react";
import { ArrowUpRight, Contact, Globe } from "lucide-react";
import { KineticHeroBanner } from "@/components/fx/kinetic-hero-banner";
import { KineticSocialChips } from "@/components/fx/kinetic-social-chips";
import { MobileStickyBar } from "@/components/fx/mobile-sticky-bar";
import { TypewriterTitle } from "@/components/fx/typewriter-title";
import { LinkIcon } from "@/components/ui/icons";
import { env, getCanonicalHost } from "@/lib/env";
import type { StatusColor } from "@/lib/themes";
import type { SiteSettingsDTO } from "@/lib/types/link-dto";
import { downloadVCard } from "@/lib/vcard";

export const STATUS_COLOR_STYLES: Record<
  StatusColor,
  { pill: string; lightPill: string; dot: string; ping: string }
> = {
  emerald: {
    pill: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
    lightPill: "border-emerald-600/30 bg-emerald-500/15 text-emerald-900",
    dot: "bg-emerald-400",
    ping: "bg-emerald-400",
  },
  cyan: {
    pill: "border-cyan-500/30 bg-cyan-500/10 text-cyan-200",
    lightPill: "border-cyan-600/30 bg-cyan-500/15 text-cyan-900",
    dot: "bg-cyan-400",
    ping: "bg-cyan-400",
  },
  amber: {
    pill: "border-amber-500/30 bg-amber-500/10 text-amber-200",
    lightPill: "border-amber-600/30 bg-amber-500/15 text-amber-950",
    dot: "bg-amber-400",
    ping: "bg-amber-400",
  },
  rose: {
    pill: "border-rose-500/30 bg-rose-500/10 text-rose-200",
    lightPill: "border-rose-600/30 bg-rose-500/15 text-rose-900",
    dot: "bg-rose-400",
    ping: "bg-rose-400",
  },
  violet: {
    pill: "border-violet-500/30 bg-violet-500/10 text-violet-200",
    lightPill: "border-violet-600/30 bg-violet-500/15 text-violet-900",
    dot: "bg-violet-400",
    ping: "bg-violet-400",
  },
  zinc: {
    pill: "border-zinc-700 bg-zinc-800/70 text-zinc-200",
    lightPill: "border-zinc-500/30 bg-zinc-900/10 text-zinc-900",
    dot: "bg-zinc-500",
    ping: "bg-zinc-500",
  },
};

export function isSafePublicHref(
  href: string | null | undefined,
): href is string {
  if (!href) return false;
  const trimmed = href.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === "http:" ||
      parsed.protocol === "https:" ||
      parsed.protocol === "mailto:"
    );
  } catch {
    return false;
  }
}

export function StatusPill({
  statusText,
  statusColor,
  statusHref,
  isLight = false,
}: {
  statusText: string | null;
  statusColor: StatusColor;
  statusHref: string | null;
  isLight?: boolean;
}) {
  if (!statusText?.trim()) return null;
  const styles =
    STATUS_COLOR_STYLES[statusColor] ?? STATUS_COLOR_STYLES.emerald;
  const pillClass = isLight ? styles.lightPill : styles.pill;
  const safeHref = isSafePublicHref(statusHref) ? statusHref : null;
  const isExternal = safeHref ? /^https?:\/\//i.test(safeHref) : false;

  const inner = (
    <>
      <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
        <span
          className={`absolute inline-flex h-full w-full rounded-full opacity-75 motion-safe:animate-ping ${styles.ping}`}
        />
        <span
          className={`relative inline-flex h-2 w-2 rounded-full ${styles.dot}`}
        />
      </span>
      <span className="truncate">{statusText.trim()}</span>
      {safeHref ? (
        <ArrowUpRight className="h-3 w-3 shrink-0 opacity-75" />
      ) : null}
    </>
  );

  if (safeHref) {
    return (
      <a
        href={safeHref}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
        className={`inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)] ${pillClass}`}
      >
        {inner}
      </a>
    );
  }

  return (
    <span
      className={`inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${pillClass}`}
    >
      {inner}
    </span>
  );
}

export interface HeroHeaderProps {
  siteSettings: SiteSettingsDTO;
}

export function HeroHeader({ siteSettings }: HeroHeaderProps) {
  const canonicalHost = getCanonicalHost();
  const portfolioUrl = env.NEXT_PUBLIC_PORTFOLIO_URL.replace(/\/+$/, "");
  const [avatarFailed, setAvatarFailed] = useState(false);
  const resolved = siteSettings.resolvedTheme;
  const isLight = Boolean(resolved?.isLight);
  const titleEffect = resolved?.titleEffect ?? "static";
  const heroStyle = resolved?.heroStyle ?? "compact";
  const socialChipsStyle = resolved?.socialChipsStyle ?? "default";
  const stickyMobileBar = Boolean(resolved?.stickyMobileBar);

  const avatarSrc =
    !avatarFailed && isSafePublicHref(siteSettings.avatarUrl)
      ? siteSettings.avatarUrl
      : "/brand/author-avatar.png";

  const visibleSocials = (siteSettings.socialLinks ?? []).filter((item) =>
    isSafePublicHref(item.url),
  );

  const profileDetails = (
    <>
      {siteSettings.bio ? (
        <p className="il-text-muted max-w-2xl text-xs sm:text-sm leading-relaxed">
          {siteSettings.bio}
        </p>
      ) : null}

      {visibleSocials.length > 0 ? (
        socialChipsStyle === "kinetic-static" ||
        socialChipsStyle === "kinetic-wave" ? (
          <KineticSocialChips
            socials={visibleSocials}
            mode={socialChipsStyle}
          />
        ) : (
          <div
            className="flex flex-wrap items-center gap-2 pt-0.5"
            aria-label="Verified social links"
          >
            {visibleSocials.map((social) => {
              const isExternal = /^https?:\/\//i.test(social.url);
              return (
                <a
                  key={social.id}
                  href={social.url}
                  target={isExternal ? "_blank" : undefined}
                  rel={isExternal ? "noopener noreferrer me" : undefined}
                  className="il-chip-idle inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-medium transition hover:border-[rgba(var(--il-accent-rgb),0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
                >
                  <LinkIcon
                    name={social.icon || social.platform}
                    className="h-3.5 w-3.5 text-[var(--il-accent-muted)]"
                  />
                  <span>{social.label}</span>
                </a>
              );
            })}
          </div>
        )
      ) : null}
    </>
  );
  const portfolioLink = (
    <a
      href={portfolioUrl}
      target="_blank"
      rel="noopener noreferrer me"
      className="il-chip-idle inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl border px-2.5 py-1 text-xs font-medium shadow-xs transition hover:border-[rgba(var(--il-accent-rgb),0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
    >
      <Globe className="h-4 w-4 text-[var(--il-accent-muted)]" />
      Main Portfolio
      <ArrowUpRight className="il-text-muted h-3.5 w-3.5" />
    </a>
  );
  const vcardButton = siteSettings.vcardEnabled ? (
    <button
      type="button"
      onClick={() =>
        downloadVCard(
          siteSettings,
          typeof window !== "undefined" ? window.location.origin : portfolioUrl,
        )
      }
      className="il-chip-idle inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 self-start rounded-xl border px-2.5 py-1 text-xs font-medium shadow-xs transition hover:border-[rgba(var(--il-accent-rgb),0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]"
      aria-label="Save contact card (.vcf)"
    >
      <Contact className="h-3.5 w-3.5 text-[var(--il-accent-muted)]" />
      Save Contact
    </button>
  ) : null;
  const headerActions = (
    <div className="flex flex-wrap items-center gap-2">
      {portfolioLink}
      {vcardButton}
    </div>
  );
  return (
    <>
      {stickyMobileBar ? (
        <MobileStickyBar
          sentinelId="il-public-hero"
          displayName={siteSettings.displayName}
          avatarUrl={avatarSrc}
          canonicalHost={canonicalHost}
          statusText={siteSettings.statusText}
          statusColor={siteSettings.statusColor}
          isLight={isLight}
        />
      ) : null}

      <header
        id="il-public-hero"
        className="il-hero-surface relative mb-4 sm:mb-7 overflow-hidden rounded-3xl border p-3.5 sm:p-8 lg:p-9"
      >
        {heroStyle === "full-bleed" && resolved ? (
          <KineticHeroBanner
            heroBannerUrl={resolved.heroBannerUrl}
            displayName={siteSettings.displayName}
            canvasHex={resolved.cardHex}
            accentRgb={resolved.accentRgb}
            ambientRgb={resolved.ambientRgb}
            className="-mx-3.5 -mt-3.5 mb-4 sm:-mx-8 sm:-mt-8 sm:mb-6 lg:-mx-9 lg:-mt-9"
          />
        ) : null}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(var(--il-accent-rgb), calc(var(--il-glow-alpha) * 1.15)), transparent 70%)",
          }}
        />

        <div className="relative flex flex-col justify-between gap-2 sm:gap-6 md:flex-row md:items-start">
          <div className="flex min-w-0 flex-row gap-3 sm:gap-5 sm:items-start">
            <img
              src={avatarSrc}
              alt={siteSettings.displayName || "Profile avatar"}
              width={76}
              height={76}
              onError={() => setAvatarFailed(true)}
              className="il-icon-box h-10 w-10 shrink-0 rounded-2xl border object-cover shadow-xl ring-1 ring-[rgba(var(--il-accent-rgb),0.25)] sm:h-[76px] sm:w-[76px]"
            />

            <div className="min-w-0 space-y-1.5 sm:space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.09em] text-[var(--il-accent-muted)]">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[var(--il-accent)] shadow-[0_0_8px_rgba(var(--il-accent-rgb),0.8)]"
                    aria-hidden="true"
                  />
                  {canonicalHost}
                </span>
                <StatusPill
                  statusText={siteSettings.statusText}
                  statusColor={siteSettings.statusColor}
                  statusHref={siteSettings.statusHref}
                  isLight={isLight}
                />
              </div>

              <div>
                <TypewriterTitle
                  text={siteSettings.displayName}
                  effect={titleEffect}
                  as="h1"
                  className="il-display-font il-text-primary text-xl font-semibold tracking-tight sm:text-3xl"
                />
                <p className="mt-1 text-sm font-medium text-[var(--il-accent-muted)] sm:text-[15px]">
                  {siteSettings.headline}
                </p>
              </div>

              <div className="hidden space-y-3 sm:block">{profileDetails}</div>
              <details className="il-text-muted space-y-2 text-xs sm:hidden">
                <summary className="cursor-pointer py-1">
                  Profile and socials
                </summary>
                {profileDetails}
                {headerActions}
              </details>
            </div>
          </div>

          <div className="hidden sm:block">{headerActions}</div>
        </div>
      </header>
    </>
  );
}
