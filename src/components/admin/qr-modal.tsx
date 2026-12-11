"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  QrCode,
  Tag,
} from "lucide-react";
import { Button, DialogModal, Input, Switch } from "@/components/ui/primitives";
import { buildCanonicalQrTargetUrl, generateQrCodeSvg } from "@/lib/qr-svg";
import { getContrastRatio } from "@/lib/themes";
import type { LinkDTO } from "@/lib/types/link-dto";

export interface QrCodeModalProps {
  open: boolean;
  link: LinkDTO | null;
  onClose: () => void;
}

const COLOR_PRESETS = [
  { label: "Classic Dark", dark: "#09090b", light: "#ffffff" },
  { label: "Emerald Pro", dark: "#064e3b", light: "#ecfdf5" },
  { label: "Midnight Indigo", dark: "#1e1b4b", light: "#eef2ff" },
  { label: "Kinetic Ember", dark: "#c2410c", light: "#fff7ed" },
  { label: "Crimson Noir", dark: "#9f1239", light: "#fff1f2" },
  { label: "Violet Pulse", dark: "#5b21b6", light: "#f5f3ff" },
  { label: "Obsidian Gold", dark: "#78350f", light: "#fffbeb" },
  { label: "Pure Minimal", dark: "#18181b", light: "#f4f4f5" },
];

const REF_PRESETS = [
  { label: "None", value: "" },
  { label: "?ref=cv", value: "cv" },
  { label: "?ref=linkedin", value: "linkedin" },
  { label: "?ref=github", value: "github" },
  { label: "?ref=qr", value: "qr" },
];

function svgToPngDataUrl(svgString: string, size = 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") {
      return resolve("");
    }
    const img = new Image();
    const svgBlob = new Blob([svgString], {
      type: "image/svg+xml;charset=utf-8",
    });
    const url = URL.createObjectURL(svgBlob);
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        return reject(new Error("Canvas context 2D not available"));
      }
      ctx.drawImage(img, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });
}

