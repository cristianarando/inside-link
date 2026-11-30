"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  GitCompareArrows,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Badge, Button, Input } from "@/components/ui/primitives";
import type { PortfolioSyncResult } from "@/server/services/portfolio-sync.service";

export function PortfolioSyncSection() {
  const [sourceMode, setSourceMode] = useState<"url" | "json">("url");
  const [manifestUrl, setManifestUrl] = useState(
    "https://cristianarando.dev/links-manifest.json",
  );
  const [manifestJsonText, setManifestJsonText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [preview, setPreview] = useState<PortfolioSyncResult | null>(null);
  const [approvedSlugs, setApprovedSlugs] = useState<Set<string>>(new Set());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const buildPayload = (apply: boolean) => {
    const base: Record<string, unknown> = { apply };
    if (apply) {
      base.approvedSlugs = Array.from(approvedSlugs);
    }
    if (sourceMode === "url") {
      base.manifestUrl = manifestUrl.trim();
    } else {
      base.manifest = JSON.parse(manifestJsonText);
    }
    return base;
  };

  const handlePreview = async () => {
    if (isLoading || isApplying) return;
    setErrorMsg(null);
    setStatusMsg(null);

    let payload: Record<string, unknown>;
    try {
      payload = buildPayload(false);
    } catch {
      setErrorMsg("Inline manifest is not valid JSON.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/v1/links/sync-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        data?: PortfolioSyncResult;
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        setErrorMsg(json.error?.message || "Portfolio sync preview failed.");
        return;
      }
      setPreview(json.data);
      // Pre-select only brand-new items; conflicts always require explicit manual approval.
      setApprovedSlugs(
        new Set(
          json.data.items.filter((i) => i.status === "new").map((i) => i.slug),
        ),
      );
    } catch {
      setErrorMsg("Network error while fetching manifest preview.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyApproved = async () => {
    if (!preview || approvedSlugs.size === 0 || isApplying) return;
    setErrorMsg(null);
    setStatusMsg(null);

    let payload: Record<string, unknown>;
    try {
      payload = buildPayload(true);
    } catch {
      setErrorMsg("Inline manifest is not valid JSON.");
      return;
    }

    setIsApplying(true);
    try {
      const res = await fetch("/api/v1/links/sync-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        data?: PortfolioSyncResult;
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        setErrorMsg(json.error?.message || "Failed to apply sync changes.");
        return;
      }

      setPreview(json.data);
      setApprovedSlugs(new Set());
      setStatusMsg(
        `Applied approved updates cleanly: ${json.data.appliedCreatedCount} created, ${json.data.appliedUpdatedCount} updated (clicks & PINs preserved).`,
      );
    } catch {
      setErrorMsg("Network error while applying portfolio sync.");
    } finally {
      setIsApplying(false);
    }
  };

  const toggleSlug = (slug: string) => {
    setApprovedSlugs((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  };

  return (
    <section
      id="portfolio-sync"
      className="obsidian-surface space-y-5 rounded-2xl border border-zinc-800/90 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="il-accent-pill flex h-9 w-9 items-center justify-center rounded-xl border">
            <GitCompareArrows className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-white">
              Portfolio Manifest Preview Sync
            </h2>
            <p className="text-xs text-zinc-400">
              Non-destructive manual sync against canonical Astro{" "}
              <code className="text-zinc-300">links-manifest.json</code>{" "}
              (SSRF-checked, preserves PINs &amp; clicks).
            </p>
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setSourceMode("url")}
          className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
            sourceMode === "url"
              ? "border-[rgba(var(--il-accent-rgb),0.55)] bg-[var(--il-elevated)] text-white"
              : "border-zinc-800 bg-[var(--il-canvas)] text-zinc-400"
          }`}
        >
          Allowlisted Manifest URL
        </button>
        <button
          type="button"
          onClick={() => setSourceMode("json")}
          className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
            sourceMode === "json"
              ? "border-[rgba(var(--il-accent-rgb),0.55)] bg-[var(--il-elevated)] text-white"
              : "border-zinc-800 bg-[var(--il-canvas)] text-zinc-400"
          }`}
        >
          Paste Manifest JSON
        </button>
      </div>

      {sourceMode === "url" ? (
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-zinc-300">
            Manifest URL (HTTPS allowlisted origin only)
          </label>
          <Input
            type="url"
            value={manifestUrl}
            onChange={(e) => setManifestUrl(e.target.value)}
            placeholder="https://cristianarando.dev/links-manifest.json"
            className="font-mono text-xs"
          />
        </div>
      ) : (
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-zinc-300">
            Portfolio Manifest v1.0 JSON
          </label>
          <textarea
            rows={5}
            value={manifestJsonText}
            onChange={(e) => setManifestJsonText(e.target.value)}
            placeholder='{ "version": "1.0", "generatedAt": "...", "canonicalOrigin": "https://cristianarando.dev", "items": [...] }'
            className="w-full rounded-xl border border-zinc-800 bg-[var(--il-canvas)] p-3 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-[rgba(var(--il-accent-rgb),0.55)] focus:outline-none"
          />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handlePreview}
          disabled={isLoading || isApplying}
        >
          {isLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          {isLoading ? "Checking Manifest..." : "Preview Sync Diff"}
        </Button>

        {preview && preview.newCount + preview.conflictCount > 0 && (
          <button
            type="button"
            onClick={handleApplyApproved}
            disabled={approvedSlugs.size === 0 || isApplying}
            className="il-accent-btn inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:pointer-events-none disabled:opacity-45"
          >
            {isApplying ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : null}
            Apply Selected ({approvedSlugs.size})
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-950/35 p-3 text-xs text-red-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {statusMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-950/30 p-3 text-xs text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{statusMsg}</span>
        </div>
      )}

      {preview && (
        <div className="space-y-3 rounded-xl border border-zinc-800 bg-[var(--il-canvas)]/80 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-zinc-200">
              Manifest v{preview.manifestVersion} · {preview.totalItems} items
            </span>
            <div className="flex gap-1.5">
              <Badge variant="emerald">{preview.newCount} new</Badge>
              <Badge variant="amber">{preview.conflictCount} conflicts</Badge>
              <Badge variant="default">
                {preview.unchangedCount} unchanged
              </Badge>
            </div>
          </div>

          <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
            {preview.items.map((item) => {
              const actionable = item.status !== "unchanged";
              const checked = approvedSlugs.has(item.slug);
              return (
                <div
                  key={item.slug}
                  className="space-y-1.5 rounded-lg border border-zinc-800/80 bg-[var(--il-card)]/70 p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex min-w-0 cursor-pointer items-center gap-2">
                      {actionable && (
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSlug(item.slug)}
                          aria-label={`Approve sync for /${item.slug}`}
                          className="accent-emerald-500"
                        />
                      )}
                      <code className="font-mono text-zinc-200">
                        /{item.slug}
                      </code>
                      <span className="truncate text-zinc-400">
                        {item.title}
                      </span>
                    </label>
                    <Badge
                      variant={
                        item.status === "new"
                          ? "emerald"
                          : item.status === "conflict"
                            ? "amber"
                            : "default"
                      }
                    >
                      {item.status}
                    </Badge>
                  </div>

                  {item.diffs.length > 0 && (
                    <div className="space-y-0.5 pl-5 font-mono text-[10px] text-zinc-400">
                      {item.diffs.map((d) => (
                        <p key={d.field} className="truncate">
                          {d.field}:{" "}
                          <span className="text-red-300">
                            {d.currentValue ?? "null"}
                          </span>{" "}
                          →{" "}
                          <span className="text-emerald-300">
                            {d.incomingValue ?? "null"}
                          </span>
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
