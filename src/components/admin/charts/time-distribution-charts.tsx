"use client";

import React, { useMemo, useState } from "react";
import { Clock3 } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  DailySeriesPoint,
  HourlyPoint,
} from "@/server/services/analytics.service";
import { formatUtcFullDate, formatUtcShortDate } from "./analytics-formatters";

export function DailyClicksBarChart({
  series,
  totalClicksInRange,
}: {
  series: DailySeriesPoint[];
  totalClicksInRange?: number;
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const maxClicks = Math.max(1, ...series.map((d) => d.clicks));
  const total =
    totalClicksInRange ?? series.reduce((acc, point) => acc + point.clicks, 0);

  const gapClass =
    series.length <= 7 ? "gap-2" : series.length <= 31 ? "gap-1" : "gap-[2px]";

  const milestoneLabels = useMemo(() => {
    if (series.length === 0) return [];
    if (series.length === 1) {
      return [{ index: 0, label: formatUtcShortDate(series[0]!.date) }];
    }
    const indices = new Set<number>([0, series.length - 1]);
    if (series.length <= 7) {
      indices.add(Math.floor((series.length - 1) / 2));
    } else {
      indices.add(Math.round((series.length - 1) * 0.25));
      indices.add(Math.round((series.length - 1) * 0.5));
      indices.add(Math.round((series.length - 1) * 0.75));
    }
    return Array.from(indices)
      .sort((a, b) => a - b)
      .map((index) => ({
        index,
        label: formatUtcShortDate(series[index]!.date),
      }));
  }, [series]);

  const activePoint =
    hoveredIndex !== null ? (series[hoveredIndex] ?? null) : null;

  return (
    <div className="obsidian-surface rounded-2xl border border-zinc-800/80 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
          Daily Clicks Trend (UTC)
        </h4>
        <div className="flex items-center gap-3 font-mono text-xs text-zinc-400">
          {activePoint ? (
            <span className="text-[var(--il-accent-muted)]">
              {formatUtcFullDate(activePoint.date)}: {activePoint.clicks} clicks
            </span>
          ) : (
            <span className="text-zinc-500">
              Peak: {maxClicks.toLocaleString("en-US")} / day
            </span>
          )}
        </div>
      </div>

      <div className={cn("relative flex h-40 items-end pt-8", gapClass)}>
        {series.map((point, idx) => {
          const heightPct =
            point.clicks === 0
              ? 4
              : Math.max(8, Math.round((point.clicks / maxClicks) * 100));
          const pctOfTotal =
            total > 0 ? Math.round((point.clicks / total) * 1000) / 10 : 0;
          const isActive = hoveredIndex === idx;

          const tooltipAlignClass =
            idx <= 2
              ? "left-0"
              : idx >= series.length - 3
                ? "right-0"
                : "left-1/2 -translate-x-1/2";

          return (
            <div
              key={point.date}
              className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end"
            >
              {isActive && (
                <div
                  role="tooltip"
                  className={cn(
                    "pointer-events-none absolute -top-1 z-20 whitespace-nowrap rounded-lg border border-[rgba(var(--il-accent-rgb),0.35)] bg-[#09090b]/95 px-2.5 py-1.5 text-[11px] shadow-xl backdrop-blur-md",
                    tooltipAlignClass,
                  )}
                >
                  <div className="font-mono font-medium text-zinc-200">
                    {formatUtcFullDate(point.date)} (UTC)
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 font-mono">
                    <span className="font-semibold text-[var(--il-accent-muted)]">
                      {point.clicks.toLocaleString("en-US")} clicks
                    </span>
                    <span className="text-zinc-400">
                      ({pctOfTotal}% of total)
                    </span>
                  </div>
                </div>
              )}

              <button
                type="button"
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() =>
                  setHoveredIndex((curr) => (curr === idx ? null : curr))
                }
                onFocus={() => setHoveredIndex(idx)}
                onBlur={() =>
                  setHoveredIndex((curr) => (curr === idx ? null : curr))
                }
                aria-label={`${point.date}: ${point.clicks} clicks (${pctOfTotal}% of total)`}
                style={{ height: `${heightPct}%` }}
                className={cn(
                  "w-full min-w-[2px] cursor-pointer rounded-t-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--il-accent)]",
                  point.clicks > 0
                    ? isActive
                      ? "bg-[var(--il-accent)] shadow-[0_0_12px_rgba(var(--il-accent-rgb),0.45)]"
                      : "bg-[rgba(var(--il-accent-rgb),0.7)] hover:bg-[var(--il-accent)]"
                    : isActive
                      ? "bg-zinc-700"
                      : "bg-zinc-800/60",
                )}
              />
            </div>
          );
        })}
      </div>

      {milestoneLabels.length > 0 && (
        <div className="mt-2 flex items-center justify-between border-t border-zinc-800/60 pt-2 font-mono text-[10px] text-zinc-500">
          {milestoneLabels.map((m) => (
            <span key={m.index}>{m.label}</span>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * 24-Hour Peak Traffic UTC distribution strip.
 */
export function HourlyDistributionStrip({
  hourlyDistribution,
}: {
  hourlyDistribution: HourlyPoint[];
}) {
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);

  const normalized = useMemo(() => {
    const byHour = new Map<number, number>();
    for (const entry of hourlyDistribution) {
      byHour.set(entry.hour, entry.clicks);
    }
    return Array.from({ length: 24 }, (_, hour) => ({
      hour,
      clicks: byHour.get(hour) ?? 0,
    }));
  }, [hourlyDistribution]);

  const totalHourly = normalized.reduce((sum, item) => sum + item.clicks, 0);
  const maxHourly = Math.max(1, ...normalized.map((item) => item.clicks));

  const peakHour = useMemo(() => {
    if (totalHourly === 0) return null;
    return normalized.reduce((best, curr) =>
      curr.clicks > best.clicks ? curr : best,
    );
  }, [normalized, totalHourly]);

  const activePoint =
    hoveredHour !== null ? (normalized[hoveredHour] ?? null) : null;

  return (
    <div className="obsidian-surface rounded-2xl border border-zinc-800/80 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock3 className="h-3.5 w-3.5 text-sky-400" />
          <h4 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            24-Hour Peak Traffic (UTC)
          </h4>
        </div>

        <div className="font-mono text-xs text-zinc-400">
          {activePoint ? (
            <span className="text-sky-300">
              {String(activePoint.hour).padStart(2, "0")}:00–
              {String(activePoint.hour).padStart(2, "0")}:59 UTC:{" "}
              {activePoint.clicks} clicks
            </span>
          ) : peakHour ? (
            <span className="text-zinc-400">
              Peak window:{" "}
              <strong className="text-sky-300">
                {String(peakHour.hour).padStart(2, "0")}:00 UTC
              </strong>{" "}
              ({peakHour.clicks} clicks)
            </span>
          ) : (
            <span className="text-zinc-500">No hourly activity yet</span>
          )}
        </div>
      </div>

      <div className="flex h-24 items-end gap-1 pt-3">
        {normalized.map((point) => {
          const heightPct =
            point.clicks === 0
              ? 6
              : Math.max(12, Math.round((point.clicks / maxHourly) * 100));
          const isActive = hoveredHour === point.hour;
          const isPeak =
            peakHour !== null &&
            peakHour.clicks > 0 &&
            point.hour === peakHour.hour;

          return (
            <div
              key={point.hour}
              className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
            >
              <button
                type="button"
                onMouseEnter={() => setHoveredHour(point.hour)}
                onMouseLeave={() =>
                  setHoveredHour((curr) => (curr === point.hour ? null : curr))
                }
                onFocus={() => setHoveredHour(point.hour)}
                onBlur={() =>
                  setHoveredHour((curr) => (curr === point.hour ? null : curr))
                }
                aria-label={`${String(point.hour).padStart(2, "0")}:00 UTC: ${point.clicks} clicks`}
                style={{ height: `${heightPct}%` }}
                className={cn(
                  "w-full min-w-[4px] cursor-pointer rounded-t-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400",
                  point.clicks > 0
                    ? isActive || isPeak
                      ? "bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.45)]"
                      : "bg-sky-500/70 hover:bg-sky-400"
                    : isActive
                      ? "bg-zinc-700"
                      : "bg-zinc-800/70",
                )}
              />
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex items-center justify-between border-t border-zinc-800/60 pt-2 font-mono text-[10px] text-zinc-500">
        <span>00:00</span>
        <span>06:00</span>
        <span>12:00</span>
        <span>18:00</span>
        <span>23:00 UTC</span>
      </div>
    </div>
  );
}
