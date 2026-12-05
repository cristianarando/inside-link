"use client";

import React from "react";
import {
  ArrowDown,
  ArrowUp,
  Layers,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ICON_OPTIONS } from "@/components/ui/icons";
import {
  Badge,
  Button,
  CollapsibleSection,
  Input,
  Switch,
} from "@/components/ui/primitives";
import type { HubTechCard } from "@/lib/hub-appearance";

export interface HubTechStackEditorProps {
  open: boolean;
  onToggle: () => void;
  items: HubTechCard[];
  tags: string[];
  visible: boolean;
  onVisibleChange: (next: boolean) => void;
  sectionTitle: string;
  onSectionTitleChange: (next: string) => void;
  onChange: (next: HubTechCard[]) => void;
}

/** Modular editor for structured HUB Highlight Cards. */
export function HubTechStackEditor({
  open,
  onToggle,
  items,
  tags,
  visible,
  onVisibleChange,
  sectionTitle,
  onSectionTitleChange,
  onChange,
}: HubTechStackEditorProps) {
  const handleAdd = () => {
    if (items.length >= 12) return;
    if (items.length === 0 && !visible) onVisibleChange(true);
    onChange([...items, { name: "", role: "", icon: "sparkles" }]);
  };

  const handleSeedFromTags = () => {
    if (tags.length === 0) return;
    const existingNames = new Set(
      items.map((i) => i.name.trim().toLowerCase()),
    );
    const additions: HubTechCard[] = tags
      .filter((t) => t.trim() && !existingNames.has(t.trim().toLowerCase()))
      .slice(0, Math.max(0, 12 - items.length))
      .map((tag) => ({
        name: tag.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
        role: "Key topic or feature",
        icon: "sparkles",
      }));
    if (additions.length > 0) {
      if (!visible) onVisibleChange(true);
      onChange([...items, ...additions]);
    }
  };

  const handleUpdate = (index: number, patch: Partial<HubTechCard>) => {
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
      icon={<Layers className="h-3.5 w-3.5 text-cyan-400" />}
      title="Highlight Cards"
      badge={
        items.length > 0 ? (
          <Badge variant={visible ? "sky" : "default"}>
            {items.length} {items.length === 1 ? "card" : "cards"} ·{" "}
            {visible ? "Visible" : "Hidden"}
          </Badge>
        ) : visible ? (
          <Badge variant="sky">Visible</Badge>
        ) : undefined
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-zinc-400">
            Optional structured highlight cards shown below your action blocks
            (up to 12).
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-zinc-300">
              <span>Show on HUB page</span>
              <Switch
                checked={visible}
                onCheckedChange={onVisibleChange}
                ariaLabel="Show highlight cards on HUB page"
              />
            </label>
            {tags.length > 0 && items.length < 12 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleSeedFromTags}
                className="h-7 px-2 text-[11px] text-cyan-300"
              >
                <Sparkles className="h-3 w-3" />
                Seed from Tags
              </Button>
            )}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleAdd}
              disabled={items.length >= 12}
              className="h-7 px-2.5 text-[11px]"
            >
              <Plus className="h-3 w-3 text-emerald-400" />
              Add Card
            </Button>
          </div>
        </div>

        <div>
          <label className="text-[11px] font-medium text-zinc-300">
            Section heading
          </label>
          <Input
            maxLength={60}
            placeholder="Highlights"
            aria-label="Highlight cards section heading"
            value={sectionTitle}
            onChange={(e) => onSectionTitleChange(e.target.value)}
            className="mt-1 h-8 text-xs"
          />
        </div>

        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed border-zinc-800 px-3 py-2.5 text-[11px] text-zinc-500">
            No highlight cards added yet. Add key items like &quot;Astro Islands
            — Fast static pages&quot; or &quot;Audio — Curated mix&quot;.
          </p>
        ) : (
          <div className="space-y-2">
            {items.map((item, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-2 rounded-xl border border-zinc-800 bg-[#09090b]/85 p-2.5 sm:grid-cols-12 sm:items-center"
              >
                <div className="sm:col-span-3">
                  <select
                    value={item.icon || "cpu"}
                    onChange={(e) =>
                      handleUpdate(idx, { icon: e.target.value })
                    }
                    aria-label={`Highlight ${idx + 1} icon`}
                    className="h-8 w-full rounded-lg border border-zinc-800 bg-[#111114] px-2 text-xs text-zinc-200 focus:border-zinc-300/60 focus:outline-none"
                  >
                    {ICON_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <Input
                    required
                    maxLength={48}
                    placeholder="Title (e.g. Astro Islands or Key Highlight)"
                    aria-label={`Highlight ${idx + 1} title`}
                    value={item.name}
                    onChange={(e) =>
                      handleUpdate(idx, { name: e.target.value })
                    }
                    className="h-8 text-xs"
                  />
                </div>

                <div className="sm:col-span-4">
                  <Input
                    required
                    maxLength={100}
                    placeholder="Subtitle / detail"
                    aria-label={`Highlight ${idx + 1} subtitle`}
                    value={item.role}
                    onChange={(e) =>
                      handleUpdate(idx, { role: e.target.value })
                    }
                    className="h-8 text-xs"
                  />
                </div>

                <div className="flex items-center justify-end gap-1 sm:col-span-2">
                  <button
                    type="button"
                    onClick={() => handleMove(idx, -1)}
                    disabled={idx === 0}
                    aria-label={`Move highlight ${idx + 1} up`}
                    className="cursor-pointer rounded-md p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(idx, 1)}
                    disabled={idx === items.length - 1}
                    aria-label={`Move highlight ${idx + 1} down`}
                    className="cursor-pointer rounded-md p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(idx)}
                    aria-label={`Remove highlight ${idx + 1}`}
                    className="cursor-pointer rounded-md p-1 text-zinc-500 hover:bg-red-950/50 hover:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </CollapsibleSection>
  );
}
