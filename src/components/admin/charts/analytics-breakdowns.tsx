"use client";

import React from "react";
import { Layers, Radio, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import type {
  BreakdownItem,
  RecentClickEventDTO,
  SubLinkBreakdownItem,
  TopLinkItem,
} from "@/server/services/analytics.service";
import {
  formatRegionFlag,
  formatRegionLabel,
  formatRelativeClickTime,
  formatUtcTimestamp,
} from "./analytics-formatters";

/**
 * Live Clicks Stream displaying up to 25 recent zero-PII click events.
 */
export function RecentClicksStream({
  events,
}: {
  events: RecentClickEventDTO[];
}) {
  return (
    <div className="obsidian-surface rounded-2xl border border-zinc-800/80 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Radio className="h-3.5 w-3.5 text-emerald-400" />
          <h4 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            Live Clicks Stream
          </h4>
        </div>
        <span className="font-mono text-[11px] text-zinc-500">
          Last {events.length} events · Zero PII
        </span>
      </div>

      {events.length === 0 ? (
        <p className="py-6 text-center text-xs text-zinc-500">
          No recent click events recorded yet.
        </p>
      ) : (
        <div className="max-h-80 space-y-1.5 overflow-y-auto pr-1">
          {events.map((ev) => {
            const locationText = ev.city
              ? `${formatRegionFlag(ev.country)} ${ev.city}${ev.country !== "XX" ? ` (${ev.country})` : ""}`
              : formatRegionLabel(ev.country);

            return (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800/80 bg-[#09090b]/80 px-3 py-2 text-xs"
              >
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                  <code className="shrink-0 rounded border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[11px] text-emerald-300">
                    /{ev.slug}
                  </code>
                  {ev.subLinkId && (
                    <Badge variant="violet">
                      <Layers className="h-2.5 w-2.5" />
                      {ev.subLinkId}
                    </Badge>
                  )}
                  <span className="truncate font-medium text-zinc-200">
                    {locationText}
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    {ev.device} · {ev.os} · {ev.browser}
                  </span>
                  {ev.referrer && ev.referrer !== "Direct" && (
                    <Badge variant="default">{ev.referrer}</Badge>
                  )}
                  {ev.queryParamRef && (
                    <Badge variant="sky">?ref={ev.queryParamRef}</Badge>
                  )}
                </div>

                <time
                  dateTime={ev.clickedAt}
                  title={formatUtcTimestamp(ev.clickedAt)}
                  className="shrink-0 font-mono text-[11px] text-zinc-500"
                >
                  {formatRelativeClickTime(ev.clickedAt)}
                </time>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function BreakdownListCard({
  title,
  items,
  emptyLabel = "No events recorded in this period",
  formatKey,
  barColorClass = "bg-emerald-500/80",
  icon,
}: {
  title: string;
  items: BreakdownItem[];
  emptyLabel?: string;
  formatKey?: (key: string) => string;
  barColorClass?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="obsidian-surface rounded-2xl border border-zinc-800/80 p-4">
      <div className="mb-3 flex items-center gap-2">
        {icon}
        <h4 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
          {title}
        </h4>
      </div>

      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-zinc-500">{emptyLabel}</p>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const displayKey = formatKey ? formatKey(item.key) : item.key;
            return (
              <div key={item.key} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-zinc-200">
                    {displayKey}
                  </span>
                  <span className="shrink-0 font-mono text-zinc-400">
                    {item.count.toLocaleString("en-US")} ({item.percentage}%)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800/90">
                  <div
                    style={{
                      width: `${Math.min(100, Math.max(4, item.percentage))}%`,
                    }}
                    className={cn("h-full rounded-full", barColorClass)}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function HubSubLinksCard({
  subLinks,
  totalPrimaryClicks,
}: {
  subLinks: SubLinkBreakdownItem[];
  totalPrimaryClicks: number;
}) {
  return (
    <div className="obsidian-surface rounded-2xl border border-zinc-800/80 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="h-3.5 w-3.5 text-violet-400" />
          <h4 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            HUB Button Clicks (CTR)
          </h4>
        </div>
        <span className="font-mono text-[11px] text-zinc-500">
          Share of HUB taps
        </span>
      </div>

      <div className="space-y-2.5">
        {subLinks.map((sub) => {
          const ctrPct =
            totalPrimaryClicks > 0
              ? Math.round((sub.count / totalPrimaryClicks) * 1000) / 10
              : null;

          return (
            <div key={sub.subLinkId} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate font-medium text-zinc-100">
                    {sub.label}
                  </span>
                  {sub.label !== sub.subLinkId && (
                    <span className="hidden truncate font-mono text-[10px] text-zinc-500 sm:inline">
                      #{sub.subLinkId}
                    </span>
                  )}
                </div>
                <span className="shrink-0 font-mono text-zinc-300">
                  {sub.count.toLocaleString("en-US")} ({sub.percentage}%
                  {ctrPct !== null ? ` · ${ctrPct}% CTR` : ""})
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800/90">
                <div
                  style={{
                    width: `${Math.min(100, Math.max(4, sub.percentage))}%`,
                  }}
                  className="h-full rounded-full bg-violet-500/80"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function TopLinksCard({ topLinks }: { topLinks: TopLinkItem[] }) {
  const maxRangeClicks = Math.max(
    1,
    ...topLinks.map((item) => item.clicksInRange),
  );

  return (
    <div className="obsidian-surface rounded-2xl border border-zinc-800/80 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
          <h4 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            Top Performing Links
          </h4>
        </div>
        <span className="font-mono text-[11px] text-zinc-500">
          In range / All-time
        </span>
      </div>

      <div className="space-y-2.5">
        {topLinks.map((link) => {
          const widthPct =
            link.clicksInRange === 0
              ? 2
              : Math.max(
                  6,
                  Math.round((link.clicksInRange / maxRangeClicks) * 100),
                );

          return (
            <div key={link.id} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <code className="shrink-0 rounded border border-zinc-800 bg-[#09090b] px-1.5 py-0.5 font-mono text-[11px] text-emerald-300">
                    /{link.slug}
                  </code>
                  <span className="truncate font-medium text-zinc-200">
                    {link.title}
                  </span>
                </div>
                <span className="shrink-0 font-mono text-zinc-400">
                  <strong className="text-zinc-100">
                    {link.clicksInRange.toLocaleString("en-US")}
                  </strong>{" "}
                  / {link.allTimeClicks.toLocaleString("en-US")}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800/90">
                <div
                  style={{ width: `${widthPct}%` }}
                  className="h-full rounded-full bg-emerald-500/80"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
