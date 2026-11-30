"use client";

import React from "react";
import { ArrowDown, ArrowUp, GitBranch, Plus, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  CollapsibleSection,
  Input,
} from "@/components/ui/primitives";
import {
  ROUTING_DEVICES,
  ROUTING_OS_LIST,
  type RoutingDevice,
  type RoutingOs,
  type RoutingRule,
} from "@/lib/smart-routing";

export interface RoutingRuleDraft {
  id: string;
  label: string;
  destinationUrl: string;
  countriesText: string;
  languagesText: string;
  devices: RoutingDevice[];
  os: RoutingOs[];
}

export function parseCsvCodes(raw: string): string[] {
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function toRoutingRuleDraft(
  rule: RoutingRule,
  index: number,
): RoutingRuleDraft {
  return {
    id:
      rule.id ||
      `rule-${index + 1}-${Date.now().toString(36).slice(-4)}`.slice(0, 64),
    label: rule.label ?? "",
    destinationUrl: rule.destinationUrl ?? "",
    countriesText: (rule.countries ?? []).join(", "),
    languagesText: (rule.languages ?? []).join(", "),
    devices: [...(rule.devices ?? [])],
    os: [...(rule.os ?? [])],
  };
}

export function sanitizeRoutingDrafts(
  drafts: RoutingRuleDraft[],
): RoutingRule[] {
  return drafts.map((draft, idx) => {
    const countries = Array.from(
      new Set(
        parseCsvCodes(draft.countriesText)
          .map((c) => c.toUpperCase())
          .filter((c) => /^[A-Z]{2}$/.test(c)),
      ),
    ).slice(0, 50);

    const languages = Array.from(
      new Set(
        parseCsvCodes(draft.languagesText)
          .map((l) => l.toLowerCase())
          .filter((l) => l.length >= 2 && l.length <= 16),
      ),
    ).slice(0, 25);

    const rule: RoutingRule = {
      id: draft.id || `rule-${idx + 1}`,
      label: draft.label.trim() || null,
      destinationUrl: draft.destinationUrl.trim(),
    };
    if (countries.length > 0) rule.countries = countries;
    if (languages.length > 0) rule.languages = languages;
    if (draft.devices.length > 0) rule.devices = draft.devices;
    if (draft.os.length > 0) rule.os = draft.os;
    return rule;
  });
}

/** Collapsible editor section for priority-ordered Smart Conditional Routing rules. */
export function RoutingRulesSection({
  open,
  onToggle,
  routingRules,
  onChange,
}: {
  open: boolean;
  onToggle: () => void;
  routingRules: RoutingRuleDraft[];
  onChange: React.Dispatch<React.SetStateAction<RoutingRuleDraft[]>>;
}) {
  const handleAddRule = () => {
    if (routingRules.length >= 15) return;
    onChange((prev) => [
      ...prev,
      {
        id: `rule-${Date.now().toString(36)}-${prev.length + 1}`,
        label: "",
        destinationUrl: "",
        countriesText: "",
        languagesText: "",
        devices: [],
        os: [],
      },
    ]);
  };

  const handleUpdateRule = (
    index: number,
    patch: Partial<RoutingRuleDraft>,
  ) => {
    onChange((prev) =>
      prev.map((rule, idx) => (idx === index ? { ...rule, ...patch } : rule)),
    );
  };

  const handleMoveRule = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= routingRules.length) return;
    onChange((prev) => {
      const next = [...prev];
      const current = next[index]!;
      next[index] = next[target]!;
      next[target] = current;
      return next;
    });
  };

  const handleRemoveRule = (index: number) => {
    onChange((prev) => prev.filter((_, idx) => idx !== index));
  };

  const toggleDevice = (index: number, device: RoutingDevice) => {
    const rule = routingRules[index];
    if (!rule) return;
    const exists = rule.devices.includes(device);
    handleUpdateRule(index, {
      devices: exists
        ? rule.devices.filter((d) => d !== device)
        : [...rule.devices, device],
    });
  };

  const toggleOs = (index: number, osName: RoutingOs) => {
    const rule = routingRules[index];
    if (!rule) return;
    const exists = rule.os.includes(osName);
    handleUpdateRule(index, {
      os: exists ? rule.os.filter((o) => o !== osName) : [...rule.os, osName],
    });
  };

  return (
    <CollapsibleSection
      title="Smart Conditional Routing"
      icon={<GitBranch className="h-3.5 w-3.5 text-sky-400" />}
      badge={
        routingRules.length > 0 ? (
          <Badge variant="sky">{routingRules.length} rules</Badge>
        ) : undefined
      }
      open={open}
      onToggle={onToggle}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-zinc-400">
            Test the device and language in the redirect preview to see the
            matching destination.
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleAddRule}
            disabled={routingRules.length >= 15}
          >
            <Plus className="h-3.5 w-3.5 text-sky-400" />
            Add Rule ({routingRules.length}/15)
          </Button>
        </div>

        {routingRules.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-800 bg-[#09090b]/60 py-4 text-center text-xs text-zinc-500">
            No routing rules configured. Click &ldquo;Add Rule&rdquo; to target
            by country, language, device, or OS.
          </p>
        ) : (
          <div className="space-y-2.5">
            {routingRules.map((rule, idx) => {
              const countryChips = parseCsvCodes(rule.countriesText)
                .map((c) => c.toUpperCase())
                .filter((c) => /^[A-Z]{2}$/.test(c));
              const langChips = parseCsvCodes(rule.languagesText)
                .map((l) => l.toLowerCase())
                .filter((l) => l.length >= 2);
              const hasAnyCondition =
                countryChips.length > 0 ||
                langChips.length > 0 ||
                rule.devices.length > 0 ||
                rule.os.length > 0;

              return (
                <div
                  key={rule.id}
                  className="space-y-2.5 rounded-xl border border-zinc-800 bg-[#09090b]/85 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-sky-300">
                      Rule #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveRule(idx, -1)}
                        disabled={idx === 0}
                        title="Move rule up"
                        aria-label={`Move routing rule ${idx + 1} up`}
                        className="cursor-pointer rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveRule(idx, 1)}
                        disabled={idx === routingRules.length - 1}
                        title="Move rule down"
                        aria-label={`Move routing rule ${idx + 1} down`}
                        className="cursor-pointer rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveRule(idx)}
                        title="Delete rule"
                        aria-label={`Delete routing rule ${idx + 1}`}
                        className="cursor-pointer rounded-lg p-1 text-zinc-500 hover:bg-red-950/50 hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                    <div className="sm:col-span-4">
                      <Input
                        maxLength={80}
                        placeholder="Rule label (e.g. LatAm Mobile)"
                        aria-label={`Rule ${idx + 1} label`}
                        value={rule.label}
                        onChange={(e) =>
                          handleUpdateRule(idx, { label: e.target.value })
                        }
                        className="text-xs"
                      />
                    </div>
                    <div className="sm:col-span-8">
                      <Input
                        required
                        type="url"
                        placeholder="Target URL (https://...)"
                        aria-label={`Rule ${idx + 1} target URL`}
                        value={rule.destinationUrl}
                        onChange={(e) =>
                          handleUpdateRule(idx, {
                            destinationUrl: e.target.value,
                          })
                        }
                        className="font-mono text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label className="text-[11px] text-zinc-400">
                        Countries (2-letter ISO CSV)
                      </label>
                      <Input
                        placeholder="CO, US, ES"
                        aria-label={`Rule ${idx + 1} countries`}
                        value={rule.countriesText}
                        onChange={(e) =>
                          handleUpdateRule(idx, {
                            countriesText: e.target.value,
                          })
                        }
                        className="mt-1 font-mono text-xs"
                      />
                      {countryChips.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {countryChips.map((code) => (
                            <Badge key={code} variant="default">
                              {code}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="text-[11px] text-zinc-400">
                        Languages (CSV)
                      </label>
                      <Input
                        placeholder="es, en"
                        aria-label={`Rule ${idx + 1} languages`}
                        value={rule.languagesText}
                        onChange={(e) =>
                          handleUpdateRule(idx, {
                            languagesText: e.target.value,
                          })
                        }
                        className="mt-1 font-mono text-xs"
                      />
                      {langChips.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {langChips.map((lang) => (
                            <Badge key={lang} variant="default">
                              {lang}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <span className="text-[11px] text-zinc-400">Devices</span>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {ROUTING_DEVICES.map((dev) => {
                          const active = rule.devices.includes(dev);
                          return (
                            <button
                              key={dev}
                              type="button"
                              aria-pressed={active}
                              onClick={() => toggleDevice(idx, dev)}
                              className={`cursor-pointer rounded-lg border px-2 py-1 text-[11px] capitalize transition ${
                                active
                                  ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                                  : "border-zinc-800 bg-[#111114] text-zinc-400 hover:text-zinc-200"
                              }`}
                            >
                              {active ? "✓ " : ""}
                              {dev}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <span className="text-[11px] text-zinc-400">
                        Operating Systems
                      </span>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {ROUTING_OS_LIST.map((osName) => {
                          const active = rule.os.includes(osName);
                          return (
                            <button
                              key={osName}
                              type="button"
                              aria-pressed={active}
                              onClick={() => toggleOs(idx, osName)}
                              className={`cursor-pointer rounded-lg border px-2 py-1 text-[11px] transition ${
                                active
                                  ? "border-sky-500/50 bg-sky-500/15 text-sky-300"
                                  : "border-zinc-800 bg-[#111114] text-zinc-400 hover:text-zinc-200"
                              }`}
                            >
                              {active ? "✓ " : ""}
                              {osName}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {!hasAnyCondition && (
                    <p className="text-[11px] text-amber-400">
                      Select at least one country, language, device, or OS for
                      this rule to match.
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
