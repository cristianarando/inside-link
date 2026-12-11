"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Code2,
  Coffee,
  CopyPlus,
  FolderGit2,
  Image as ImageIcon,
  Link2,
  Plus,
  Sparkles,
  StickyNote,
  Trash2,
} from "lucide-react";
import { IconPicker } from "./icon-picker";
import {
  BrandSpotifySvg,
  BrandYouTubeSvg,
  LinkIcon,
} from "@/components/ui/icons";
import {
  Badge,
  Button,
  Input,
  type BadgeVariant,
} from "@/components/ui/primitives";
import {
  parseGitHubRepoUrl,
  parseSpotifyEmbed,
  parseYouTubeEmbed,
} from "@/lib/embed-parsers";
import {
  classifyEditorialImageOrigin,
  HUB_COVER_FITS,
  isSafeEditorialImageUrl,
  LOCAL_COVER_ASSET_OPTIONS,
  validateEditorialImageUrl,
  type HubCoverFit,
} from "@/lib/hub-appearance";
import {
  buildHubBlocksFromTemplate,
  HUB_TEMPLATES,
  makeHubBlockId,
  type HubTemplateId,
} from "@/lib/hub-templates";
import {
  CALLOUT_TONES,
  HUB_BLOCK_KINDS,
  type CalloutTone,
  type HubBlockKind,
  type HubLinkItem,
} from "@/lib/validations/link.schema";

export interface HubLinksEditorProps {
  items: HubLinkItem[];
  onChange: (next: HubLinkItem[]) => void;
}

const KIND_META: Record<
  HubBlockKind,
  {
    label: string;
    shortLabel: string;
    badgeVariant: BadgeVariant;
    defaultIcon: string;
  }
> = {
  button: {
    label: "Action Button",
    shortLabel: "Button",
    badgeVariant: "emerald",
    defaultIcon: "external-link",
  },
  "github-repo": {
    label: "GitHub Repo",
    shortLabel: "GitHub",
    badgeVariant: "default",
    defaultIcon: "github",
  },
  image: {
    label: "Image Block",
    shortLabel: "Image",
    badgeVariant: "sky",
    defaultIcon: "image",
  },
  youtube: {
    label: "YouTube Video",
    shortLabel: "YouTube",
    badgeVariant: "danger",
    defaultIcon: "youtube",
  },
  spotify: {
    label: "Spotify Player",
    shortLabel: "Spotify",
    badgeVariant: "success",
    defaultIcon: "spotify",
  },
  code: {
    label: "Code Snippet",
    shortLabel: "Code",
    badgeVariant: "sky",
    defaultIcon: "terminal",
  },
  callout: {
    label: "Callout Note",
    shortLabel: "Callout",
    badgeVariant: "amber",
    defaultIcon: "sparkles",
  },
  note: {
    label: "Readable Note",
    shortLabel: "Note",
    badgeVariant: "sky",
    defaultIcon: "file-text",
  },
  donation: {
    label: "Support / Tip",
    shortLabel: "Tip / Coffee",
    badgeVariant: "emerald",
    defaultIcon: "sparkles",
  },
};

function extractSpotifyUrlFromInput(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("<")) {
    const srcMatch = trimmed.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
    if (srcMatch?.[1]) return srcMatch[1].trim();
  }
  return raw;
}

const GENERIC_SPOTIFY_LABEL_REGEX =
  /^spotify(?:\s+(?:track|album|playlist|episode|show|artist|player|embed))?$/i;

