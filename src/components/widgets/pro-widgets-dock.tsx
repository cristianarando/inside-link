"use client";

import React from "react";
import {
  isSafeContactHref,
  parseAudioSource,
  type PublicSiteMetrics,
} from "@/lib/pro-widgets";
import type { SiteSettingsDTO } from "@/lib/types/link-dto";
import { AudioWidget } from "./audio-widget";
import { ContactCtaCard } from "./contact-cta-card";
import { MetricPresenceTile } from "./metric-presence-tile";

export interface ProWidgetsTopRowProps {
  settings: SiteSettingsDTO;
  publicMetrics?: PublicSiteMetrics;
}

export function ProWidgetsTopRow({
  settings,
  publicMetrics,
}: ProWidgetsTopRowProps) {
  const pro = settings.proWidgets;
  if (!pro) return null;

  const audioReady = Boolean(
    pro.audio.enabled && parseAudioSource(pro.audio.sourceUrl),
  );
  const metricsReady = Boolean(
    pro.metricTile.enabled &&
    ((pro.metricTile.showPresence && settings.statusText?.trim()) ||
      (pro.metricTile.showLiveStats && publicMetrics) ||
      pro.metricTile.customValue?.trim() ||
      pro.metricTile.githubTarget?.trim()),
  );

  if (!audioReady && !metricsReady) {
    return null;
  }

  return (
    <section
      aria-label="Creator Pro Widgets"
      className={
        audioReady && metricsReady
          ? "mb-4 grid grid-cols-1 gap-4 lg:grid-cols-2"
          : "mb-4 grid grid-cols-1 gap-4"
      }
    >
      {audioReady ? <AudioWidget config={pro.audio} /> : null}
      {metricsReady ? (
        <MetricPresenceTile
          config={pro.metricTile}
          statusText={settings.statusText}
          statusColor={settings.statusColor}
          statusHref={settings.statusHref}
          publicMetrics={publicMetrics}
        />
      ) : null}
    </section>
  );
}

export function ProWidgetsBottomDock({
  settings,
}: {
  settings: SiteSettingsDTO;
}) {
  const cta = settings.proWidgets?.contactCta;
  if (!cta || !cta.enabled || !cta.href || !isSafeContactHref(cta.href)) {
    return null;
  }

  return (
    <div className="mt-6">
      <ContactCtaCard config={cta} />
    </div>
  );
}
