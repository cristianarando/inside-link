"use client";

import React, { useState } from "react";
import {
  Activity,
  ArrowUpRight,
  Clock,
  Layers,
  Lock,
  MessageCircle,
  Monitor,
  Music,
  Pin,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { AmbientParticlesCanvas } from "@/components/fx/ambient-particles-canvas";
import { KineticHeroBanner } from "@/components/fx/kinetic-hero-banner";
import { KineticSocialChips } from "@/components/fx/kinetic-social-chips";
import { TypewriterTitle } from "@/components/fx/typewriter-title";
import { HeroArtworkThumb } from "@/components/hub/hero-artwork-thumb";
import { STATUS_COLOR_STYLES } from "@/components/public-links/hero-header";
import { LinkIcon } from "@/components/ui/icons";
import { buildDirectoryBackgroundLayers } from "@/lib/hub-treatments";
import type { ProWidgetsConfig } from "@/lib/pro-widgets";
import {
  themeTokensToCssVars,
  type DirectoryLayout,
  type ResolvedThemeTokens,
  type StatusColor,
} from "@/lib/themes";
import type { SocialLinkItem } from "@/lib/types/link-dto";
import { cn } from "@/lib/utils";

export interface LiveMiniPreviewProps {
  displayName: string;
  headline: string;
  bio: string;
  avatarUrl: string;
  statusText: string;
  statusColor: StatusColor;
  directoryLayout: DirectoryLayout;
  socialLinks: SocialLinkItem[];
  proWidgets?: ProWidgetsConfig;
  tokens: ResolvedThemeTokens;
}

export function LiveMiniPreview({
  displayName,
  headline,
  bio,
  avatarUrl,
  statusText,
  statusColor,
  directoryLayout,
  socialLinks,
  proWidgets,
  tokens,
}: LiveMiniPreviewProps) {
  const [viewport, setViewport] = useState<"mobile" | "desktop" | "hub">(
    "desktop",
  );

  const statusStyle =
    STATUS_COLOR_STYLES[statusColor] ?? STATUS_COLOR_STYLES.emerald;
  const bgLayers = buildDirectoryBackgroundLayers(tokens);
  const cssVars = themeTokensToCssVars(tokens);
  const surfaceMode = tokens.isLight ? "light" : "dark";

  const cardSurfaceStyle: React.CSSProperties =
    tokens.cardStyle === "neo-brutalist"
      ? {
          backgroundColor: tokens.cardHex,
          borderWidth: "2px",
          borderStyle: "solid",
          borderColor: tokens.isLight
            ? "#09090b"
            : `rgba(${tokens.accentRgb}, 0.72)`,
          boxShadow: tokens.isLight
            ? "4px 4px 0 #09090b"
            : `4px 4px 0 rgba(${tokens.accentRgb}, 0.35)`,
        }
      : tokens.cardStyle === "minimal"
        ? {
            backgroundColor: `color-mix(in srgb, ${tokens.isLight ? tokens.cardHex : tokens.canvasHex} 76%, transparent)`,
            borderColor: tokens.borderHex,
          }
        : tokens.cardStyle === "bordered"
          ? {
              backgroundColor: tokens.cardHex,
              borderColor: `rgba(${tokens.accentRgb}, 0.38)`,
            }
          : {
              backgroundColor: `color-mix(in srgb, ${tokens.cardHex} 88%, transparent)`,
              borderColor: tokens.borderHex,
              backdropFilter: "blur(12px)",
            };

  return (
    <div className="rounded-2xl border border-zinc-800/90 bg-[var(--il-card)] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Unified Live Preview
          </p>
          <p className="text-[11px] text-zinc-500">
            {directoryLayout} · {tokens.cardStyle} · {tokens.backgroundStyle}
          </p>
        </div>

        <div
          className="inline-flex rounded-lg border border-zinc-800 bg-[var(--il-canvas)] p-0.5 text-[10px] font-medium"
          role="group"
          aria-label="Preview viewport"
        >
          {(
            [
              {
                id: "mobile",
                label: "Mobile",
                icon: <Smartphone className="h-3 w-3" />,
              },
              {
                id: "desktop",
                label: "Desktop",
                icon: <Monitor className="h-3 w-3" />,
              },
              {
                id: "hub",
                label: "HUB",
                icon: <Layers className="h-3 w-3" />,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewport(tab.id)}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 transition",
                viewport === tab.id
                  ? "bg-[var(--il-elevated)] text-white"
                  : "text-zinc-400 hover:text-zinc-200",
              )}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div
        data-surface-mode={surfaceMode}
        data-card-style={tokens.cardStyle}
        data-bg-style={tokens.backgroundStyle}
        className="relative overflow-hidden rounded-xl border border-zinc-800/80 p-4"
        style={
          {
            ...cssVars,
            ...bgLayers.surfaceStyle,
            fontFamily: tokens.bodyFontStack,
            color: tokens.foregroundHex,
          } as React.CSSProperties
        }
      >
        {bgLayers.wallpaperStyle ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0"
            style={bgLayers.wallpaperStyle}
          />
        ) : null}
        {bgLayers.scrimStyle ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0"
            style={bgLayers.scrimStyle}
          />
        ) : null}
        {tokens.ambientParticles !== "none" ? (
          <AmbientParticlesCanvas
            previewContained
            mode={tokens.ambientParticles}
            accentRgb={tokens.accentRgb}
            accentHex={tokens.accentHex}
            isLight={tokens.isLight}
          />
        ) : null}

        {viewport === "hub" ? (
          <div
            className="relative z-10 mx-auto max-w-[320px] rounded-xl border p-3.5"
            style={cardSurfaceStyle}
          >
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg border border-white/10 bg-[#05060a]">
              <HeroArtworkThumb
                artworkId="insidelink-network"
                uid="studio-hub-preview"
              />
            </div>
            <p
              className="mt-2.5 font-mono text-[9px] uppercase tracking-wider"
              style={{ color: tokens.accentMutedHex }}
            >
              Interactive HUB · {tokens.fontPair}
            </p>
            <h3
              className="mt-1 text-sm font-semibold"
              style={{
                color: tokens.foregroundHex,
                fontFamily: tokens.displayFontStack,
              }}
            >
              InsideLink v3 Micro-Landing
            </h3>
            <p
              className="mt-1 line-clamp-2 text-[11px]"
              style={{ color: tokens.mutedForegroundHex }}
            >
              Reactive SVG telemetry synced directly with your accent &amp;
              ambient palette.
            </p>
            <div className="mt-3 flex gap-2">
              <span
                className="flex-1 rounded-lg px-2.5 py-1.5 text-center text-[10px] font-semibold"
                style={{
                  backgroundColor: tokens.accentHex,
                  color: tokens.accentTextHex,
                }}
              >
                Open Repository →
              </span>
              <span
                className="rounded-lg border px-2.5 py-1.5 text-[10px]"
                style={{
                  borderColor: tokens.borderHex,
                  color: tokens.foregroundHex,
                }}
              >
                Live Demo
              </span>
            </div>
          </div>
        ) : (
          <div
            className={cn(
              "relative z-10",
              viewport === "mobile" &&
                "mx-auto max-w-[270px] rounded-[26px] border-2 p-2.5 shadow-xl",
            )}
            style={
              viewport === "mobile"
                ? {
                    borderColor: tokens.borderHex,
                    backgroundColor: `color-mix(in srgb, ${tokens.canvasHex} 65%, transparent)`,
                  }
                : undefined
            }
          >
            {/* Sticky Mobile Frosted Bar Preview */}
            {viewport === "mobile" && tokens.stickyMobileBar ? (
              <div
                className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border-b-2 px-2.5 py-1.5 backdrop-blur-md"
                style={{
                  borderBottomColor: tokens.accentHex,
                  backgroundColor: `color-mix(in srgb, ${tokens.canvasHex} 82%, transparent)`,
                }}
              >
                <span className="truncate text-[10px] font-semibold">
                  {displayName.trim() || "Your Name"}
                </span>
                <span
                  className="rounded-full px-1.5 py-0.5 font-mono text-[8px] uppercase"
                  style={{
                    backgroundColor: `rgba(${tokens.accentRgb}, 0.16)`,
                    color: tokens.accentMutedHex,
                  }}
                >
                  Sticky
                </span>
              </div>
            ) : null}

            {/* Mini Hero */}
            <div
              className="overflow-hidden rounded-xl border p-3.5"
              style={cardSurfaceStyle}
            >
              {tokens.heroStyle === "full-bleed" ? (
                <KineticHeroBanner
                  compactPreview
                  heroBannerUrl={tokens.heroBannerUrl}
                  displayName={displayName.trim() || "Your Name"}
                  canvasHex={tokens.cardHex}
                  accentRgb={tokens.accentRgb}
                  ambientRgb={tokens.ambientRgb}
                  className="-mx-3.5 -mt-3.5 mb-2.5"
                />
              ) : null}
              <div className="flex items-start gap-3">
                <img
                  src={avatarUrl || "/brand/author-avatar.png"}
                  alt={displayName || "Preview avatar"}
                  width={40}
                  height={40}
                  onError={(e) => {
                    const img = e.currentTarget as HTMLImageElement;
                    if (img.dataset.fallbackApplied === "1") return;
                    img.dataset.fallbackApplied = "1";
                    img.src = "/brand/author-avatar.png";
                  }}
                  className="h-10 w-10 shrink-0 rounded-xl border object-cover"
                  style={{ borderColor: `rgba(${tokens.accentRgb}, 0.4)` }}
                />
                <div className="min-w-0 flex-1 space-y-1">
                  {statusText.trim() ? (
                    <span
                      className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                        tokens.isLight
                          ? statusStyle.lightPill
                          : statusStyle.pill
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusStyle.dot}`}
                      />
                      <span className="truncate">{statusText.trim()}</span>
                    </span>
                  ) : null}
                  <TypewriterTitle
                    text={displayName.trim() || "Your Name"}
                    effect={tokens.titleEffect}
                    as="p"
                    className="truncate text-sm font-semibold"
                  />
                  <p
                    className="truncate text-[11px] font-medium"
                    style={{ color: tokens.accentMutedHex }}
                  >
                    {headline.trim() || "Links & Projects"}
                  </p>
                </div>
              </div>
              {bio.trim() ? (
                <p
                  className="mt-2 line-clamp-2 text-[11px] leading-relaxed"
                  style={{ color: tokens.mutedForegroundHex }}
                >
                  {bio.trim()}
                </p>
              ) : null}

              {socialLinks.length > 0 ? (
                tokens.socialChipsStyle === "kinetic-static" ||
                tokens.socialChipsStyle === "kinetic-wave" ? (
                  <KineticSocialChips
                    compact
                    socials={socialLinks.slice(0, 4)}
                    mode={tokens.socialChipsStyle}
                    className="mt-2.5"
                  />
                ) : (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {socialLinks.slice(0, 4).map((item) => (
                      <span
                        key={item.id}
                        className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px]"
                        style={{
                          backgroundColor: tokens.elevatedHex,
                          borderColor: tokens.borderHex,
                          color: tokens.foregroundHex,
                        }}
                      >
                        <span style={{ color: tokens.accentMutedHex }}>
                          <LinkIcon
                            name={item.icon || item.platform}
                            className="h-2.5 w-2.5"
                          />
                        </span>
                        {item.label}
                      </span>
                    ))}
                  </div>
                )
              ) : null}
            </div>

            {/* Mini Category Pill Preview */}
            <div className="mt-3 flex items-center gap-1.5">
              <span
                className="rounded-lg px-2.5 py-1 text-[10px] font-semibold"
                style={{
                  backgroundColor: tokens.accentHex,
                  color: tokens.accentTextHex,
                }}
              >
                All
              </span>
              <span
                className="rounded-lg border px-2.5 py-1 text-[10px]"
                style={{
                  backgroundColor: tokens.cardHex,
                  borderColor: tokens.borderHex,
                  color: tokens.mutedForegroundHex,
                }}
              >
                Projects
              </span>
              <span
                className="rounded-lg border px-2.5 py-1 text-[10px]"
                style={{
                  backgroundColor: tokens.cardHex,
                  borderColor: tokens.borderHex,
                  color: tokens.mutedForegroundHex,
                }}
              >
                Resources
              </span>
            </div>

            {/* Mini Cards Layout */}
            {directoryLayout === "grouped" ? (
              <div className="mt-3 space-y-2.5">
                <div>
                  <p
                    className="mb-1 text-[9px] font-semibold uppercase tracking-wider"
                    style={{
                      color: tokens.mutedForegroundHex,
                      fontFamily: tokens.displayFontStack,
                    }}
                  >
                    Professional
                  </p>
                  <div
                    className="rounded-xl border p-2.5"
                    style={{
                      ...cardSurfaceStyle,
                      borderColor: `rgba(${tokens.accentRgb}, 0.35)`,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="truncate text-[11px] font-semibold"
                        style={{ color: tokens.foregroundHex }}
                      >
                        InsideLink v3 Studio
                      </span>
                      <ArrowUpRight
                        className="h-3 w-3 shrink-0"
                        style={{ color: tokens.accentMutedHex }}
                      />
                    </div>
                    <p
                      className="mt-0.5 truncate text-[10px]"
                      style={{ color: tokens.mutedForegroundHex }}
                    >
                      Featured engineering directory &amp; smart edge router
                    </p>
                  </div>
                </div>
                <div>
                  <p
                    className="mb-1 text-[9px] font-semibold uppercase tracking-wider"
                    style={{
                      color: tokens.mutedForegroundHex,
                      fontFamily: tokens.displayFontStack,
                    }}
                  >
                    Projects &amp; Research
                  </p>
                  <div
                    className={cn(
                      "gap-2",
                      viewport === "mobile"
                        ? "flex flex-col"
                        : "grid grid-cols-2",
                    )}
                  >
                    <div
                      className="rounded-xl border p-2"
                      style={cardSurfaceStyle}
                    >
                      <span
                        className="truncate text-[10px] font-semibold"
                        style={{ color: tokens.foregroundHex }}
                      >
                        Open Source Hub
                      </span>
                      <p
                        className="mt-0.5 font-mono text-[9px]"
                        style={{ color: tokens.mutedForegroundHex }}
                      >
                        /oss
                      </p>
                    </div>
                    <div
                      className="rounded-xl border p-2"
                      style={cardSurfaceStyle}
                    >
                      <span
                        className="truncate text-[10px] font-semibold"
                        style={{ color: tokens.foregroundHex }}
                      >
                        v3 Release Notes
                      </span>
                      <span
                        className="mt-0.5 inline-flex items-center gap-1 text-[9px]"
                        style={{ color: tokens.accentMutedHex }}
                      >
                        <Clock className="h-2.5 w-2.5" />
                        Launching soon
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div
                className={cn(
                  "mt-3 gap-2.5",
                  directoryLayout === "list" || viewport === "mobile"
                    ? "flex flex-col"
                    : "grid grid-cols-2",
                )}
              >
                {/* Featured Pinned Card */}
                <div
                  className={cn(
                    "relative overflow-hidden border",
                    tokens.cardStyle === "kinetic-slash" ||
                      directoryLayout === "kinetic"
                      ? "rounded-sm border-l-[3px]"
                      : "rounded-xl p-3",
                    directoryLayout === "bento" &&
                      viewport === "desktop" &&
                      "col-span-2",
                  )}
                  style={{
                    ...cardSurfaceStyle,
                    borderLeftColor:
                      tokens.cardStyle === "kinetic-slash" ||
                      directoryLayout === "kinetic"
                        ? tokens.accentHex
                        : cardSurfaceStyle.borderColor,
                    backgroundImage:
                      directoryLayout === "bento"
                        ? `radial-gradient(ellipse 80% 70% at 100% 0%, rgba(${tokens.accentRgb}, 0.16), transparent 65%)`
                        : undefined,
                  }}
                >
                  <div
                    className={
                      tokens.cardStyle === "kinetic-slash" ||
                      directoryLayout === "kinetic"
                        ? "p-3"
                        : undefined
                    }
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="truncate text-xs font-semibold"
                          style={{
                            color: tokens.foregroundHex,
                            fontFamily: tokens.displayFontStack,
                          }}
                        >
                          InsideLink v3 Studio
                        </span>
                        <span
                          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-medium"
                          style={{
                            backgroundColor: `rgba(${tokens.accentRgb}, 0.14)`,
                            color: tokens.accentMutedHex,
                          }}
                        >
                          <Pin className="h-2 w-2" />
                          Featured
                        </span>
                      </div>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: tokens.accentMutedHex }}
                      />
                    </div>
                    <p
                      className="mt-1 truncate text-[10px]"
                      style={{ color: tokens.mutedForegroundHex }}
                    >
                      Flagship Bento directory &amp; smart edge router
                    </p>
                  </div>
                  {tokens.cardStyle === "kinetic-slash" ||
                  directoryLayout === "kinetic" ? (
                    <div
                      className="flex items-center justify-between px-3 py-1 font-mono text-[9px] font-bold italic uppercase"
                      style={{
                        backgroundColor: tokens.accentHex,
                        color: tokens.accentTextHex,
                      }}
                    >
                      <span>Open Resource</span>
                      <span>→</span>
                    </div>
                  ) : null}
                </div>

                {/* HUB Card */}
                <div
                  className={cn(
                    "border p-2.5",
                    tokens.cardStyle === "kinetic-slash" ||
                      directoryLayout === "kinetic"
                      ? "rounded-sm border-l-[3px]"
                      : "rounded-xl",
                    directoryLayout === "kinetic" && "ml-2",
                  )}
                  style={{
                    ...cardSurfaceStyle,
                    borderLeftColor:
                      tokens.cardStyle === "kinetic-slash" ||
                      directoryLayout === "kinetic"
                        ? tokens.accentHex
                        : cardSurfaceStyle.borderColor,
                  }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="truncate text-[11px] font-semibold"
                      style={{ color: tokens.foregroundHex }}
                    >
                      Open Source Hub
                    </span>
                    <Sparkles
                      className="h-3 w-3 shrink-0"
                      style={{ color: tokens.accentMutedHex }}
                    />
                  </div>
                  <p
                    className="mt-1 font-mono text-[9px]"
                    style={{ color: tokens.mutedForegroundHex }}
                  >
                    /oss
                  </p>
                </div>

                {/* Scheduled / Protected Card */}
                <div
                  className={cn(
                    "border p-2.5",
                    tokens.cardStyle === "kinetic-slash" ||
                      directoryLayout === "kinetic"
                      ? "rounded-sm border-l-[3px]"
                      : "rounded-xl",
                  )}
                  style={{
                    ...cardSurfaceStyle,
                    borderLeftColor:
                      tokens.cardStyle === "kinetic-slash" ||
                      directoryLayout === "kinetic"
                        ? tokens.accentHex
                        : cardSurfaceStyle.borderColor,
                  }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="truncate text-[11px] font-semibold"
                      style={{ color: tokens.foregroundHex }}
                    >
                      v3 Release Notes
                    </span>
                    <Lock
                      className="h-3 w-3 shrink-0"
                      style={{ color: tokens.accentMutedHex }}
                    />
                  </div>
                  <span
                    className="mt-1 inline-flex items-center gap-1 text-[9px]"
                    style={{ color: tokens.accentMutedHex }}
                  >
                    <Clock className="h-2.5 w-2.5" />
                    Launching soon
                  </span>
                </div>

                {/* Mini Pro Widgets Summary */}
                {proWidgets &&
                (proWidgets.audio.enabled ||
                  proWidgets.metricTile.enabled ||
                  proWidgets.contactCta.enabled) ? (
                  <div
                    className="sm:col-span-2 flex flex-wrap items-center gap-1.5 rounded-lg border px-2.5 py-2"
                    style={cardSurfaceStyle}
                  >
                    {proWidgets.audio.enabled ? (
                      <span
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-medium"
                        style={{
                          backgroundColor: `rgba(${tokens.accentRgb}, 0.14)`,
                          color: tokens.accentMutedHex,
                        }}
                      >
                        <Music className="h-2.5 w-2.5" />
                        {proWidgets.audio.title || "Audio"}
                      </span>
                    ) : null}
                    {proWidgets.metricTile.enabled ? (
                      <span
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-medium"
                        style={{
                          backgroundColor: `rgba(${tokens.accentRgb}, 0.14)`,
                          color: tokens.accentMutedHex,
                        }}
                      >
                        <Activity className="h-2.5 w-2.5" />
                        {proWidgets.metricTile.customValue || "Live KPI"}
                      </span>
                    ) : null}
                    {proWidgets.contactCta.enabled ? (
                      <span
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-semibold"
                        style={{
                          backgroundColor: tokens.accentHex,
                          color: tokens.accentTextHex,
                        }}
                      >
                        <MessageCircle className="h-2.5 w-2.5" />
                        {proWidgets.contactCta.buttonLabel || "Contact"}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
