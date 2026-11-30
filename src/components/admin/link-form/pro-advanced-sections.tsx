"use client";

import React from "react";
import {
  AlertCircle,
  CalendarClock,
  Loader2,
  MonitorCheck,
  Palette,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  Badge,
  Button,
  CollapsibleSection,
  Input,
  Select,
  Switch,
} from "@/components/ui/primitives";
import {
  GLOW_INTENSITIES,
  isValidHexColor,
  SURFACE_TONES,
  THEME_PRESET_LIST,
  type GlowIntensity,
  type ResolvedThemeTokens,
  type SurfaceTone,
  type ThemePresetId,
} from "@/lib/themes";
import type { FrameCompatibilityResult } from "@/server/services/metadata.service";

export function ScheduleExpirationSection({
  open,
  onToggle,
  startsAtInput,
  onStartsAtChange,
  expiresAtInput,
  onExpiresAtChange,
  expiredRedirectUrl,
  onExpiredRedirectUrlChange,
}: {
  open: boolean;
  onToggle: () => void;
  startsAtInput: string;
  onStartsAtChange: (value: string) => void;
  expiresAtInput: string;
  onExpiresAtChange: (value: string) => void;
  expiredRedirectUrl: string;
  onExpiredRedirectUrlChange: (value: string) => void;
}) {
  return (
    <CollapsibleSection
      title="Schedule & Expiration Fallback"
      icon={<CalendarClock className="h-3.5 w-3.5 text-emerald-400" />}
      badge={
        startsAtInput || expiresAtInput || expiredRedirectUrl ? (
          <Badge variant="emerald">Configured</Badge>
        ) : undefined
      }
      open={open}
      onToggle={onToggle}
    >
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-zinc-300">
              Scheduled Launch (Local Time)
            </label>
            <Input
              type="datetime-local"
              value={startsAtInput}
              onChange={(e) => onStartsAtChange(e.target.value)}
              className="mt-1 text-xs"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-zinc-300">
              Expiration Date (Local Time)
            </label>
            <Input
              type="datetime-local"
              value={expiresAtInput}
              onChange={(e) => onExpiresAtChange(e.target.value)}
              className="mt-1 text-xs"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-medium text-zinc-300">
            Expired Fallback Redirect URL (Optional)
          </label>
          <Input
            type="url"
            value={expiredRedirectUrl}
            onChange={(e) => onExpiredRedirectUrlChange(e.target.value)}
            placeholder="https://cristianarando.dev/archive"
            className="mt-1 font-mono text-xs"
          />
          <p className="mt-1 text-[11px] text-zinc-500">
            Visitors hitting this slug after expiration or max clicks are
            redirected here instead of seeing a 410 page.
          </p>
        </div>
      </div>
    </CollapsibleSection>
  );
}

