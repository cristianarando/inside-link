"use client";

import React from "react";
import {
  Activity,
  MessageCircle,
  Music,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { Input, Switch } from "@/components/ui/primitives";
import {
  CONTACT_CTA_PRESETS,
  CONTACT_CTA_PRESETS_ENUM,
  TEASER_TINTS,
  TEASER_TINT_PALETTES,
  parseAudioSource,
  type ContactCtaPreset,
  type ProWidgetsConfig,
} from "@/lib/pro-widgets";
import { cn } from "@/lib/utils";

export interface ProWidgetsSectionProps {
  proWidgets: ProWidgetsConfig;
  fieldErrors?: Record<string, string[]>;
  onChange: (next: ProWidgetsConfig) => void;
}

export function ProWidgetsSection({
  proWidgets,
  fieldErrors = {},
  onChange,
}: ProWidgetsSectionProps) {
  const parsedAudio = parseAudioSource(proWidgets.audio.sourceUrl);
  const presetMeta = CONTACT_CTA_PRESETS[proWidgets.contactCta.preset];

  return (
    <section
      aria-labelledby="pro-widgets-heading"
      className="rounded-2xl border border-zinc-800/90 bg-[var(--il-card)] p-5 sm:p-6 space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-4">
        <div>
          <h2
            id="pro-widgets-heading"
            className="flex items-center gap-2 text-base font-semibold text-white"
          >
            <Sparkles className="h-4 w-4 text-[var(--il-accent)]" />
            <span>Suite de Widgets Pro (Modulares)</span>
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Activa únicamente los módulos que necesites en tu directorio
            público. Sin auto-reproducción ni captura de newsletter.
          </p>
        </div>
      </div>

      {/* 1. Ambient Audio / Now Playing */}
      <div className="rounded-xl border border-zinc-800/80 bg-[var(--il-canvas)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Music className="h-4 w-4 text-[var(--il-accent)]" />
            <div>
              <p className="text-sm font-medium text-white">
                Ambient Audio / Now Playing
              </p>
              <p className="text-xs text-zinc-400">
                MP3/OGG/WAV directo con ecualizador o embed click-to-load de
                Spotify / SoundCloud.
              </p>
            </div>
          </div>
          <Switch
            ariaLabel="Enable Ambient Audio widget"
            checked={proWidgets.audio.enabled}
            onCheckedChange={(enabled) =>
              onChange({
                ...proWidgets,
                audio: { ...proWidgets.audio, enabled },
              })
            }
          />
        </div>

        {proWidgets.audio.enabled ? (
          <div className="space-y-3 border-t border-zinc-800/80 pt-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Track Title
                </label>
                <Input
                  value={proWidgets.audio.title}
                  maxLength={80}
                  onChange={(e) =>
                    onChange({
                      ...proWidgets,
                      audio: { ...proWidgets.audio, title: e.target.value },
                    })
                  }
                  placeholder="Ambient Focus Mix"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Artist / Subtitle (Optional)
                </label>
                <Input
                  value={proWidgets.audio.artist ?? ""}
                  maxLength={80}
                  onChange={(e) =>
                    onChange({
                      ...proWidgets,
                      audio: {
                        ...proWidgets.audio,
                        artist: e.target.value || null,
                      },
                    })
                  }
                  placeholder="Lo-fi Live Set"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-300">
                    Audio / Spotify / SoundCloud URL
                  </label>
                  {proWidgets.audio.sourceUrl?.trim() ? (
                    <span className="font-mono text-[10px] text-[var(--il-accent)]">
                      {parsedAudio
                        ? `Detected: ${parsedAudio.kind}`
                        : "Invalid URL"}
                    </span>
                  ) : null}
                </div>
                <Input
                  type="url"
                  value={proWidgets.audio.sourceUrl ?? ""}
                  onChange={(e) =>
                    onChange({
                      ...proWidgets,
                      audio: {
                        ...proWidgets.audio,
                        sourceUrl: e.target.value || null,
                      },
                    })
                  }
                  placeholder="https://open.spotify.com/track/... or .mp3"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Cover Artwork URL (Optional)
                </label>
                <Input
                  type="url"
                  value={proWidgets.audio.coverUrl ?? ""}
                  onChange={(e) =>
                    onChange({
                      ...proWidgets,
                      audio: {
                        ...proWidgets.audio,
                        coverUrl: e.target.value || null,
                      },
                    })
                  }
                  placeholder="https://images.unsplash.com/..."
                />
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* 2. Live Metric & Presence Tile */}
      <div className="rounded-xl border border-zinc-800/80 bg-[var(--il-canvas)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Activity className="h-4 w-4 text-[var(--il-accent)]" />
            <div>
              <p className="text-sm font-medium text-white">
                Live Metric &amp; Presence Tile
              </p>
              <p className="text-xs text-zinc-400">
                Sparkline de clics reales, estado en vivo, KPI custom y caché de
                GitHub.
              </p>
            </div>
          </div>
          <Switch
            ariaLabel="Enable Live Metric and Presence tile"
            checked={proWidgets.metricTile.enabled}
            onCheckedChange={(enabled) =>
              onChange({
                ...proWidgets,
                metricTile: { ...proWidgets.metricTile, enabled },
              })
            }
          />
        </div>

        {proWidgets.metricTile.enabled ? (
          <div className="space-y-3 border-t border-zinc-800/80 pt-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="flex items-center justify-between rounded-lg border border-zinc-800 bg-[var(--il-card)] px-3 py-2 text-xs text-zinc-200 cursor-pointer">
                <span>Show 7d clicks &amp; sparkline</span>
                <Switch
                  ariaLabel="Show 7d clicks and sparkline"
                  checked={proWidgets.metricTile.showLiveStats}
                  onCheckedChange={(showLiveStats) =>
                    onChange({
                      ...proWidgets,
                      metricTile: { ...proWidgets.metricTile, showLiveStats },
                    })
                  }
                />
              </label>

              <label className="flex items-center justify-between rounded-lg border border-zinc-800 bg-[var(--il-card)] px-3 py-2 text-xs text-zinc-200 cursor-pointer">
                <span>Show Live Status Pill</span>
                <Switch
                  ariaLabel="Show Live Status Pill"
                  checked={proWidgets.metricTile.showPresence}
                  onCheckedChange={(showPresence) =>
                    onChange({
                      ...proWidgets,
                      metricTile: { ...proWidgets.metricTile, showPresence },
                    })
                  }
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Custom KPI Label
                </label>
                <Input
                  value={proWidgets.metricTile.customLabel ?? ""}
                  maxLength={48}
                  onChange={(e) =>
                    onChange({
                      ...proWidgets,
                      metricTile: {
                        ...proWidgets.metricTile,
                        customLabel: e.target.value || null,
                      },
                    })
                  }
                  placeholder="Monthly Reach"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Custom Value
                </label>
                <Input
                  value={proWidgets.metricTile.customValue ?? ""}
                  maxLength={32}
                  onChange={(e) =>
                    onChange({
                      ...proWidgets,
                      metricTile: {
                        ...proWidgets.metricTile,
                        customValue: e.target.value || null,
                      },
                    })
                  }
                  placeholder="48.2K"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Delta Badge
                </label>
                <Input
                  value={proWidgets.metricTile.customDelta ?? ""}
                  maxLength={32}
                  onChange={(e) =>
                    onChange({
                      ...proWidgets,
                      metricTile: {
                        ...proWidgets.metricTile,
                        customDelta: e.target.value || null,
                      },
                    })
                  }
                  placeholder="+18%"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                GitHub User or owner/repo (Cached SSRF-safe proxy)
              </label>
              <Input
                value={proWidgets.metricTile.githubTarget ?? ""}
                maxLength={140}
                onChange={(e) =>
                  onChange({
                    ...proWidgets,
                    metricTile: {
                      ...proWidgets.metricTile,
                      githubTarget: e.target.value || null,
                    },
                  })
                }
                placeholder="cristianarando or vercel/next.js"
              />
            </div>
          </div>
        ) : null}
      </div>

      {/* 3. Blurred Gated Teasers Across All Layouts */}
      <div className="rounded-xl border border-zinc-800/80 bg-[var(--il-canvas)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-4 w-4 text-[var(--il-accent)]" />
            <div>
              <p className="text-sm font-medium text-white">
                Blurred Gated Teasers (PIN &amp; 18+)
              </p>
              <p className="text-xs text-zinc-400">
                Aplica tarjetas difuminadas con tinte cromático en enlaces con
                PIN o 18+ en cualquier layout.
              </p>
            </div>
          </div>
          <Switch
            ariaLabel="Enable Blurred Gated Teasers globally"
            checked={proWidgets.teaser.enabledEverywhere}
            onCheckedChange={(enabledEverywhere) =>
              onChange({
                ...proWidgets,
                teaser: { ...proWidgets.teaser, enabledEverywhere },
              })
            }
          />
        </div>

        <div className="space-y-1.5 border-t border-zinc-800/80 pt-3">
          <p className="text-xs font-medium text-zinc-300">Teaser Blur Tint</p>
          <div className="flex flex-wrap gap-2">
            {TEASER_TINTS.map((tintId) => {
              const pal = TEASER_TINT_PALETTES[tintId];
              const active = proWidgets.teaser.tint === tintId;
              return (
                <button
                  key={tintId}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...proWidgets,
                      teaser: { ...proWidgets.teaser, tint: tintId },
                    })
                  }
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition",
                    active
                      ? "border-[var(--il-accent)] bg-zinc-800 text-white"
                      : "border-zinc-800 bg-[var(--il-card)] text-zinc-400 hover:text-zinc-200",
                  )}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-white/25"
                    style={{ backgroundColor: pal.swatchHex }}
                  />
                  <span>{pal.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. Floating / Inline Contact & Booking CTA */}
      <div className="rounded-xl border border-zinc-800/80 bg-[var(--il-canvas)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <MessageCircle className="h-4 w-4 text-[var(--il-accent)]" />
            <div>
              <p className="text-sm font-medium text-white">
                Contact &amp; Booking CTA Card
              </p>
              <p className="text-xs text-zinc-400">
                Botón destacado para WhatsApp, Cal.com, Calendly, Telegram o
                Email directo.
              </p>
            </div>
          </div>
          <Switch
            ariaLabel="Enable Contact CTA card"
            checked={proWidgets.contactCta.enabled}
            onCheckedChange={(enabled) =>
              onChange({
                ...proWidgets,
                contactCta: { ...proWidgets.contactCta, enabled },
              })
            }
          />
        </div>

        {proWidgets.contactCta.enabled ? (
          <div className="space-y-3 border-t border-zinc-800/80 pt-3">
            <div>
              <p className="mb-1.5 text-xs font-medium text-zinc-300">
                Channel Preset
              </p>
              <div className="flex flex-wrap gap-1.5">
                {CONTACT_CTA_PRESETS_ENUM.map((presetId: ContactCtaPreset) => {
                  const item = CONTACT_CTA_PRESETS[presetId];
                  const active = proWidgets.contactCta.preset === presetId;
                  return (
                    <button
                      key={presetId}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...proWidgets,
                          contactCta: {
                            ...proWidgets.contactCta,
                            preset: presetId,
                            headline:
                              !proWidgets.contactCta.headline ||
                              proWidgets.contactCta.headline ===
                                presetMeta.defaultHeadline
                                ? item.defaultHeadline
                                : proWidgets.contactCta.headline,
                            buttonLabel:
                              !proWidgets.contactCta.buttonLabel ||
                              proWidgets.contactCta.buttonLabel ===
                                presetMeta.defaultButtonLabel
                                ? item.defaultButtonLabel
                                : proWidgets.contactCta.buttonLabel,
                          },
                        })
                      }
                      className={cn(
                        "cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition",
                        active
                          ? "border-[var(--il-accent)] bg-zinc-800 text-white"
                          : "border-zinc-800 bg-[var(--il-card)] text-zinc-400 hover:text-zinc-200",
                      )}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Headline
                </label>
                <Input
                  value={proWidgets.contactCta.headline}
                  maxLength={100}
                  onChange={(e) =>
                    onChange({
                      ...proWidgets,
                      contactCta: {
                        ...proWidgets.contactCta,
                        headline: e.target.value,
                      },
                    })
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Button Label
                </label>
                <Input
                  value={proWidgets.contactCta.buttonLabel}
                  maxLength={40}
                  onChange={(e) =>
                    onChange({
                      ...proWidgets,
                      contactCta: {
                        ...proWidgets.contactCta,
                        buttonLabel: e.target.value,
                      },
                    })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Destination URL / mailto:
                </label>
                <Input
                  value={proWidgets.contactCta.href ?? ""}
                  onChange={(e) =>
                    onChange({
                      ...proWidgets,
                      contactCta: {
                        ...proWidgets.contactCta,
                        href: e.target.value || null,
                      },
                    })
                  }
                  placeholder={presetMeta.placeholderUrl}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Availability Sublabel (Optional)
                </label>
                <Input
                  value={proWidgets.contactCta.sublabel ?? ""}
                  maxLength={140}
                  onChange={(e) =>
                    onChange({
                      ...proWidgets,
                      contactCta: {
                        ...proWidgets.contactCta,
                        sublabel: e.target.value || null,
                      },
                    })
                  }
                  placeholder="Mon-Fri · 30min architecture sync"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-[var(--il-card)] px-3 py-2 text-xs text-zinc-200">
                <span>Placement</span>
                <div className="inline-flex rounded-md border border-zinc-700 p-0.5">
                  {(["inline", "floating"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...proWidgets,
                          contactCta: {
                            ...proWidgets.contactCta,
                            placement: mode,
                          },
                        })
                      }
                      className={cn(
                        "cursor-pointer rounded px-2 py-0.5 font-mono text-[11px] capitalize",
                        proWidgets.contactCta.placement === mode
                          ? "bg-white text-zinc-950 font-semibold"
                          : "text-zinc-400 hover:text-white",
                      )}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between rounded-lg border border-zinc-800 bg-[var(--il-card)] px-3 py-2 text-xs text-zinc-200 cursor-pointer">
                <span>Accent Radial Glow</span>
                <Switch
                  ariaLabel="Accent Radial Glow"
                  checked={proWidgets.contactCta.pulseGlow}
                  onCheckedChange={(pulseGlow) =>
                    onChange({
                      ...proWidgets,
                      contactCta: { ...proWidgets.contactCta, pulseGlow },
                    })
                  }
                />
              </label>
            </div>
          </div>
        ) : null}

        {fieldErrors.proWidgets?.[0] ? (
          <p className="text-xs text-rose-400">{fieldErrors.proWidgets[0]}</p>
        ) : null}
      </div>
    </section>
  );
}