function createEmptyBlock(kind: HubBlockKind): HubLinkItem {
  const meta = KIND_META[kind];
  if (kind === "image") {
    return {
      id: makeHubBlockId("img"),
      kind,
      label: "Image",
      sublabel: null,
      imageUrl: "",
      imageAlt: "",
      caption: null,
      imageFit: "cover",
      icon: meta.defaultIcon,
      variant: "outline",
    };
  }
  if (kind === "code") {
    return {
      id: makeHubBlockId("code"),
      kind,
      label: "Code Snippet",
      sublabel: null,
      icon: meta.defaultIcon,
      variant: "secondary",
      codeLanguage: "",
      codeText: "",
    };
  }
  if (kind === "callout") {
    return {
      id: makeHubBlockId("callout"),
      kind,
      label: "Callout",
      sublabel: "",
      icon: meta.defaultIcon,
      variant: "secondary",
      calloutTone: "info",
    };
  }
  if (kind === "note") {
    return {
      id: makeHubBlockId("note"),
      kind,
      label: "Note",
      sublabel: null,
      noteContent: "",
      icon: meta.defaultIcon,
      variant: "secondary",
    };
  }
  if (kind === "donation") {
    return {
      id: makeHubBlockId("tip"),
      kind,
      label: "Buy Me a Coffee",
      sublabel: "Support my open-source work",
      url: "https://buymeacoffee.com/",
      donationBadge: "Support",
      icon: meta.defaultIcon,
      variant: "primary",
    };
  }
  if (kind === "spotify") {
    return {
      id: makeHubBlockId("sp"),
      kind,
      label: "Spotify Track",
      sublabel: null,
      url: "",
      icon: meta.defaultIcon,
      variant: "secondary",
    };
  }
  return {
    id: makeHubBlockId("hub"),
    kind,
    label: "",
    sublabel: null,
    url: "",
    icon: meta.defaultIcon,
    variant: kind === "button" ? "secondary" : "primary",
  };
}

function renderKindIcon(kind: HubBlockKind) {
  switch (kind) {
    case "github-repo":
      return <FolderGit2 className="h-3 w-3" />;
    case "image":
      return <ImageIcon className="h-3 w-3" />;
    case "youtube":
      return <BrandYouTubeSvg className="h-3 w-3" />;
    case "spotify":
      return <BrandSpotifySvg className="h-3 w-3" />;
    case "code":
      return <Code2 className="h-3 w-3" />;
    case "callout":
      return <AlertTriangle className="h-3 w-3" />;
    case "note":
      return <StickyNote className="h-3 w-3" />;
    case "donation":
      return <Coffee className="h-3 w-3" />;
    case "button":
    default:
      return <Link2 className="h-3 w-3" />;
  }
}

