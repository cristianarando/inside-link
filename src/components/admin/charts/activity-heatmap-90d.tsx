"use client";

import React, { useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DailySeriesPoint } from "@/server/services/analytics.service";
import { formatUtcFullDate } from "./analytics-formatters";

/**
 * 90-Day GitHub-style UTC activity heatmap.
 */
export function ActivityHeatmap90d({
  heatmap90d,
}: {
  heatmap90d: DailySeriesPoint[];
}) {
  const [activePoint, setActivePoint] = useState<DailySeriesPoint | null>(null);

  const { weeks, maxClicks, total90d } = useMemo(() => {
    if (heatmap90d.length === 0) {
      return {
        weeks: [] as Array<Array<DailySeriesPoint | null>>,
        maxClicks: 0,
        total90d: 0,
      };
    }

    const firstDate = new Date(`${heatmap90d[0]!.date}T00:00:00Z`);
    const leadingBlanks = Number.isNaN(firstDate.getTime())
      ? 0
      : firstDate.getUTCDay();

    const padded: Array<DailySeriesPoint | null> = [
      ...new Array<null>(leadingBlanks).fill(null),
      ...heatmap90d,
    ];
    while (padded.length % 7 !== 0) {
      padded.push(null);
    }

    const groupedWeeks: Array<Array<DailySeriesPoint | null>> = [];
    for (let i = 0; i < padded.length; i += 7) {
      groupedWeeks.push(padded.slice(i, i + 7));
    }

    let peak = 0;
    let total = 0;
    for (const point of heatmap90d) {
      total += point.clicks;
      if (point.clicks > peak) peak = point.clicks;
    }

    return { weeks: groupedWeeks, maxClicks: peak, total90d: total };
  }, [heatmap90d]);

  const getCellIntensityClass = (clicks: number) => {
    if (clicks <= 0 || maxClicks <= 0) {
      return "border-zinc-800/80 bg-[#141418]";
    }
    const ratio = clicks / maxClicks;
    if (ratio >= 0.75) {
      return "border-[rgba(var(--il-accent-rgb),0.75)] bg-[var(--il-accent)] shadow-[0_0_8px_rgba(var(--il-accent-rgb),0.35)]";
    }
    if (ratio >= 0.5) {
      return "border-[rgba(var(--il-accent-rgb),0.55)] bg-[rgba(var(--il-accent-rgb),0.75)]";
    }
    if (ratio >= 0.25) {
      return "border-[rgba(var(--il-accent-rgb),0.4)] bg-[rgba(var(--il-accent-rgb),0.45)]";
    }
    return "border-[rgba(var(--il-accent-rgb),0.25)] bg-[rgba(var(--il-accent-rgb),0.22)]";
  };

  return (
    <div className="obsidian-surface rounded-2xl border border-zinc-800/80 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-3.5 w-3.5 text-[var(--il-accent)]" />
          <h4 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            90-Day Activity Heatmap (UTC)
          </h4>
        </div>

        <div className="font-mono text-xs text-zinc-400">
          {activePoint ? (
            <span className="text-[var(--il-accent-muted)]">
              {formatUtcFullDate(activePoint.date)}: {activePoint.clicks} click
              {activePoint.clicks === 1 ? "" : "s"}
            </span>
          ) : (
            <span className="text-zinc-500">
              {total90d.toLocaleString("en-US")} clicks in last 90d
            </span>
          )}
        </div>
      </div>

      {weeks.length === 0 ? (
        <p className="py-6 text-center text-xs text-zinc-500">
          No 90-day activity data available yet.
        </p>
      ) : (
        <div className="overflow-x-auto pb-1">
          <div className="inline-flex min-w-full items-start gap-2">
            <div className="grid grid-rows-7 gap-1 pt-0.5 font-mono text-[9px] text-zinc-600">
              <span className="h-3 leading-3">Sun</span>
              <span className="h-3 leading-3">Mon</span>
              <span className="h-3 leading-3">Tue</span>
              <span className="h-3 leading-3">Wed</span>
              <span className="h-3 leading-3">Thu</span>
              <span className="h-3 leading-3">Fri</span>
              <span className="h-3 leading-3">Sat</span>
            </div>

            <div className="flex flex-1 justify-between gap-1">
              {weeks.map((week, weekIdx) => (
                <div key={weekIdx} className="grid grid-rows-7 gap-1">
                  {week.map((day, dayIdx) =>
                    day ? (
                      <button
                        key={day.date}
                        type="button"
                        onMouseEnter={() => setActivePoint(day)}
                        onMouseLeave={() =>
                          setActivePoint((curr) =>
                            curr?.date === day.date ? null : curr,
                          )
                        }
                        onFocus={() => setActivePoint(day)}
                        onBlur={() =>
                          setActivePoint((curr) =>
                            curr?.date === day.date ? null : curr,
                          )
                        }
                        title={`${day.date} (UTC): ${day.clicks} clicks`}
                        aria-label={`${day.date} UTC: ${day.clicks} clicks`}
                        className={cn(
                          "h-3 w-3 cursor-pointer rounded-[3px] border transition-transform hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--il-accent)]",
                          getCellIntensityClass(day.clicks),
                        )}
                      />
                    ) : (
                      <span
                        key={`blank-${weekIdx}-${dayIdx}`}
                        aria-hidden="true"
                        className="h-3 w-3"
                      />
                    ),
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="mt-2.5 flex items-center justify-between border-t border-zinc-800/60 pt-2 text-[10px] text-zinc-500">
        <span>Last 90 UTC days</span>
        <div className="flex items-center gap-1">
          <span>Less</span>
          <span className="h-2.5 w-2.5 rounded-[2px] border border-zinc-800 bg-[#141418]" />
          <span className="h-2.5 w-2.5 rounded-[2px] border border-[rgba(var(--il-accent-rgb),0.25)] bg-[rgba(var(--il-accent-rgb),0.22)]" />
          <span className="h-2.5 w-2.5 rounded-[2px] border border-[rgba(var(--il-accent-rgb),0.4)] bg-[rgba(var(--il-accent-rgb),0.45)]" />
          <span className="h-2.5 w-2.5 rounded-[2px] border border-[rgba(var(--il-accent-rgb),0.55)] bg-[rgba(var(--il-accent-rgb),0.75)]" />
          <span className="h-2.5 w-2.5 rounded-[2px] border border-[rgba(var(--il-accent-rgb),0.75)] bg-[var(--il-accent)]" />
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
