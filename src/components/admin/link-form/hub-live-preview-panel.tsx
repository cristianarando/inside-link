"use client";

import React, { useMemo, useState, useRef, useEffect } from "react";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import { renderHubDocumentHtml } from "@/components/hub/hub-document-renderer";
import {
  normalizeHubAppearance,
  type HubAppearance,
} from "@/lib/hub-appearance";
import { getCanonicalUrl } from "@/lib/env";
import type { LinkThemeOverride, ResolvedThemeTokens } from "@/lib/themes";
import type { LinkCategory } from "@/lib/types/link-dto";
import type { HubLinkItem } from "@/lib/validations/link.schema";

export type PreviewDeviceMode = "mobile" | "tablet" | "desktop";

/** True 1:1 live preview rendering the exact production HUB HTML inside a sandboxed iframe. */
export function HubLivePreviewPanel({
  categoryLabel,
  device,
  onDeviceChange,
  previewThemeTokens,
  linkTheme,
  category,
  slug,
  title,
  description,
  tags,
  hubLinks,
  hubAppearance,
}: {
  categoryLabel?: string;
  device: PreviewDeviceMode;
  onDeviceChange: (device: PreviewDeviceMode) => void;
  previewThemeTokens: ResolvedThemeTokens;
  linkTheme?: LinkThemeOverride | null;
  category: LinkCategory;
  slug?: string;
  title: string;
  description: string;
  tags?: string[];
  hubLinks: HubLinkItem[];
  hubAppearance?: HubAppearance | null;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 390, height: 570 });
  useEffect(() => {
    const target = viewport.current;
    if (!target) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0)
        setSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const previewHtml = useMemo(() => {
    const normalizedAppearance = normalizeHubAppearance(hubAppearance);
    const cleanSlug = slug?.trim() || "preview-hub";
    return renderHubDocumentHtml(
      {
        slug: cleanSlug,
        shortUrl: `${getCanonicalUrl()}/${cleanSlug}`,
        title: title.trim() || "Untitled HUB",
        description: description.trim() || null,
        hubLinks,
        category,
        tags: tags ?? [],
        theme: linkTheme ?? null,
        hubAppearance: normalizedAppearance,
        isPublic: false,
        isNoindex: true,
        hasPin: false,
      },
      {
        themeTokens: previewThemeTokens,
        previewMode: true,
        categoryLabel,
      },
    );
  }, [
    categoryLabel,
    hubAppearance,
    slug,
    hubLinks,
    title,
    description,
    category,
    tags,
    previewThemeTokens,
    linkTheme,
  ]);

  const width =
    device === "mobile"
      ? 390
      : device === "tablet"
        ? 768
        : Math.max(900, size.width);
  const scale = Math.min(1, size.width / width);
  return (
    <section className="hub-preview">
      <header>
        <h3>HUB page</h3>
        <div className="device-switch">
          {(
            [
              { id: "mobile", Icon: Smartphone },
              { id: "tablet", Icon: Tablet },
              { id: "desktop", Icon: Monitor },
            ] as const
          ).map(({ id, Icon }) => (
            <button
              key={id}
              type="button"
              aria-label={id + " preview"}
              title={id + " preview"}
              aria-pressed={device === id}
              onClick={() => onDeviceChange(id)}
            >
              <Icon size={15} />
            </button>
          ))}
        </div>
      </header>
      <div className="frame-stage" ref={viewport}>
        <div style={{ width: width * scale, height: "100%" }}>
          <iframe
            title="Live HUB page preview"
            srcDoc={previewHtml}
            sandbox="allow-scripts"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            style={{
              width,
              height: size.height / scale,
              transform: "scale(" + scale + ")",
              transformOrigin: "top left",
            }}
          />
        </div>
      </div>
    </section>
  );
}