export function IframeCloakingSection({
  open,
  onToggle,
  isCloaked,
  onCloakedChange,
  destinationUrl,
  isCheckingFrame,
  frameCheckError,
  frameCheckResult,
  onCheckFrameCompatibility,
}: {
  open: boolean;
  onToggle: () => void;
  isCloaked: boolean;
  onCloakedChange: (val: boolean) => void;
  destinationUrl: string;
  isCheckingFrame: boolean;
  frameCheckError: string | null;
  frameCheckResult: FrameCompatibilityResult | null;
  onCheckFrameCompatibility: () => void;
}) {
  return (
    <CollapsibleSection
      title="Iframe Cloaking & Frame Compatibility"
      icon={<MonitorCheck className="h-3.5 w-3.5 text-violet-400" />}
      badge={isCloaked ? <Badge variant="violet">Cloaked</Badge> : undefined}
      open={open}
      onToggle={onToggle}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2.5 text-xs text-zinc-300">
            <Switch
              checked={isCloaked}
              onCheckedChange={onCloakedChange}
              ariaLabel="Enable iframe cloaking"
            />
            <span>Keep short URL in browser bar via fullscreen iframe</span>
          </label>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onCheckFrameCompatibility}
            disabled={isCheckingFrame || !destinationUrl.trim()}
          >
            {isCheckingFrame ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            )}
            Check Frame Compatibility
          </Button>
        </div>

        {frameCheckError && (
          <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-950/35 p-2.5 text-xs text-red-300">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{frameCheckError}</span>
          </div>
        )}

        {frameCheckResult && (
          <div
            className={`space-y-1.5 rounded-xl border p-3 text-xs ${
              frameCheckResult.embeddable
                ? "border-emerald-500/30 bg-emerald-950/25 text-emerald-200"
                : "border-red-500/30 bg-red-950/25 text-red-200"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              {frameCheckResult.embeddable ? (
                <Badge variant="emerald">
                  <ShieldCheck className="h-3 w-3" />
                  Embeddable in iframe
                </Badge>
              ) : (
                <Badge variant="danger">
                  <ShieldAlert className="h-3 w-3" />
                  Blocked from iframe
                </Badge>
              )}
              <span className="truncate font-mono text-[11px] text-zinc-400">
                {frameCheckResult.url}
              </span>
            </div>
            {frameCheckResult.reason && (
              <p className="text-[11px] text-red-200">
                {frameCheckResult.reason}
              </p>
            )}
            {(frameCheckResult.xFrameOptions ||
              frameCheckResult.frameAncestors) && (
              <p className="font-mono text-[10px] text-zinc-400">
                {frameCheckResult.xFrameOptions
                  ? `X-Frame-Options: ${frameCheckResult.xFrameOptions}`
                  : ""}
                {frameCheckResult.xFrameOptions &&
                frameCheckResult.frameAncestors
                  ? " · "
                  : ""}
                {frameCheckResult.frameAncestors
                  ? `CSP frame-ancestors: ${frameCheckResult.frameAncestors}`
                  : ""}
              </p>
            )}
          </div>
        )}
      </div>
    </CollapsibleSection>
  );
}

export function HubThemeOverrideSection({
  open,
  onToggle,
  themePreset,
  onThemePresetChange,
  themeAccentHex,
  onThemeAccentHexChange,
  themeSurfaceTone,
  onThemeSurfaceToneChange,
  themeGlowIntensity,
  onThemeGlowIntensityChange,
  previewThemeTokens,
}: {
  open: boolean;
  onToggle: () => void;
  themePreset: ThemePresetId | "custom" | "";
  onThemePresetChange: (value: ThemePresetId | "custom" | "") => void;
  themeAccentHex: string;
  onThemeAccentHexChange: (value: string) => void;
  themeSurfaceTone: SurfaceTone | "";
  onThemeSurfaceToneChange: (value: SurfaceTone | "") => void;
  themeGlowIntensity: GlowIntensity | "";
  onThemeGlowIntensityChange: (value: GlowIntensity | "") => void;
  previewThemeTokens: ResolvedThemeTokens;
}) {
  return (
    <CollapsibleSection
      title="HUB Theme Override"
      icon={<Palette className="h-3.5 w-3.5 text-amber-400" />}
      badge={
        themePreset || themeSurfaceTone || themeGlowIntensity ? (
          <Badge variant="amber">Custom Override</Badge>
        ) : undefined
      }
      open={open}
      onToggle={onToggle}
    >
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-zinc-300">
              Theme Preset Override
            </label>
            <Select
              value={themePreset}
              onChange={(e) =>
                onThemePresetChange(
                  e.target.value as ThemePresetId | "custom" | "",
                )
              }
              aria-label="HUB theme preset override"
              className="mt-1 bg-[#09090b] text-xs text-zinc-200"
            >
              <option value="">Inherit Global Studio Theme</option>
              {THEME_PRESET_LIST.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label} ({preset.accentHex})
                </option>
              ))}
              <option value="custom">Custom Accent HEX</option>
            </Select>
          </div>

          {themePreset === "custom" && (
            <div>
              <label className="text-xs font-medium text-zinc-300">
                Custom Accent HEX
              </label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="color"
                  value={
                    isValidHexColor(themeAccentHex) ? themeAccentHex : "#10b981"
                  }
                  onChange={(e) => onThemeAccentHexChange(e.target.value)}
                  aria-label="HUB custom accent color picker"
                  className="h-9 w-11 cursor-pointer rounded-lg border border-zinc-800 bg-[#09090b] p-1"
                />
                <Input
                  value={themeAccentHex}
                  onChange={(e) => onThemeAccentHexChange(e.target.value)}
                  placeholder="#10b981"
                  aria-label="HUB custom accent HEX"
                  className="font-mono text-xs"
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-medium text-zinc-300">
              Surface Tone Override
            </label>
            <Select
              value={themeSurfaceTone}
              onChange={(e) =>
                onThemeSurfaceToneChange(e.target.value as SurfaceTone | "")
              }
              aria-label="HUB surface tone override"
              className="mt-1 bg-[#09090b] text-xs capitalize text-zinc-200"
            >
              <option value="">Inherit Global Surface</option>
              {SURFACE_TONES.map((tone) => (
                <option key={tone} value={tone}>
                  {tone}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="text-xs font-medium text-zinc-300">
              Glow Intensity Override
            </label>
            <Select
              value={themeGlowIntensity}
              onChange={(e) =>
                onThemeGlowIntensityChange(e.target.value as GlowIntensity | "")
              }
              aria-label="HUB glow intensity override"
              className="mt-1 bg-[#09090b] text-xs capitalize text-zinc-200"
            >
              <option value="">Inherit Global Glow</option>
              {GLOW_INTENSITIES.map((glow) => (
                <option key={glow} value={glow}>
                  {glow}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div
          className="flex items-center justify-between rounded-xl border border-zinc-800 px-3 py-2 text-xs"
          style={{
            backgroundColor: previewThemeTokens.cardHex,
          }}
        >
          <span className="text-zinc-300">HUB Accent Preview</span>
          <span
            className="rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold"
            style={{
              backgroundColor: previewThemeTokens.accentHex,
              color: previewThemeTokens.accentTextHex,
            }}
          >
            {previewThemeTokens.accentHex}
          </span>
        </div>
      </div>
    </CollapsibleSection>
  );
}
