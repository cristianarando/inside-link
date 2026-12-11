"use client";

import React from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  MapPin,
  MousePointerClick,
} from "lucide-react";
import { Badge } from "@/components/ui/primitives";
import { formatCategoryFallbackLabel } from "@/lib/categories";
import { cn } from "@/lib/utils";
import type { AnalyticsSummaryDTO } from "@/server/services/analytics.service";
import { ActivityHeatmap90d } from "./activity-heatmap-90d";
import {
  BreakdownListCard,
  HubSubLinksCard,
  RecentClicksStream,
  TopLinksCard,
} from "./analytics-breakdowns";
import { formatRegionLabel } from "./analytics-formatters";
import {
  DailyClicksBarChart,
  HourlyDistributionStrip,
} from "./time-distribution-charts";

export {
  escapeCsvCell,
  exportAnalyticsSummaryCsv,
  formatRegionFlag,
  formatRegionLabel,
  neutralizeCsvCell,
} from "./analytics-formatters";
export { ActivityHeatmap90d } from "./activity-heatmap-90d";
export { BreakdownListCard, RecentClicksStream } from "./analytics-breakdowns";
export {
  DailyClicksBarChart,
  HourlyDistributionStrip,
} from "./time-distribution-charts";

export function AnalyticsOverviewGrid({
  summary,
}: {
  summary: AnalyticsSummaryDTO;
}) {
  const topCountry = summary.countries[0]?.key;
  const hasHubClicks = summary.hubSubLinkClicks > 0;
  const delta = summary.deltaPercentage;

  return (
    <div className="space-y-4">
      <div
        className={cn(
          "grid grid-cols-1 gap-3 sm:grid-cols-3",
          hasHubClicks && "lg:grid-cols-4",
        )}
      >
        <div className="obsidian-surface rounded-xl border border-zinc-800/90 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] uppercase tracking-wider text-zinc-400">
              Clicks in range ({summary.range})
            </span>
            {delta !== null && (
              <Badge
                variant={
                  delta > 0 ? "emerald" : delta < 0 ? "danger" : "default"
                }
              >
                {delta > 0 ? (
                  <ArrowUpRight className="h-3 w-3" />
                ) : delta < 0 ? (
                  <ArrowDownRight className="h-3 w-3" />
                ) : null}
                {delta > 0 ? `+${delta}%` : `${delta}%`}
              </Badge>
            )}
          </div>
          <p className="mt-1 font-mono text-2xl font-semibold text-white">
            {summary.totalClicksInRange.toLocaleString("en-US")}
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
            vs {summary.previousPeriodClicks.toLocaleString("en-US")} prev
            period
          </p>
        </div>

        <div className="obsidian-surface rounded-xl border border-zinc-800/90 p-3.5">
          <span className="text-[11px] uppercase tracking-wider text-zinc-400">
            All-Time Clicks
          </span>
          <p className="mt-1 font-mono text-2xl font-semibold text-[var(--il-accent)]">
            {summary.allTimeClicks.toLocaleString("en-US")}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            Cumulative primary link visits
          </p>
        </div>

        {hasHubClicks && (
          <div className="obsidian-surface rounded-xl border border-zinc-800/90 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-wider text-zinc-400">
                HUB Button Clicks
              </span>
              <MousePointerClick className="h-3.5 w-3.5 text-violet-400" />
            </div>
            <p className="mt-1 font-mono text-2xl font-semibold text-violet-300">
              {summary.hubSubLinkClicks.toLocaleString("en-US")}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              Sub-link taps inside HUBs
            </p>
          </div>
        )}

        <div className="obsidian-surface rounded-xl border border-zinc-800/90 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] uppercase tracking-wider text-zinc-400">
              Top Country
            </span>
            <Activity className="h-3.5 w-3.5 text-[var(--il-accent)]" />
          </div>
          <p className="mt-1 truncate text-lg font-semibold text-zinc-100">
            {topCountry ? formatRegionLabel(topCountry) : "—"}
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
            {summary.countries[0]
              ? `${summary.countries[0].count.toLocaleString("en-US")} visits (${summary.countries[0].percentage}%)`
              : "No geographic data yet"}
          </p>
        </div>
      </div>

      <DailyClicksBarChart
        series={summary.dailySeries}
        totalClicksInRange={summary.totalClicksInRange}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ActivityHeatmap90d heatmap90d={summary.heatmap90d} />
        <HourlyDistributionStrip
          hourlyDistribution={summary.hourlyDistribution}
        />
      </div>

      {summary.topLinks && summary.topLinks.length > 0 && (
        <TopLinksCard topLinks={summary.topLinks} />
      )}

      {summary.subLinks.length > 0 && (
        <HubSubLinksCard
          subLinks={summary.subLinks}
          totalPrimaryClicks={summary.totalClicksInRange}
        />
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <BreakdownListCard
          title="Top Countries"
          items={summary.countries}
          formatKey={formatRegionLabel}
        />
        <BreakdownListCard
          title="Top Cities"
          items={summary.cities}
          emptyLabel="No city geolocation data recorded yet"
          barColorClass="bg-cyan-500/80"
          icon={<MapPin className="h-3.5 w-3.5 text-cyan-400" />}
        />
        <BreakdownListCard
          title="Traffic Sources / Referrers"
          items={summary.referrers}
        />
        <BreakdownListCard
          title="Clicks by Category"
          items={summary.categories ?? []}
          formatKey={formatCategoryFallbackLabel}
          emptyLabel="No category traffic recorded in this period"
          barColorClass="bg-amber-500/80"
        />
        <BreakdownListCard
          title="Campaigns (?ref= / UTM)"
          items={summary.queryRefs}
          emptyLabel="No ?ref= campaign tags recorded in this period"
          barColorClass="bg-sky-500/80"
        />
        <BreakdownListCard title="Devices" items={summary.devices} />
        <BreakdownListCard title="Operating Systems" items={summary.os} />
        <BreakdownListCard title="Browsers" items={summary.browsers} />
      </div>

      <RecentClicksStream events={summary.recentEvents} />
    </div>
  );
}
