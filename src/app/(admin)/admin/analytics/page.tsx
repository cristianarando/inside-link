"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BarChart3, Download, RefreshCw } from "lucide-react";
import {
  AnalyticsOverviewGrid,
  exportAnalyticsSummaryCsv,
} from "@/components/admin/charts/analytics-charts";
import { Button, Skeleton } from "@/components/ui/primitives";
import type {
  AnalyticsRange,
  AnalyticsSummaryDTO,
} from "@/server/services/analytics.service";

const RANGES: { value: AnalyticsRange; label: string }[] = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
];

export default function GlobalAnalyticsPage() {
  const [range, setRange] = useState<AnalyticsRange>("30d");
  const [summary, setSummary] = useState<AnalyticsSummaryDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshNonce, setRefreshNonce] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    fetch(`/api/v1/links/overview/analytics?range=${range}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) return;
        const json = (await res.json()) as { data: AnalyticsSummaryDTO };
        setSummary(json.data);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [range, refreshNonce]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
        <div className="space-y-1">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 transition hover:text-[var(--il-accent-muted)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to link manager
          </Link>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[var(--il-accent)]" />
            <h1 className="text-xl font-semibold tracking-tight text-white">
              Global Telemetry &amp; Analytics 3.0
            </h1>
          </div>
          <p className="text-xs text-zinc-400">
            Privacy-first 90-day activity heatmap, 24h UTC peak distribution,
            top cities, and live zero-PII click stream.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-zinc-800 bg-[#111114] p-1">
            {RANGES.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRange(opt.value)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  range === opt.value
                    ? "bg-[var(--il-accent)] font-semibold text-[var(--il-accent-text)]"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={loading}
            onClick={() => setRefreshNonce((n) => n + 1)}
            aria-label="Refresh analytics"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? "animate-spin text-[var(--il-accent)]" : ""}`}
            />
            Refresh
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="md"
            disabled={loading || !summary}
            onClick={() => {
              if (summary) {
                exportAnalyticsSummaryCsv(summary, "analytics-overview");
              }
            }}
          >
            <Download className="h-4 w-4 text-[var(--il-accent)]" />
            Export CSV
          </Button>
        </div>
      </div>

      {loading || !summary ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
          <Skeleton className="h-48 w-full" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        </div>
      ) : (
        <AnalyticsOverviewGrid summary={summary} />
      )}
    </div>
  );
}
