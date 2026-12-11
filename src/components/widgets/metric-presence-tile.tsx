"use client";

import React, { useEffect, useId, useMemo, useState } from "react";
import { Activity, ExternalLink, GitFork, Sparkles, Star } from "lucide-react";
import type { GitHubWidgetStats } from "@/app/api/v1/widgets/github/route";
import { STATUS_COLOR_STYLES } from "@/components/public-links/hero-header";
import type { ProWidgetsConfig, PublicSiteMetrics } from "@/lib/pro-widgets";
import type { StatusColor } from "@/lib/themes";
import { cn } from "@/lib/utils";

export interface MetricPresenceTileProps {
  config: ProWidgetsConfig["metricTile"];
  statusText: string | null;
  statusColor: StatusColor;
  statusHref: string | null;
  publicMetrics?: PublicSiteMetrics;
  className?: string;
}

export function MetricPresenceTile({
  config,
  statusText,
  statusColor,
  statusHref,
  publicMetrics,
  className,
}: MetricPresenceTileProps) {
  const gradId = useId().replace(/:/g, "");
  const [githubStats, setGithubStats] = useState<GitHubWidgetStats | null>(
    null,
  );
  const target = config.githubTarget?.trim() || "";

  useEffect(() => {
    if (!config.enabled || !target) return;
    let active = true;
    const cacheKey = `il_gh_widget_${target.toLowerCase()}`;

    Promise.resolve()
      .then(async () => {
        if (typeof window !== "undefined") {
          const cachedRaw = sessionStorage.getItem(cacheKey);
          if (cachedRaw) {
            const cached = JSON.parse(cachedRaw) as {
              exp: number;
              data: GitHubWidgetStats;
            };
            if (cached.exp > Date.now()) {
              return cached.data;
            }
          }
        }
        const res = await fetch(
          `/api/v1/widgets/github?target=${encodeURIComponent(target)}`,
        );
        if (!res.ok) return null;
        const json = (await res.json()) as GitHubWidgetStats;
        if (typeof window !== "undefined" && json.available) {
          sessionStorage.setItem(
            cacheKey,
            JSON.stringify({ exp: Date.now() + 5 * 60 * 1000, data: json }),
          );
        }
        return json;
      })
      .then((result) => {
        if (active && result && result.available) {
          setGithubStats(result);
        }
      })
      .catch(() => {
        // Silent degradation when offline or rate-limited
      });

    return () => {
      active = false;
    };
  }, [config.enabled, target]);

  const sparkline = useMemo(() => {
    const raw =
      publicMetrics?.dailySeries7d && publicMetrics.dailySeries7d.length > 0
        ? publicMetrics.dailySeries7d
        : [0, 0, 0, 0, 0, 0, 0];
    const pointsData = raw.length === 1 ? [raw[0]!, raw[0]!] : raw;
    const maxVal = Math.max(1, ...pointsData);
    const width = 120;
    const height = 34;
    const padY = 4;
    const stepX = width / Math.max(1, pointsData.length - 1);

    const coords = pointsData.map((val, idx) => {
      const x = Math.round(idx * stepX * 10) / 10;
      const y =
        Math.round(
          (height - padY - (val / maxVal) * (height - padY * 2)) * 10,
        ) / 10;
      return `${x},${y}`;
    });

    const linePath = `M ${coords.join(" L ")}`;
    const areaPath = `${linePath} L ${width},${height} L 0,${height} Z`;
    return { linePath, areaPath };
  }, [publicMetrics]);

  if (!config.enabled) {
    return null;
  }

  const showPresence = config.showPresence && Boolean(statusText?.trim());
  const showLiveStats = config.showLiveStats && Boolean(publicMetrics);
  const showCustom = Boolean(config.customValue?.trim());
  const showGithub = Boolean(target && githubStats?.available);

  if (!showPresence && !showLiveStats && !showCustom && !target) {
    return null;
  }

  const presenceStyle =
    STATUS_COLOR_STYLES[statusColor] ?? STATUS_COLOR_STYLES.emerald;

  return (
    <article
      aria-label="Live Metrics and Presence"
      className={cn(
        "il-themed-card relative flex min-w-0 flex-col justify-between gap-3 overflow-hidden rounded-2xl border p-4",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--il-accent-muted)]">
          <Activity className="h-3.5 w-3.5 text-[var(--il-accent)]" />
          <span>Live Telemetry &amp; Presence</span>
        </span>

        {showPresence && statusText ? (
          statusHref ? (
            <a
              href={statusHref}
              className="il-chip-idle inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition hover:border-[var(--il-accent)]"
            >
              <span className={cn("h-2 w-2 rounded-full", presenceStyle.dot)} />
              <span className="truncate max-w-44">{statusText}</span>
            </a>
          ) : (
            <span className="il-chip-idle inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium">
              <span className={cn("h-2 w-2 rounded-full", presenceStyle.dot)} />
              <span className="truncate max-w-44">{statusText}</span>
            </span>
          )
        ) : null}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-4">
          {showLiveStats && publicMetrics ? (
            <>
              <div>
                <p className="il-text-primary text-lg font-bold tracking-tight">
                  {publicMetrics.clicks7d.toLocaleString()}
                </p>
                <p className="il-text-subtle font-mono text-[10px] uppercase">
                  7d Clicks
                </p>
              </div>
              <div>
                <p className="il-text-primary text-lg font-bold tracking-tight">
                  {publicMetrics.publicLinksCount}
                </p>
                <p className="il-text-subtle font-mono text-[10px] uppercase">
                  Active ({publicMetrics.hubCount} HUB)
                </p>
              </div>
            </>
          ) : null}

          {showCustom && config.customValue ? (
            <div>
              <div className="flex items-baseline gap-1.5">
                <p className="il-text-primary text-lg font-bold tracking-tight">
                  {config.customValue}
                </p>
                {config.customDelta ? (
                  <span className="il-accent-pill rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold border">
                    {config.customDelta}
                  </span>
                ) : null}
              </div>
              <p className="il-text-subtle font-mono text-[10px] uppercase">
                {config.customLabel || "Highlight KPI"}
              </p>
            </div>
          ) : null}
        </div>

        {showLiveStats && publicMetrics ? (
          <svg
            viewBox="0 0 120 34"
            className="h-9 w-28 shrink-0 overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id={`spark-${gradId}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor="var(--il-accent)"
                  stopOpacity="0.38"
                />
                <stop
                  offset="100%"
                  stopColor="var(--il-accent)"
                  stopOpacity="0"
                />
              </linearGradient>
            </defs>
            <path d={sparkline.areaPath} fill={`url(#spark-${gradId})`} />
            <path
              d={sparkline.linePath}
              fill="none"
              stroke="var(--il-accent)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : null}
      </div>

      {showGithub && githubStats ? (
        <a
          href={githubStats.url || `https://github.com/${target}`}
          target="_blank"
          rel="noopener noreferrer"
          className="il-chip-idle flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-xs transition hover:border-[var(--il-accent)]"
        >
          <span className="flex items-center gap-1.5 font-mono truncate">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--il-accent)]" />
            <span className="truncate">{githubStats.fullName}</span>
          </span>
          <span className="flex shrink-0 items-center gap-2.5 font-mono text-[11px]">
            {githubStats.kind === "repo" ? (
              <>
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3 w-3 text-amber-400" />
                  {(githubStats.stars ?? 0).toLocaleString()}
                </span>
                <span className="inline-flex items-center gap-1 opacity-75">
                  <GitFork className="h-3 w-3" />
                  {(githubStats.forks ?? 0).toLocaleString()}
                </span>
              </>
            ) : (
              <span>
                {githubStats.repos ?? 0} repos · {githubStats.followers ?? 0}{" "}
                followers
              </span>
            )}
            <ExternalLink className="h-3 w-3 opacity-65" />
          </span>
        </a>
      ) : null}
    </article>
  );
}
