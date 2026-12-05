"use client";

import React from "react";
import { ArrowDown, ArrowUp, Images, Plus, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  CollapsibleSection,
  Input,
  Switch,
} from "@/components/ui/primitives";
import {
  HUB_COVER_ASPECT_RATIOS,
  HUB_COVER_FITS,
  LOCAL_COVER_ASSET_OPTIONS,
  validateEditorialImageUrl,
  type HubCoverAspectRatio,
  type HubCoverFit,
  type HubGalleryItem,
} from "@/lib/hub-appearance";
import { makeHubBlockId } from "@/lib/hub-templates";

export interface HubGalleryEditorProps {
  open: boolean;
  onToggle: () => void;
  items: HubGalleryItem[];
  visible: boolean;
  onVisibleChange: (next: boolean) => void;
  sectionTitle: string;
  onSectionTitleChange: (next: string) => void;
  onChange: (next: HubGalleryItem[]) => void;
}

/** Modular editor for the dedicated HUB Image Gallery & Lightbox. */
export function HubGalleryEditor({
  open,
  onToggle,
  items,
  visible,
  onVisibleChange,
  sectionTitle,
  onSectionTitleChange,
  onChange,
}: HubGalleryEditorProps) {
  const handleAdd = () => {
    if (items.length >= 8) return;
    if (items.length === 0 && !visible) onVisibleChange(true);
    onChange([
      ...items,
      {
        id: makeHubBlockId("img"),
        imageUrl: "",
        imageAlt: "",
        label: "Image",
        caption: null,
        fit: "cover",
        aspectRatio: "16:9",
      },
    ]);
  };

  const handleUpdate = (index: number, patch: Partial<HubGalleryItem>) => {
    onChange(
      items.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
    );
  };

  const handleMove = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const tmp = next[index]!;
    next[index] = next[target]!;
    next[target] = tmp;
    onChange(next);
  };

  const handleRemove = (index: number) => {
    onChange(items.filter((_, idx) => idx !== index));
  };

  return (
    <CollapsibleSection
      open={open}
      onToggle={onToggle}
      icon={<Images className="h-3.5 w-3.5 text-violet-400" />}
      title="Image Gallery"
      badge={
        items.length > 0 ? (
          <Badge variant={visible ? "violet" : "default"}>
            {items.length} {items.length === 1 ? "image" : "images"} ·{" "}
            {visible ? "Visible" : "Hidden"}
          </Badge>
        ) : visible ? (
          <Badge variant="violet">Visible</Badge>
        ) : undefined
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-zinc-400">
            Optional visual gallery with lightbox zoom (up to 8 images).
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-zinc-300">
              <span>Show on HUB page</span>
              <Switch
                checked={visible}
                onCheckedChange={onVisibleChange}
                ariaLabel="Show image gallery on HUB page"
              />
            </label>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleAdd}
              disabled={items.length >= 8}
              className="h-7 px-2.5 text-[11px]"
            >
              <Plus className="h-3 w-3 text-emerald-400" />
              Add Image
            </Button>
          </div>
        </div>

        <div>
          <label className="text-[11px] font-medium text-zinc-300">
            Section heading
          </label>
          <Input
            maxLength={60}
            placeholder="Gallery"
            aria-label="Image gallery section heading"
            value={sectionTitle}
            onChange={(e) => onSectionTitleChange(e.target.value)}
            className="mt-1 h-8 text-xs"
          />
        </div>

        <datalist id="hub-gallery-cover-presets">
          {LOCAL_COVER_ASSET_OPTIONS.map((opt) => (
            <option key={opt.path} value={opt.path}>
              {opt.label}
            </option>
          ))}
        </datalist>

        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed border-zinc-800 px-3 py-2.5 text-[11px] text-zinc-500">
            No gallery images configured yet. Add visual previews with lightbox
            zoom (up to 8).
          </p>
        ) : (
          <div className="space-y-2.5">
            {items.map((item, idx) => {
              const urlError = item.imageUrl.trim()
                ? validateEditorialImageUrl(item.imageUrl)
                : null;
              return (
                <div
                  key={item.id}
                  className="space-y-2 rounded-xl border border-zinc-800 bg-[#09090b]/85 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] text-zinc-400">
                      Image #{idx + 1} · {item.id}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMove(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`Move image ${idx + 1} up`}
                        className="cursor-pointer rounded-md p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMove(idx, 1)}
                        disabled={idx === items.length - 1}
                        aria-label={`Move image ${idx + 1} down`}
                        className="cursor-pointer rounded-md p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemove(idx)}
                        aria-label={`Remove image ${idx + 1}`}
                        className="cursor-pointer rounded-md p-1 text-zinc-500 hover:bg-red-950/50 hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <Input
                      required
                      list="hub-gallery-cover-presets"
                      placeholder="/covers/... or https://... *"
                      aria-label={`Image ${idx + 1} URL`}
                      value={item.imageUrl}
                      onChange={(e) =>
                        handleUpdate(idx, { imageUrl: e.target.value })
                      }
                      className="h-8 font-mono text-xs"
                    />
                    <Input
                      required
                      maxLength={180}
                      placeholder="Accessible image alt text *"
                      aria-label={`Image ${idx + 1} alt text`}
                      value={item.imageAlt}
                      onChange={(e) =>
                        handleUpdate(idx, { imageAlt: e.target.value })
                      }
                      className="h-8 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                    <div className="sm:col-span-4">
                      <Input
                        maxLength={80}
                        placeholder="Title (optional)"
                        aria-label={`Image ${idx + 1} label`}
                        value={item.label ?? ""}
                        onChange={(e) =>
                          handleUpdate(idx, {
                            label: e.target.value ? e.target.value : null,
                          })
                        }
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <Input
                        maxLength={180}
                        placeholder="Optional caption"
                        aria-label={`Image ${idx + 1} caption`}
                        value={item.caption ?? ""}
                        onChange={(e) =>
                          handleUpdate(idx, {
                            caption: e.target.value ? e.target.value : null,
                          })
                        }
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <select
                        value={item.fit ?? "cover"}
                        onChange={(e) =>
                          handleUpdate(idx, {
                            fit: e.target.value as HubCoverFit,
                          })
                        }
                        aria-label={`Image ${idx + 1} fit`}
                        className="h-8 w-full rounded-lg border border-zinc-800 bg-[#111114] px-2 text-xs text-zinc-200 focus:border-zinc-300/60 focus:outline-none"
                      >
                        {HUB_COVER_FITS.map((fit) => (
                          <option key={fit} value={fit}>
                            Fit: {fit}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <select
                        value={item.aspectRatio ?? "16:9"}
                        onChange={(e) =>
                          handleUpdate(idx, {
                            aspectRatio: e.target.value as HubCoverAspectRatio,
                          })
                        }
                        aria-label={`Image ${idx + 1} ratio`}
                        className="h-8 w-full rounded-lg border border-zinc-800 bg-[#111114] px-2 text-xs text-zinc-200 focus:border-zinc-300/60 focus:outline-none"
                      >
                        {HUB_COVER_ASPECT_RATIOS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {urlError && (
                    <p role="alert" className="text-[11px] text-red-400">
                      {urlError}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </CollapsibleSection>
  );
}