export function QrCodeModal({ open, link, onClose }: QrCodeModalProps) {
  const [darkColor, setDarkColor] = useState("#09090b");
  const [lightColor, setLightColor] = useState("#ffffff");
  const [includeBadge, setIncludeBadge] = useState(true);
  const [refParam, setRefParam] = useState("");
  const [svgMarkup, setSvgMarkup] = useState<string>("");
  const [pngDataUrl, setPngDataUrl] = useState<string>("");
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    setRefParam("");
    setCopiedUrl(false);
  }, [link?.id, open]);

  const normalizedRef = refParam
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "");

  const targetSlugWithRef = link
    ? normalizedRef
      ? `${link.slug}?ref=${encodeURIComponent(normalizedRef)}`
      : link.slug
    : "";

  useEffect(() => {
    if (!open || !link) return;
    let active = true;

    generateQrCodeSvg({
      slug: targetSlugWithRef,
      darkColor,
      lightColor,
      includeCenterBadge: includeBadge,
      sizePx: 1024,
    })
      .then(async (svg) => {
        if (!active) return;
        setSvgMarkup(svg);
        try {
          const png = await svgToPngDataUrl(svg, 1024);
          if (active) setPngDataUrl(png);
        } catch {
          if (active) setPngDataUrl("");
        }
      })
      .catch((err) => {
        console.error("Failed to generate QR code:", err);
      });

    return () => {
      active = false;
    };
  }, [open, link, targetSlugWithRef, darkColor, lightColor, includeBadge]);

  if (!link) return null;

  const canonicalUrl = buildCanonicalQrTargetUrl(targetSlugWithRef);
  const fileSuffix = normalizedRef ? `-${normalizedRef}` : "";

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(canonicalUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleDownloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `qr-${link.slug}${fileSuffix}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = () => {
    if (!pngDataUrl) return;
    const a = document.createElement("a");
    a.href = pngDataUrl;
    a.download = `qr-${link.slug}${fileSuffix}-1024px.png`;
    a.click();
  };

  return (
    <DialogModal
      open={open}
      onClose={onClose}
      title={`QR Code — /${link.slug}`}
      description="Canonical QR code with Level H (30%) error correction and optional campaign attribution."
      maxWidthClass="max-w-md"
    >
      <div className="flex flex-col items-center gap-4">
        <div className="flex h-60 w-60 items-center justify-center overflow-hidden rounded-2xl border border-zinc-800 bg-white p-3 shadow-inner">
          {svgMarkup ? (
            <div
              className="h-full w-full [&>svg]:h-full [&>svg]:w-full"
              dangerouslySetInnerHTML={{ __html: svgMarkup }}
            />
          ) : (
            <QrCode className="h-10 w-10 animate-pulse text-zinc-400" />
          )}
        </div>

        {/* Copyable canonical target URL */}
        <div className="flex w-full items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-[#111114] px-3 py-2">
          <code className="min-w-0 flex-1 truncate font-mono text-xs text-[var(--il-accent-muted)]">
            {canonicalUrl}
          </code>
          <button
            type="button"
            onClick={handleCopyUrl}
            aria-label="Copy QR target URL"
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-zinc-800 bg-[#09090b] px-2 py-1 text-[11px] font-medium text-zinc-300 transition hover:border-[rgba(var(--il-accent-rgb),0.45)] hover:text-[var(--il-accent-muted)]"
          >
            {copiedUrl ? (
              <>
                <Check className="h-3 w-3 text-[var(--il-accent)]" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                Copy
              </>
            )}
          </button>
        </div>

        {/* Campaign / UTM ?ref= attribution chips */}
        <div className="w-full space-y-2.5 rounded-xl border border-zinc-800/80 bg-[#111114]/70 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
            <Tag className="h-3.5 w-3.5 text-[var(--il-accent)]" />
            <span>Campaign Attribution (?ref=)</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {REF_PRESETS.map((chip) => {
              const active = normalizedRef === chip.value;
              return (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => setRefParam(chip.value)}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
                    active
                      ? "il-accent-pill"
                      : "border-zinc-800 bg-[#09090b] text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
          <Input
            type="text"
            value={refParam}
            onChange={(e) => setRefParam(e.target.value)}
            placeholder="Custom ref (e.g. portfolio, conference)"
            aria-label="Custom ref attribution parameter"
            className="py-1.5 font-mono text-xs"
          />
        </div>

        {/* Color & badge options */}
        <div className="w-full space-y-3 rounded-xl border border-zinc-800/80 bg-[#111114]/70 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-300">
              QR Studio Palette
            </span>
            <span className="font-mono text-[10px] text-zinc-400">
              Contrast {getContrastRatio(darkColor, lightColor)}:1
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {COLOR_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setDarkColor(preset.dark);
                  setLightColor(preset.light);
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] transition ${
                  darkColor.toLowerCase() === preset.dark &&
                  lightColor.toLowerCase() === preset.light
                    ? "il-accent-pill"
                    : "border-zinc-800 bg-[#09090b] text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full border border-white/20"
                  style={{ backgroundColor: preset.dark }}
                  aria-hidden="true"
                />
                {preset.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-0.5">
            <label className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-[#09090b] px-2.5 py-1.5 text-xs text-zinc-300">
              <span>Foreground</span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-400">
                {darkColor}
                <input
                  type="color"
                  value={darkColor}
                  onChange={(e) => setDarkColor(e.target.value)}
                  aria-label="Custom QR foreground color"
                  className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </span>
            </label>
            <label className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-[#09090b] px-2.5 py-1.5 text-xs text-zinc-300">
              <span>Background</span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-400">
                {lightColor}
                <input
                  type="color"
                  value={lightColor}
                  onChange={(e) => setLightColor(e.target.value)}
                  aria-label="Custom QR background color"
                  className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </span>
            </label>
          </div>

          {getContrastRatio(darkColor, lightColor) < 3 ? (
            <p className="flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-950/30 px-2.5 py-1.5 text-[11px] text-amber-200">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              Low contrast (&lt; 3.0:1) may prevent cameras from scanning
              reliably.
            </p>
          ) : null}

          <div className="flex items-center justify-between border-t border-zinc-800/70 pt-2">
            <div>
              <span className="block text-xs text-zinc-300">
                Embed InsideLink monogram mark
              </span>
              <span className="text-[10px] text-zinc-500">
                Protected by Level H (30%) error correction
              </span>
            </div>
            <Switch
              checked={includeBadge}
              onCheckedChange={setIncludeBadge}
              ariaLabel="Embed InsideLink mark in QR code"
            />
          </div>
        </div>

        <div className="flex w-full gap-2.5">
          <Button
            type="button"
            variant="secondary"
            className="flex-1"
            onClick={handleDownloadSvg}
          >
            <Download className="h-4 w-4" />
            Download SVG
          </Button>
          <Button
            type="button"
            variant="primary"
            className="flex-1"
            onClick={handleDownloadPng}
          >
            <Download className="h-4 w-4" />
            Download PNG (1024px)
          </Button>
        </div>
      </div>
    </DialogModal>
  );
}