export function HubLinksEditor({ items, onChange }: HubLinksEditorProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedTemplate, setSelectedTemplate] =
    useState<HubTemplateId>("project-showcase");
  const [templateHasDemo, setTemplateHasDemo] = useState(true);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);

  const applyTemplateNow = () => {
    const blocks = buildHubBlocksFromTemplate(selectedTemplate, {
      hasLiveDemo: templateHasDemo,
    });
    onChange(blocks);
    setConfirmReplaceOpen(false);
  };

  const handleApplyTemplateClick = () => {
    if (items.length > 0) {
      setConfirmReplaceOpen(true);
    } else {
      applyTemplateNow();
    }
  };

  const handleAdd = (kind: HubBlockKind = "button") => {
    if (items.length >= 12) return;
    const block = createEmptyBlock(kind);
    onChange([...items, block]);
    setExpandedId(block.id);
  };

  const handleUpdate = (index: number, patch: Partial<HubLinkItem>) => {
    onChange(
      items.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
    );
  };

  const handleKindChange = (index: number, nextKind: HubBlockKind) => {
    const existing = items[index];
    if (!existing) return;
    const meta = KIND_META[nextKind];
    const base: HubLinkItem = {
      ...existing,
      kind: nextKind,
      icon: meta.defaultIcon,
    };

    if (nextKind === "code") {
      base.url = undefined;
      base.codeLanguage = existing.codeLanguage || "typescript";
      base.codeText = existing.codeText || "";
      base.calloutTone = null;
      base.imageUrl = null;
      base.imageAlt = null;
      base.caption = null;
      base.imageFit = null;
    } else if (nextKind === "callout") {
      base.url = undefined;
      base.calloutTone = existing.calloutTone || "info";
      base.sublabel = existing.sublabel || "";
      base.codeText = null;
      base.codeLanguage = null;
      base.imageUrl = null;
      base.imageAlt = null;
      base.caption = null;
      base.imageFit = null;
    } else if (nextKind === "image") {
      base.url = existing.url || undefined;
      base.imageUrl = existing.imageUrl ?? "";
      base.imageAlt = existing.imageAlt ?? "";
      base.caption = existing.caption ?? null;
      base.imageFit = existing.imageFit ?? "cover";
      base.codeText = null;
      base.codeLanguage = null;
      base.calloutTone = null;
    } else {
      base.url = existing.url ?? "";
      base.codeText = null;
      base.codeLanguage = null;
      base.calloutTone = null;
      base.imageUrl = null;
      base.imageAlt = null;
      base.caption = null;
      base.imageFit = null;
    }

    handleUpdate(index, base);
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const current = next[index]!;
    next[index] = next[target]!;
    next[target] = current;
    onChange(next);
  };

  const handleDuplicate = (index: number) => {
    if (items.length >= 12) return;
    const source = items[index];
    if (!source) return;
    const clone: HubLinkItem = {
      ...source,
      id: makeHubBlockId("hub"),
      label: `${source.label} (Copy)`.slice(0, 80),
    };
    const next = [...items];
    next.splice(index + 1, 0, clone);
    onChange(next);
  };

  const handleRemove = (index: number) => {
    if (items.length <= 1) return;
    onChange(items.filter((_, idx) => idx !== index));
  };

  return (
    <div className="space-y-3 rounded-xl border border-zinc-800/90 bg-[#111114]/70 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-zinc-300">
          Actions and blocks · {items.length}/12
        </span>
        <div className="flex flex-wrap items-center gap-1">
          {HUB_BLOCK_KINDS.map((kind) => (
            <Button
              key={kind}
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => handleAdd(kind)}
              disabled={items.length >= 12}
              className="px-2 py-1 text-[11px]"
            >
              <Plus className="h-3 w-3 text-zinc-400" />
              {KIND_META[kind].shortLabel}
            </Button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {items.map((item, idx) => {
          const kind: HubBlockKind = item.kind ?? "button";
          const meta = KIND_META[kind];

          const githubInfo =
            kind === "github-repo" && item.url
              ? parseGitHubRepoUrl(item.url)
              : null;
          const youtubeInfo =
            kind === "youtube" && item.url ? parseYouTubeEmbed(item.url) : null;
          const spotifyInfo =
            kind === "spotify" && item.url ? parseSpotifyEmbed(item.url) : null;

          return (
            <div
              key={item.id}
              className="space-y-2.5 rounded-xl border border-zinc-800 bg-[#09090b]/85 p-3"
            >
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  className="block-summary"
                  aria-expanded={expandedId === item.id}
                  onClick={() =>
                    setExpandedId(expandedId === item.id ? null : item.id)
                  }
                >
                  <LinkIcon
                    name={item.icon || meta.defaultIcon}
                    className="h-4 w-4 shrink-0"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] text-zinc-500">
                        #{idx + 1}
                      </span>
                      <Badge
                        variant={meta.badgeVariant}
                        className="px-1.5 py-0 text-[10px]"
                      >
                        {meta.shortLabel}
                      </Badge>
                      <strong className="truncate">
                        {item.label || meta.label}
                      </strong>
                    </span>
                    <small>
                      {item.url || item.imageUrl || item.sublabel || meta.label}
                    </small>
                  </span>
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleMove(idx, -1)}
                    disabled={idx === 0}
                    title="Move up"
                    aria-label={`Move block ${idx + 1} up`}
                    className="cursor-pointer rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-white disabled:pointer-events-none disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(idx, 1)}
                    disabled={idx === items.length - 1}
                    title="Move down"
                    aria-label={`Move block ${idx + 1} down`}
                    className="cursor-pointer rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-white disabled:pointer-events-none disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(idx)}
                    disabled={items.length >= 12}
                    title="Duplicate block"
                    aria-label={`Duplicate block ${idx + 1}`}
                    className="cursor-pointer rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-white disabled:pointer-events-none disabled:opacity-30"
                  >
                    <CopyPlus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(idx)}
                    disabled={items.length <= 1}
                    title="Remove block"
                    aria-label={`Remove block ${idx + 1}`}
                    className="cursor-pointer rounded-lg p-1.5 text-zinc-500 transition hover:bg-red-950/50 hover:text-red-300 disabled:pointer-events-none disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {expandedId === item.id && (
                <>
                  <Badge variant={meta.badgeVariant}>
                    {renderKindIcon(kind)} {meta.label}
                  </Badge>{" "}
                  <select
                    value={kind}
                    onChange={(e) =>
                      handleKindChange(idx, e.target.value as HubBlockKind)
                    }
                    aria-label={`Block ${idx + 1} kind`}
                    className="h-7 rounded-lg border border-zinc-800 bg-[#111114] px-2 text-[11px] text-zinc-200 focus:border-zinc-300/60 focus:outline-none"
                  >
                    {HUB_BLOCK_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {KIND_META[k].label}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                    <div
                      className={
                        kind === "code" || kind === "callout"
                          ? "sm:col-span-6"
                          : "sm:col-span-5"
                      }
                    >
                      <Input
                        required
                        maxLength={80}
                        placeholder={
                          kind === "code"
                            ? "Snippet title (e.g. Install CLI)"
                            : kind === "callout"
                              ? "Callout heading"
                              : kind === "note"
                                ? "Note title (e.g. Release Notes)"
                                : kind === "donation"
                                  ? "Support CTA (e.g. Buy Me a Coffee)"
                                  : "Label (e.g. Live Demo)"
                        }
                        aria-label={`Block ${idx + 1} label`}
                        value={item.label}
                        onChange={(e) =>
                          handleUpdate(idx, { label: e.target.value })
                        }
                        className="text-xs"
                      />
                    </div>

                    {kind === "button" ||
                    kind === "github-repo" ||
                    kind === "youtube" ||
                    kind === "spotify" ||
                    kind === "donation" ? (
                      <div className="sm:col-span-7">
                        <Input
                          required
                          type="url"
                          placeholder={
                            kind === "github-repo"
                              ? "https://github.com/owner/repo"
                              : kind === "youtube"
                                ? "https://www.youtube.com/watch?v=..."
                                : kind === "spotify"
                                  ? "https://open.spotify.com/track/... (or paste iframe)"
                                  : kind === "donation"
                                    ? "https://buymeacoffee.com/... or https://ko-fi.com/..."
                                    : "https://..."
                          }
                          aria-label={`Block ${idx + 1} URL`}
                          value={item.url ?? ""}
                          onChange={(e) => {
                            if (kind === "spotify") {
                              const nextUrl = extractSpotifyUrlFromInput(
                                e.target.value,
                              );
                              const parsed = parseSpotifyEmbed(nextUrl);
                              const patch: Partial<HubLinkItem> = {
                                url: nextUrl,
                              };
                              if (
                                parsed &&
                                (!item.label.trim() ||
                                  GENERIC_SPOTIFY_LABEL_REGEX.test(
                                    item.label.trim(),
                                  ))
                              ) {
                                patch.label = `Spotify ${parsed.entityType.charAt(0).toUpperCase()}${parsed.entityType.slice(1)}`;
                              }
                              handleUpdate(idx, patch);
                            } else {
                              handleUpdate(idx, { url: e.target.value });
                            }
                          }}
                          className="font-mono text-xs"
                        />
                      </div>
                    ) : kind === "image" ? (
                      <div className="sm:col-span-7">
                        <Input
                          type="url"
                          placeholder="Optional target URL (https://...)"
                          aria-label={`Block ${idx + 1} optional target URL`}
                          value={item.url ?? ""}
                          onChange={(e) =>
                            handleUpdate(idx, {
                              url: e.target.value ? e.target.value : undefined,
                            })
                          }
                          className="font-mono text-xs"
                        />
                      </div>
                    ) : kind === "code" ? (
                      <div className="sm:col-span-6">
                        <Input
                          maxLength={24}
                          placeholder="Language (e.g. typescript, bash, sql)"
                          aria-label={`Block ${idx + 1} code language`}
                          value={item.codeLanguage ?? ""}
                          onChange={(e) =>
                            handleUpdate(idx, { codeLanguage: e.target.value })
                          }
                          className="font-mono text-xs"
                        />
                      </div>
                    ) : kind === "note" ? (
                      <div className="sm:col-span-7">
                        <Input
                          maxLength={120}
                          placeholder="Short card preview summary (optional)"
                          aria-label={`Block ${idx + 1} note preview`}
                          value={item.sublabel ?? ""}
                          onChange={(e) =>
                            handleUpdate(idx, {
                              sublabel: e.target.value ? e.target.value : null,
                            })
                          }
                          className="text-xs"
                        />
                      </div>
                    ) : (
                      <div className="sm:col-span-6">
                        <select
                          value={item.calloutTone ?? "info"}
                          onChange={(e) =>
                            handleUpdate(idx, {
                              calloutTone: e.target.value as CalloutTone,
                            })
                          }
                          aria-label={`Block ${idx + 1} callout variant`}
                          className="h-9 w-full rounded-xl border border-zinc-800 bg-[#111114] px-3 text-xs text-zinc-200 focus:border-zinc-300/60 focus:outline-none"
                        >
                          {CALLOUT_TONES.map((tone) => (
                            <option key={tone} value={tone}>
                              Variant:{" "}
                              {tone.charAt(0).toUpperCase() + tone.slice(1)}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                  {kind === "note" ? (
                    <textarea
                      required
                      maxLength={4000}
                      rows={4}
                      placeholder="Write full note content shown in the HUB note reader dialog..."
                      aria-label={`Block ${idx + 1} full note content`}
                      value={item.noteContent ?? ""}
                      onChange={(e) =>
                        handleUpdate(idx, { noteContent: e.target.value })
                      }
                      className="w-full rounded-xl border border-zinc-800 bg-[#111114]/90 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-300/60 focus:outline-none"
                    />
                  ) : kind === "donation" ? (
                    <div className="space-y-2 rounded-lg border border-zinc-800/80 bg-[#111114]/60 p-2.5">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <Input
                          maxLength={40}
                          placeholder="Pill badge (e.g. $3 Coffee, 0% FEE)"
                          aria-label={`Block ${idx + 1} donation badge`}
                          value={item.donationBadge ?? ""}
                          onChange={(e) =>
                            handleUpdate(idx, {
                              donationBadge: e.target.value
                                ? e.target.value
                                : null,
                            })
                          }
                          className="text-xs"
                        />
                        <Input
                          maxLength={120}
                          placeholder="Optional subtitle (e.g. Support maintenance)"
                          aria-label={`Block ${idx + 1} donation subtitle`}
                          value={item.sublabel ?? ""}
                          onChange={(e) =>
                            handleUpdate(idx, {
                              sublabel: e.target.value ? e.target.value : null,
                            })
                          }
                          className="text-xs"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {[
                          {
                            label: "☕ $3 Coffee",
                            url: "https://buymeacoffee.com/",
                            title: "Buy Me a Coffee",
                          },
                          {
                            label: "💚 Ko-fi",
                            url: "https://ko-fi.com/",
                            title: "Support on Ko-fi",
                          },
                          {
                            label: "💙 PayPal.me",
                            url: "https://paypal.me/",
                            title: "Tip via PayPal",
                          },
                          {
                            label: "0% FEE Stripe",
                            url: "https://buy.stripe.com/",
                            title: "Direct Card Support",
                          },
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() =>
                              handleUpdate(idx, {
                                donationBadge: preset.label,
                                label: item.label || preset.title,
                                url: item.url || preset.url,
                              })
                            }
                            className="cursor-pointer rounded-md border border-zinc-800 bg-[#09090b] px-2 py-0.5 font-mono text-[10px] text-zinc-400 transition hover:border-zinc-600 hover:text-zinc-200"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : kind === "code" ? (
                    <textarea
                      required
                      maxLength={1000}
                      rows={3}
                      placeholder="Paste code snippet..."
                      aria-label={`Block ${idx + 1} code text`}
                      value={item.codeText ?? ""}
                      onChange={(e) =>
                        handleUpdate(idx, { codeText: e.target.value })
                      }
                      className="w-full rounded-xl border border-zinc-800 bg-[#111114]/90 px-3 py-2 font-mono text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-300/60 focus:outline-none"
                    />
                  ) : kind === "image" ? (
                    <div className="space-y-2 rounded-lg border border-zinc-800/80 bg-[#111114]/60 p-2.5">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <Input
                          required
                          list="hub-block-cover-presets"
                          placeholder="/covers/... or https://... (required)"
                          aria-label={`Block ${idx + 1} image URL`}
                          value={item.imageUrl ?? ""}
                          onChange={(e) =>
                            handleUpdate(idx, { imageUrl: e.target.value })
                          }
                          className="font-mono text-xs"
                        />
                        <Input
                          required
                          maxLength={180}
                          placeholder="Accessible image alt text * (required)"
                          aria-label={`Block ${idx + 1} image alt`}
                          value={item.imageAlt ?? ""}
                          onChange={(e) =>
                            handleUpdate(idx, { imageAlt: e.target.value })
                          }
                          className="text-xs"
                        />
                      </div>
                      <datalist id="hub-block-cover-presets">
                        {LOCAL_COVER_ASSET_OPTIONS.map((opt) => (
                          <option key={opt.path} value={opt.path}>
                            {opt.label}
                          </option>
                        ))}
                      </datalist>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                          <Input
                            maxLength={160}
                            placeholder="Optional caption"
                            aria-label={`Block ${idx + 1} image caption`}
                            value={item.caption ?? ""}
                            onChange={(e) =>
                              handleUpdate(idx, {
                                caption: e.target.value ? e.target.value : null,
                              })
                            }
                            className="text-xs"
                          />
                        </div>
                        <select
                          value={item.imageFit ?? "cover"}
                          onChange={(e) =>
                            handleUpdate(idx, {
                              imageFit: e.target.value as HubCoverFit,
                            })
                          }
                          aria-label={`Block ${idx + 1} image fit`}
                          className="h-9 w-full rounded-xl border border-zinc-800 bg-[#111114] px-3 text-xs text-zinc-200 focus:border-zinc-300/60 focus:outline-none"
                        >
                          {HUB_COVER_FITS.map((fit) => (
                            <option key={fit} value={fit}>
                              Fit: {fit}
                            </option>
                          ))}
                        </select>
                      </div>
                      {item.imageUrl &&
                        validateEditorialImageUrl(item.imageUrl) && (
                          <p className="text-[11px] text-red-400">
                            {validateEditorialImageUrl(item.imageUrl)}
                          </p>
                        )}
                      {item.imageUrl &&
                        isSafeEditorialImageUrl(item.imageUrl) &&
                        classifyEditorialImageOrigin(item.imageUrl) ===
                          "third-party" && (
                          <p className="text-[11px] text-amber-300">
                            External host image (loads with no-referrer policy).
                          </p>
                        )}
                    </div>
                  ) : (
                    <Input
                      required={kind === "callout"}
                      maxLength={120}
                      placeholder={
                        kind === "callout"
                          ? "Callout description text (required, max 120 chars)"
                          : "Optional sublabel (e.g. Read the architecture notes)"
                      }
                      aria-label={`Block ${idx + 1} sublabel`}
                      value={item.sublabel ?? ""}
                      onChange={(e) =>
                        handleUpdate(idx, {
                          sublabel: e.target.value ? e.target.value : null,
                        })
                      }
                      className="text-xs"
                    />
                  )}
                  {kind === "github-repo" && item.url && (
                    <p
                      className={`font-mono text-[11px] ${
                        githubInfo ? "text-zinc-400" : "text-amber-400"
                      }`}
                    >
                      {githubInfo
                        ? `Detected repository: ${githubInfo.fullName}`
                        : "Enter a valid https://github.com/owner/repo URL."}
                    </p>
                  )}
                  {kind === "youtube" && item.url && (
                    <p
                      className={`font-mono text-[11px] ${
                        youtubeInfo ? "text-zinc-400" : "text-amber-400"
                      }`}
                    >
                      {youtubeInfo
                        ? `YouTube video ID: ${youtubeInfo.videoId}`
                        : "Enter a valid YouTube watch, short, live, or youtu.be URL."}
                    </p>
                  )}
                  {kind === "spotify" && item.url && (
                    <p
                      className={`font-mono text-[11px] ${
                        spotifyInfo ? "text-zinc-400" : "text-amber-400"
                      }`}
                    >
                      {spotifyInfo
                        ? `Spotify ${spotifyInfo.entityType}: ${spotifyInfo.entityId}`
                        : "Enter a valid open.spotify.com track, album, playlist, episode, show, or artist URL."}
                    </p>
                  )}
                  {(kind === "button" || kind === "github-repo") && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {kind === "button" && (
                        <IconPicker
                          label={"Block " + (idx + 1) + " icon"}
                          value={item.icon}
                          onChange={(icon) => handleUpdate(idx, { icon })}
                        />
                      )}

                      <select
                        value={item.variant}
                        onChange={(e) =>
                          handleUpdate(idx, {
                            variant: e.target.value as HubLinkItem["variant"],
                          })
                        }
                        aria-label={`Block ${idx + 1} style`}
                        className="h-8 rounded-lg border border-zinc-800 bg-[#111114] px-2.5 text-xs text-zinc-200 focus:border-zinc-300/60 focus:outline-none"
                      >
                        <option value="primary">Primary (Accent)</option>
                        <option value="secondary">Secondary</option>
                        <option value="outline">Outline</option>
                      </select>
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
      <details className="editor-details">
        <summary>Fill blocks from a content template</summary>{" "}
        {/* Reusable Editorial HUB Templates */}
        <div className="space-y-2 rounded-xl border border-zinc-800/80 bg-[#09090b]/80 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
              <Sparkles className="h-3 w-3 text-zinc-400" />
              Content template
            </span>
            {selectedTemplate === "project-showcase" && (
              <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-zinc-300">
                <input
                  type="checkbox"
                  checked={templateHasDemo}
                  onChange={(e) => setTemplateHasDemo(e.target.checked)}
                  className="accent-zinc-500"
                />
                Verified live demo URL
              </label>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              value={selectedTemplate}
              onChange={(e) => {
                setSelectedTemplate(e.target.value as HubTemplateId);
                setConfirmReplaceOpen(false);
              }}
              aria-label="Select HUB template preset"
              className="h-8 flex-1 rounded-lg border border-zinc-800 bg-[#111114] px-2.5 text-xs text-zinc-200 focus:border-zinc-300/60 focus:outline-none"
            >
              {HUB_TEMPLATES.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.label}
                </option>
              ))}
            </select>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleApplyTemplateClick}
            >
              Fill From Template
            </Button>
          </div>

          <p className="text-[11px] text-zinc-500">
            {HUB_TEMPLATES.find((t) => t.id === selectedTemplate)?.description}
          </p>

          {confirmReplaceOpen && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/35 bg-amber-950/25 px-3 py-2 text-[11px] text-amber-200">
              <span>
                Replace current {items.length} block(s) with preset blocks?
                (Existing block IDs will be replaced.)
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmReplaceOpen(false)}
                >
                  Keep Current
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={applyTemplateNow}
                >
                  Replace blocks
                </Button>
              </div>
            </div>
          )}
        </div>
      </details>
    </div>
  );
}
