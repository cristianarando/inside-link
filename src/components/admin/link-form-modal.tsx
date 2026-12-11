"use client";
import "./link-form/editor.css";

import type { SiteSettingsDTO } from "@/lib/types/link-dto";
import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  Loader2,
  Check,
  PanelsTopLeft,
  Link2,
} from "lucide-react";
import {
  Button,
  DialogModal,
  Input,
  Select,
  Switch,
} from "@/components/ui/primitives";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  formatCategoryFallbackLabel,
  SEEDED_CATEGORIES,
} from "@/lib/categories";
import { getCanonicalHost, getCanonicalUrl } from "@/lib/env";
import {
  HubAppearanceSchema,
  HUB_LAYOUT_MODES,
  isHubSectionVisible,
  type HubLayoutMode,
  normalizeHubAppearance,
  type HubAppearance,
} from "@/lib/hub-appearance";
import { cloneHubBlocksWithFreshIds } from "@/lib/hub-templates";
import {
  isValidHexColor,
  resolveThemeTokens,
  type GlowIntensity,
  type LinkThemeOverride,
  type SurfaceTone,
  type ThemePresetId,
} from "@/lib/themes";
import type {
  CategoryDTO,
  LinkCategory,
  LinkDTO,
  LinkType,
  OgMode,
  SlugAvailability,
} from "@/lib/types/link-dto";
import type { HubLinkItem } from "@/lib/validations/link.schema";
import { classifySlug, normalizeSlug } from "@/lib/validations/slug.schema";
import type {
  FrameCompatibilityResult,
  MetadataPreviewResult,
} from "@/server/services/metadata.service";
import { HubLinksEditor } from "./hub-links-editor";
import { IconPicker } from "./icon-picker";
import {
  DirectDestinationFields,
  normalizeRedirectStatus,
  SlugInputField,
  SocialPreviewFieldset,
  type RedirectStatusCode,
  type SlugStatusState,
} from "./link-form/destination-and-slug-fields";
import { DirectLinkPreview } from "./link-form/direct-link-preview";
import { HubAppearanceSection } from "./link-form/hub-appearance-section";
import { HubGalleryEditor } from "./link-form/hub-gallery-editor";
import {
  HubLivePreviewPanel,
  type PreviewDeviceMode,
} from "./link-form/hub-live-preview-panel";
import { HubTechStackEditor } from "./link-form/hub-tech-stack-editor";
import {
  HubThemeOverrideSection,
  IframeCloakingSection,
  ScheduleExpirationSection,
} from "./link-form/pro-advanced-sections";
import {
  RoutingRulesSection,
  sanitizeRoutingDrafts,
  toRoutingRuleDraft,
  type RoutingRuleDraft,
} from "./link-form/routing-rules-section";

export interface LinkFormModalProps {
  studioSettings?: SiteSettingsDTO;
  open: boolean;
  initialLink?: LinkDTO | null;
  duplicateFrom?: LinkDTO | null;
  categories?: CategoryDTO[];
  onClose: () => void;
  onSaved: (saved: LinkDTO, isEdit: boolean) => void;
}

const DEFAULT_HUB_ITEMS: HubLinkItem[] = [
  {
    id: "repo",
    kind: "button",
    label: "View GitHub Repository",
    url: "https://github.com/cristianarando/",
    icon: "github",
    variant: "primary",
  },
  {
    id: "demo",
    kind: "button",
    label: "View Live Demo",
    url: "https://cristianarando.dev",
    icon: "external-link",
    variant: "secondary",
  },
];

function toLocalDatetimeInputValue(
  isoString: string | null | undefined,
): string {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function serializeDateInput(value: string, saved: string | null | undefined) {
  if (!value) return null;
  return saved && toLocalDatetimeInputValue(saved) === value
    ? saved
    : new Date(value).toISOString();
}

export function LinkFormModal({
  open,
  studioSettings,
  initialLink,
  duplicateFrom,
  categories,
  onClose,
  onSaved,
}: LinkFormModalProps) {
  const isEdit = Boolean(initialLink);
  const sourceLink = initialLink ?? duplicateFrom ?? null;
  const canonicalHost = getCanonicalHost();

  const [slugInput, setSlugInput] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<LinkType>("DIRECT");
  const [destinationUrl, setDestinationUrl] = useState("");
  const [redirectStatus, setRedirectStatus] = useState<RedirectStatusCode>(307);
  const [forwardQueryParams, setForwardQueryParams] = useState(false);
  const [hubLinks, setHubLinks] = useState<HubLinkItem[]>(DEFAULT_HUB_ITEMS);
  const [category, setCategory] = useState<LinkCategory>("project");
  const [tagsText, setTagsText] = useState("");
  const [icon, setIcon] = useState("link");
  const [isActive, setIsActive] = useState(true);
  const [isPublic, setIsPublic] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [sortOrderInput, setSortOrderInput] = useState<string>("0");
  const [isNoindex, setIsNoindex] = useState(false);
  const [section, setSection] = useState<
    "Content" | "Appearance" | "Publishing"
  >("Content");
  const [mobilePane, setMobilePane] = useState<"Edit" | "Preview">("Edit");
  const [hubPreviewDevice, setHubPreviewDevice] =
    useState<PreviewDeviceMode>("mobile");
  const [techStackOpen, setTechStackOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [hubAppearance, setHubAppearance] = useState<HubAppearance>({});
  const [pinInput, setPinInput] = useState("");
  const [clearExistingPin, setClearExistingPin] = useState(false);
  const [isAgeRestricted, setIsAgeRestricted] = useState(false);

  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [startsAtInput, setStartsAtInput] = useState("");
  const [expiresAtInput, setExpiresAtInput] = useState("");
  const [expiredRedirectUrl, setExpiredRedirectUrl] = useState("");
  const [maxClicksInput, setMaxClicksInput] = useState("");

  const [routingOpen, setRoutingOpen] = useState(false);
  const [routingRules, setRoutingRules] = useState<RoutingRuleDraft[]>([]);

  const [cloakingOpen, setCloakingOpen] = useState(false);
  const [isCloaked, setIsCloaked] = useState(false);
  const [isCheckingFrame, setIsCheckingFrame] = useState(false);
  const [frameCheckResult, setFrameCheckResult] =
    useState<FrameCompatibilityResult | null>(null);
  const [frameCheckError, setFrameCheckError] = useState<string | null>(null);

  const [themeOpen, setThemeOpen] = useState(false);
  const [themePreset, setThemePreset] = useState<ThemePresetId | "custom" | "">(
    "",
  );
  const [themeAccentHex, setThemeAccentHex] = useState("#f4f4f5");
  const [themeSurfaceTone, setThemeSurfaceTone] = useState<SurfaceTone | "">(
    "",
  );
  const [themeGlowIntensity, setThemeGlowIntensity] = useState<
    GlowIntensity | ""
  >("");

  const [ogMode, setOgMode] = useState<OgMode>("auto");
  const [ogImageUrl, setOgImageUrl] = useState("");
  const [generatedFor, setGeneratedFor] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewError, setPreviewError] = useState("");
  const [isPreviewing, setIsPreviewing] = useState(false);

  const [isMagicFilling, setIsMagicFilling] = useState(false);
  const [magicFillMessage, setMagicFillMessage] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const [slugStatus, setSlugStatus] = useState<SlugStatusState>({
    state: "idle",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setSection("Content");
    setMobilePane("Edit");
    setPreviewUrl("");
    setPreviewError("");
    setSubmitError(null);
    setClearExistingPin(false);
    setPinInput("");
    setMagicFillMessage(null);
    setFrameCheckResult(null);
    setFrameCheckError(null);

    if (sourceLink) {
      const isDuplicate = !initialLink && Boolean(duplicateFrom);
      setSlugInput(isDuplicate ? `${sourceLink.slug}-copy` : sourceLink.slug);
      setTitle(isDuplicate ? `${sourceLink.title} (Copy)` : sourceLink.title);
      setDescription(sourceLink.description ?? "");
      setType(sourceLink.type);
      setDestinationUrl(sourceLink.destinationUrl ?? "");
      setRedirectStatus(normalizeRedirectStatus(sourceLink.redirectStatus));
      setForwardQueryParams(sourceLink.forwardQueryParams);
      setHubLinks(
        sourceLink.hubLinks && sourceLink.hubLinks.length > 0
          ? isDuplicate
            ? cloneHubBlocksWithFreshIds(sourceLink.hubLinks)
            : sourceLink.hubLinks
          : DEFAULT_HUB_ITEMS,
      );
      setCategory(sourceLink.category);
      setTagsText(sourceLink.tags.join(", "));
      setIcon(sourceLink.icon);
      setIsActive(sourceLink.isActive);
      setIsPublic(sourceLink.isPublic);
      setIsPinned(isDuplicate ? false : sourceLink.isPinned);
      setSortOrderInput(isDuplicate ? "0" : String(sourceLink.sortOrder ?? 0));
      setIsNoindex(Boolean(sourceLink.isNoindex));
      setIsAgeRestricted(Boolean(sourceLink.isAgeRestricted));
      setScheduleOpen(
        Boolean(
          sourceLink.startsAt ||
          sourceLink.expiresAt ||
          sourceLink.expiredRedirectUrl,
        ),
      );
      setStartsAtInput(toLocalDatetimeInputValue(sourceLink.startsAt));
      setExpiresAtInput(toLocalDatetimeInputValue(sourceLink.expiresAt));
      setExpiredRedirectUrl(sourceLink.expiredRedirectUrl ?? "");
      setMaxClicksInput(
        sourceLink.maxClicks !== null ? String(sourceLink.maxClicks) : "",
      );

      const drafts = (sourceLink.routingRules ?? []).map(toRoutingRuleDraft);
      setRoutingRules(drafts);
      setRoutingOpen(drafts.length > 0);
      setIsCloaked(sourceLink.isCloaked);
      setCloakingOpen(sourceLink.isCloaked);

      const override = sourceLink.theme;
      setThemeOpen(Boolean(override));
      setThemePreset(
        override?.preset ??
          (isValidHexColor(override?.accentHex) ? "custom" : ""),
      );
      setThemeAccentHex(
        override?.accentHex && isValidHexColor(override.accentHex)
          ? override.accentHex
          : "#f4f4f5",
      );
      setThemeSurfaceTone(override?.surfaceTone ?? "");
      setThemeGlowIntensity(override?.glowIntensity ?? "");
      setHubAppearance(sourceLink.hubAppearance ?? {});
      setTechStackOpen(Boolean(sourceLink.hubAppearance?.techStack?.length));
      setGalleryOpen(Boolean(sourceLink.hubAppearance?.gallery?.length));
      setOgMode(
        sourceLink.ogMode ?? (sourceLink.ogImageUrl ? "custom" : "auto"),
      );
      setOgImageUrl(sourceLink.ogImageUrl ?? "");
    } else {
      setSlugInput("");
      setTitle("");
      setDescription("");
      setOgMode("auto");
      setType("DIRECT");
      setDestinationUrl("");
      setRedirectStatus(307);
      setForwardQueryParams(false);
      setHubLinks(DEFAULT_HUB_ITEMS);
      setCategory("project");
      setTagsText("");
      setIcon("link");
      setIsActive(true);
      setIsPublic(false);
      setIsPinned(false);
      setSortOrderInput("0");
      setIsNoindex(false);
      setIsAgeRestricted(false);
      setTechStackOpen(false);
      setGalleryOpen(false);
      setHubAppearance({});
      setScheduleOpen(false);
      setStartsAtInput("");
      setExpiresAtInput("");
      setExpiredRedirectUrl("");
      setMaxClicksInput("");
      setRoutingOpen(false);
      setRoutingRules([]);
      setCloakingOpen(false);
      setIsCloaked(false);
      setThemeOpen(false);
      setThemePreset("");
      setThemeAccentHex("#f4f4f5");
      setThemeSurfaceTone("");
      setThemeGlowIntensity("");
      setOgImageUrl("");
    }
  }, [open, initialLink, duplicateFrom, sourceLink]);

  const debouncedSlug = useDebouncedValue(slugInput, 250);

  useEffect(() => {
    if (!open) return;
    const raw = slugInput.trim();
    if (!raw) {
      setSlugStatus({ state: "idle" });
      return;
    }

    const localCheck = classifySlug(raw);
    if (!localCheck.ok) {
      setSlugStatus({
        state: "blocked",
        normalized: localCheck.normalized,
        message: localCheck.message,
      });
      return;
    }

    if (initialLink && localCheck.normalized === initialLink.slug) {
      setSlugStatus({
        state: "available",
        normalized: localCheck.normalized,
      });
      return;
    }

    if (normalizeSlug(debouncedSlug) !== localCheck.normalized) {
      setSlugStatus({ state: "checking", normalized: localCheck.normalized });
      return;
    }

    const controller = new AbortController();
    setSlugStatus({ state: "checking", normalized: localCheck.normalized });
    const params = new URLSearchParams({ slug: localCheck.normalized });
    if (initialLink) params.set("excludeId", initialLink.id);

    fetch(`/api/v1/links/check-slug?${params.toString()}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as SlugAvailability;
        setSlugStatus(
          data.available
            ? { state: "available", normalized: data.normalizedSlug }
            : {
                state: "blocked",
                normalized: data.normalizedSlug,
                message: data.message || "This slug is not available",
              },
        );
      })
      .catch(() => undefined);

    return () => controller.abort();
  }, [open, slugInput, debouncedSlug, initialLink]);

  const handleGenerateRandomSlug = async () => {
    try {
      const res = await fetch("/api/v1/links/check-slug?action=generate");
      if (!res.ok) return;
      const data = (await res.json()) as SlugAvailability;
      if (data.normalizedSlug) {
        setSlugInput(data.normalizedSlug);
        setSlugStatus({ state: "available", normalized: data.normalizedSlug });
      }
    } catch {
      // ignore
    }
  };

  const handleMagicFill = async () => {
    const trimmedUrl = destinationUrl.trim();
    if (!trimmedUrl) {
      setMagicFillMessage({
        kind: "error",
        text: "Enter a destination URL first.",
      });
      return;
    }

    setIsMagicFilling(true);
    setMagicFillMessage(null);
    try {
      const res = await fetch("/api/v1/links/metadata-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmedUrl }),
      });
      const body = (await res.json()) as {
        data?: MetadataPreviewResult;
        error?: { message?: string };
      };
      if (!res.ok || !body.data) {
        setMagicFillMessage({
          kind: "error",
          text:
            body.error?.message || "Could not fetch metadata from target URL.",
        });
        return;
      }
      if (body.data.title) setTitle(body.data.title);
      if (body.data.description) setDescription(body.data.description);
      if (body.data.icon) setIcon(body.data.icon);
      setMagicFillMessage({
        kind: "success",
        text: "Metadata auto-filled from destination URL.",
      });
    } catch {
      setMagicFillMessage({
        kind: "error",
        text: "Network error while fetching metadata.",
      });
    } finally {
      setIsMagicFilling(false);
    }
  };

  const handleCheckFrameCompatibility = async () => {
    const trimmedUrl = destinationUrl.trim();
    if (!trimmedUrl) {
      setFrameCheckResult(null);
      setFrameCheckError("Enter a destination URL first.");
      return;
    }

    setIsCheckingFrame(true);
    setFrameCheckError(null);
    setFrameCheckResult(null);
    try {
      const res = await fetch("/api/v1/links/frame-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmedUrl }),
      });
      const body = (await res.json()) as {
        data?: FrameCompatibilityResult;
        error?: { message?: string };
      };
      if (!res.ok || !body.data) {
        setFrameCheckError(
          body.error?.message || "Could not check frame compatibility.",
        );
        return;
      }
      setFrameCheckResult(body.data);
    } catch {
      setFrameCheckError("Network error while checking iframe compatibility.");
    } finally {
      setIsCheckingFrame(false);
    }
  };

  const handleGenerateOgPreview = async (previewBody: {
    title: string;
    description: string;
    slug: string;
    category: LinkCategory;
    type: LinkType;
    ogMode: OgMode;
    hasPin: boolean;
  }) => {
    setIsPreviewing(true);
    setPreviewError("");
    setPreviewUrl("");
    try {
      const response = await fetch("/api/v1/og/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(previewBody),
      });
      if (
        !response.ok ||
        !response.headers.get("content-type")?.startsWith("image/png")
      ) {
        throw new Error("Preview unavailable");
      }
      const png = await response.blob();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(png);
      });
      setGeneratedFor(JSON.stringify(previewBody));
      setPreviewUrl(dataUrl);
    } catch {
      setPreviewError("Could not load the generated preview.");
    } finally {
      setIsPreviewing(false);
    }
  };

  const buildThemeOverride = (): LinkThemeOverride | null => {
    if (type !== "HUB") return sourceLink?.theme ?? null;
    const override: LinkThemeOverride = {};
    if (themePreset) {
      override.preset = themePreset;
      if (themePreset === "custom" && isValidHexColor(themeAccentHex)) {
        override.accentHex = themeAccentHex.trim().toLowerCase();
      }
    }
    if (themeSurfaceTone) override.surfaceTone = themeSurfaceTone;
    if (themeGlowIntensity) override.glowIntensity = themeGlowIntensity;
    return Object.keys(override).length > 0 ? override : null;
  };

  const previewThemeTokens = resolveThemeTokens(
    studioSettings,
    buildThemeOverride() ?? undefined,
  );

  const submitLink = async (overridePublic?: boolean) => {
    if (slugStatus.state === "blocked") return;
    if (
      type === "HUB" &&
      themePreset === "custom" &&
      !isValidHexColor(themeAccentHex)
    ) {
      setSection("Appearance");
      setMobilePane("Edit");
      setSubmitError("Enter a six-digit primary HEX color.");
      return;
    }
    if (type === "HUB") {
      const result = HubAppearanceSchema.safeParse(hubAppearance);
      if (!result.success) {
        const issue = result.error.issues[0]!;
        setSection(
          issue.path[0] === "gallery" || issue.path[0] === "techStack"
            ? "Content"
            : "Appearance",
        );
        setMobilePane("Edit");
        setSubmitError(issue.message);
        return;
      }
    }
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const tags = tagsText
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 10);
      const parsedSortOrder = Number.parseInt(sortOrderInput.trim(), 10);
      const payload: Record<string, unknown> = {
        slug: slugInput.trim() ? normalizeSlug(slugInput) : undefined,
        title: title.trim(),
        description: description.trim() || null,
        type,
        destinationUrl: type === "DIRECT" ? destinationUrl.trim() : null,
        redirectStatus,
        forwardQueryParams,
        hubLinks: type === "HUB" ? hubLinks : null,
        category,
        tags,
        icon,
        isActive,
        isPublic: overridePublic !== undefined ? overridePublic : isPublic,
        isPinned,
        sortOrder: Number.isFinite(parsedSortOrder) ? parsedSortOrder : 0,
        isNoindex: type === "HUB" ? isNoindex : false,
        isAgeRestricted,
        ogMode,
        ogImageUrl: ogMode === "custom" ? ogImageUrl.trim() || null : null,
        startsAt: serializeDateInput(startsAtInput, sourceLink?.startsAt),
        expiresAt: serializeDateInput(expiresAtInput, sourceLink?.expiresAt),
        expiredRedirectUrl: expiredRedirectUrl.trim() || null,
        maxClicks: maxClicksInput.trim() ? Number(maxClicksInput) : null,
        isCloaked: type === "DIRECT" ? isCloaked : false,
        routingRules:
          type === "DIRECT" ? sanitizeRoutingDrafts(routingRules) : [],
        theme: buildThemeOverride(),
        hubAppearance:
          type === "HUB" ? normalizeHubAppearance(hubAppearance) : null,
      };

      if (initialLink) {
        for (const key of Object.keys(payload) as (keyof LinkDTO)[]) {
          if (JSON.stringify(payload[key]) === JSON.stringify(initialLink[key]))
            delete payload[key];
        }
      }
      if (pinInput.trim()) payload.pin = pinInput.trim();
      else if (clearExistingPin && isEdit) payload.pin = null;

      const endpoint = initialLink
        ? `/api/v1/links/${initialLink.id}`
        : "/api/v1/links";
      const res = await fetch(endpoint, {
        method: initialLink ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json();
      if (!res.ok) {
        const firstFieldDetail = body?.error?.details
          ? Object.values(body.error.details as Record<string, string[]>)
              .flat()
              .find(Boolean)
          : null;
        setSubmitError(
          firstFieldDetail ||
            body?.error?.message ||
            "Could not save the link. Please check the fields.",
        );
        return;
      }
      onSaved(body as LinkDTO, isEdit);
      onClose();
    } catch {
      setSubmitError("Network error while saving the link.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const categoryChoices: Array<{ slug: string; label: string }> =
    categories && categories.length > 0
      ? categories.map((c) => ({ slug: c.slug, label: c.label }))
      : SEEDED_CATEGORIES.map((c) => ({ slug: c.slug, label: c.label }));
  if (category && !categoryChoices.some((c) => c.slug === category)) {
    categoryChoices.push({
      slug: category,
      label: formatCategoryFallbackLabel(category),
    });
  }

  const categoryVisible =
    categories?.find((item) => item.slug === category)?.isVisible ?? true;
  const directoryVisible =
    isPublic &&
    isActive &&
    categoryVisible &&
    (!expiresAtInput || new Date(expiresAtInput).getTime() > Date.now()) &&
    (!maxClicksInput ||
      Number(maxClicksInput) > (initialLink?.clicksCount ?? 0));
  const hasDraftPin = Boolean(
    pinInput || (initialLink?.hasPin && !clearExistingPin),
  );
  const socialCardDraft = {
    title,
    description,
    slug: normalizeSlug(slugInput),
    category,
    type,
    ogMode,
    hasPin: hasDraftPin,
  };
  const modalTitle = isEdit
    ? `Edit /${initialLink?.slug}`
    : duplicateFrom
      ? `Duplicate /${duplicateFrom.slug}`
      : "New link";

  const parsedTagsList = tagsText
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 10);

  return (
    <DialogModal
      open={open}
      onClose={onClose}
      title={modalTitle}
      maxWidthClass="editor-dialog"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitLink();
        }}
        onInvalidCapture={(event) => {
          const input = event.target;
          if (input instanceof HTMLElement) {
            setMobilePane("Edit");
            requestAnimationFrame(() => input.focus());
          }
        }}
        className="link-editor"
      >
        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-950/40 p-3 text-xs text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="editor-mobile-switch" aria-label="Editor view">
          {(["Edit", "Preview"] as const).map((p) => (
            <button
              type="button"
              key={p}
              aria-pressed={mobilePane === p}
              onClick={() => setMobilePane(p)}
            >
              {p}
            </button>
          ))}
        </div>
        <div className="editor-workspace" data-pane={mobilePane}>
          <div className="editor-controls">
            <nav aria-label="Editor sections" className="editor-tabs">
              {(
                [
                  "Content",
                  ...(type === "HUB" ? ["Appearance" as const] : []),
                  "Publishing",
                ] as const
              ).map((name) => (
                <button
                  type="button"
                  key={name}
                  aria-pressed={section === name}
                  onClick={() => setSection(name)}
                >
                  {name}
                </button>
              ))}
            </nav>
            <div className="editor-fields" key={section}>
              {section === "Content" && (
                <>
                  {!isEdit && (
                    <div className="type-choices">
                      {(
                        [
                          { id: "DIRECT", label: "Direct link", Icon: Link2 },
                          {
                            id: "HUB",
                            label: "Project HUB",
                            Icon: PanelsTopLeft,
                          },
                        ] as const
                      ).map(({ id, label, Icon }) => (
                        <button
                          type="button"
                          key={id}
                          aria-pressed={type === id}
                          onClick={() => setType(id)}
                        >
                          <Icon size={16} />
                          {label}
                          {type === id && <Check size={14} />}
                        </button>
                      ))}
                    </div>
                  )}
                  {type === "DIRECT" && (
                    <DirectDestinationFields
                      destinationUrl={destinationUrl}
                      onDestinationUrlChange={setDestinationUrl}
                      onMagicFill={() => void handleMagicFill()}
                      isMagicFilling={isMagicFilling}
                      magicFillMessage={magicFillMessage}
                      redirectStatus={redirectStatus}
                      onRedirectStatusChange={setRedirectStatus}
                      forwardQueryParams={forwardQueryParams}
                      onForwardQueryParamsChange={setForwardQueryParams}
                    />
                  )}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="text-xs font-medium text-zinc-300">
                        Link Title *
                      </label>
                      <Input
                        required
                        aria-label="Link title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Smart Travel Guide App"
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-zinc-300">
                        Category
                      </label>
                      <Select
                        value={category}
                        onChange={(e) =>
                          setCategory(e.target.value as LinkCategory)
                        }
                        aria-label="Category"
                        className="mt-1"
                      >
                        {categoryChoices.map((c) => (
                          <option key={c.slug} value={c.slug}>
                            {c.label}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>
                  {type === "DIRECT" && (
                    <SlugInputField
                      canonicalHost={canonicalHost}
                      slugInput={slugInput}
                      onSlugChange={setSlugInput}
                      onGenerateRandomSlug={() =>
                        void handleGenerateRandomSlug()
                      }
                      slugStatus={slugStatus}
                    />
                  )}{" "}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-medium text-zinc-300">
                        Description
                      </label>
                      <Input
                        aria-label="Description"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Short summary of the project or destination"
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-medium text-zinc-300">
                          Tags (comma-separated)
                        </label>
                        {type === "HUB" && (
                          <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-zinc-400">
                            <span>Show on HUB</span>
                            <Switch
                              checked={isHubSectionVisible(
                                hubAppearance.sectionVisibility,
                                "tags",
                              )}
                              onCheckedChange={(checked) =>
                                setHubAppearance((prev) => ({
                                  ...prev,
                                  sectionVisibility: {
                                    ...(prev.sectionVisibility ?? {}),
                                    tags: checked,
                                  },
                                }))
                              }
                              ariaLabel="Show tags on HUB page"
                            />
                          </label>
                        )}
                      </div>
                      <Input
                        aria-label="Tags"
                        value={tagsText}
                        onChange={(e) => setTagsText(e.target.value)}
                        placeholder="nextjs, turso, opensource"
                        className="mt-1"
                      />
                    </div>
                  </div>
                  {type === "HUB" && (
                    <HubLinksEditor items={hubLinks} onChange={setHubLinks} />
                  )}
                  {type === "HUB" && (
                    <SlugInputField
                      canonicalHost={canonicalHost}
                      slugInput={slugInput}
                      onSlugChange={setSlugInput}
                      onGenerateRandomSlug={() =>
                        void handleGenerateRandomSlug()
                      }
                      slugStatus={slugStatus}
                    />
                  )}
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                      Icon
                    </label>
                    <IconPicker value={icon} onChange={setIcon} />
                  </div>
                  {type === "HUB" && (
                    <>
                      {" "}
                      <HubTechStackEditor
                        open={techStackOpen}
                        onToggle={() => setTechStackOpen((prev) => !prev)}
                        items={hubAppearance.techStack ?? []}
                        tags={parsedTagsList}
                        visible={isHubSectionVisible(
                          hubAppearance.sectionVisibility,
                          "techStack",
                        )}
                        onVisibleChange={(checked) =>
                          setHubAppearance((prev) => ({
                            ...prev,
                            sectionVisibility: {
                              ...(prev.sectionVisibility ?? {}),
                              techStack: checked,
                            },
                          }))
                        }
                        sectionTitle={hubAppearance.techStackTitle ?? ""}
                        onSectionTitleChange={(titleVal) =>
                          setHubAppearance((prev) => ({
                            ...prev,
                            techStackTitle: titleVal || null,
                          }))
                        }
                        onChange={(techStack) =>
                          setHubAppearance((prev) => ({ ...prev, techStack }))
                        }
                      />
                      <HubGalleryEditor
                        open={galleryOpen}
                        onToggle={() => setGalleryOpen((prev) => !prev)}
                        items={hubAppearance.gallery ?? []}
                        visible={isHubSectionVisible(
                          hubAppearance.sectionVisibility,
                          "gallery",
                        )}
                        onVisibleChange={(checked) =>
                          setHubAppearance((prev) => ({
                            ...prev,
                            sectionVisibility: {
                              ...(prev.sectionVisibility ?? {}),
                              gallery: checked,
                            },
                          }))
                        }
                        sectionTitle={hubAppearance.galleryTitle ?? ""}
                        onSectionTitleChange={(titleVal) =>
                          setHubAppearance((prev) => ({
                            ...prev,
                            galleryTitle: titleVal || null,
                          }))
                        }
                        onChange={(gallery) =>
                          setHubAppearance((prev) => ({ ...prev, gallery }))
                        }
                      />
                    </>
                  )}
                </>
              )}
              {section === "Appearance" && (
                <>
                  {" "}
                  <HubAppearanceSection
                    category={category}
                    activeAccent={previewThemeTokens.accentHex}
                    canvas={previewThemeTokens.canvasHex}
                    studioAccent={resolveThemeTokens(studioSettings).accentHex}
                    appearance={hubAppearance}
                    onChange={setHubAppearance}
                    customOgImageUrl={ogMode === "custom" ? ogImageUrl : ""}
                    tagsCount={parsedTagsList.length}
                    themePreset={themePreset}
                    onThemePresetChange={setThemePreset}
                    themeAccentHex={themeAccentHex}
                    onThemeAccentHexChange={setThemeAccentHex}
                  />
                  <HubThemeOverrideSection
                    open={themeOpen}
                    onToggle={() => setThemeOpen((prev) => !prev)}
                    themeSurfaceTone={themeSurfaceTone}
                    onThemeSurfaceToneChange={setThemeSurfaceTone}
                    themeGlowIntensity={themeGlowIntensity}
                    onThemeGlowIntensityChange={setThemeGlowIntensity}
                    previewThemeTokens={previewThemeTokens}
                  />
                </>
              )}
              {section === "Publishing" && (
                <>
                  {" "}
                  <div className="space-y-3 rounded-xl border border-zinc-800/80 bg-[#111114]/60 p-3">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <label className="flex items-center justify-between gap-2 text-xs text-zinc-300">
                        <span>Active Link</span>
                        <Switch
                          checked={isActive}
                          onCheckedChange={setIsActive}
                          ariaLabel="Active link"
                        />
                      </label>
                      <label className="flex items-center justify-between gap-2 text-xs text-zinc-300">
                        <span>Public Directory (/)</span>
                        <Switch
                          checked={isPublic}
                          onCheckedChange={setIsPublic}
                          ariaLabel="Visible on public directory"
                        />
                      </label>
                      <label className="flex items-center justify-between gap-2 text-xs text-zinc-300">
                        <span>Featured Spotlight</span>
                        <Switch
                          checked={isPinned}
                          onCheckedChange={setIsPinned}
                          ariaLabel="Featured visual spotlight"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-1 gap-3 border-t border-zinc-800/70 pt-2.5 sm:grid-cols-2">
                      <div>
                        <label className="text-[11px] font-medium text-zinc-300">
                          Editorial Sort Order (lower appears first)
                        </label>
                        <Input
                          type="number"
                          value={sortOrderInput}
                          onChange={(e) => setSortOrderInput(e.target.value)}
                          aria-label="Editorial sort order"
                          className="mt-1 font-mono text-xs"
                        />
                      </div>

                      {type === "HUB" && (
                        <label className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800/80 bg-[#09090b]/70 px-3 py-2 text-xs text-zinc-300">
                          <div>
                            <span className="block font-medium">
                              Search Engine noindex
                            </span>
                            <span className="text-[10px] text-zinc-500">
                              Omit public HUB from sitemap &amp; search indexing
                            </span>
                          </div>
                          <Switch
                            checked={isNoindex}
                            onCheckedChange={setIsNoindex}
                            ariaLabel="Exclude HUB from search indexing"
                          />
                        </label>
                      )}
                    </div>

                    <p className="text-[11px] text-zinc-400">
                      {directoryVisible
                        ? "Listed in the public directory."
                        : !isPublic
                          ? "Unlisted. Visitors can use the short URL directly when access is available."
                          : !categoryVisible
                            ? "Hidden from the directory because this category is hidden."
                            : "Hidden from the directory while paused or expired."}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-medium text-zinc-300">
                        Access PIN{" "}
                        {initialLink?.hasPin ? "(Configured)" : "(Optional)"}
                      </label>
                      <Input
                        type="password"
                        value={pinInput}
                        onChange={(e) => setPinInput(e.target.value)}
                        placeholder={
                          initialLink?.hasPin ? "New PIN..." : "Min. 4 chars"
                        }
                        className="mt-1 text-xs"
                      />
                      {initialLink?.hasPin && (
                        <label className="mt-1 flex items-center gap-1.5 text-[11px] text-zinc-400">
                          <input
                            type="checkbox"
                            checked={clearExistingPin}
                            onChange={(e) =>
                              setClearExistingPin(e.target.checked)
                            }
                          />
                          Remove current PIN
                        </label>
                      )}
                    </div>
                    <div>
                      <label className="text-xs font-medium text-zinc-300">
                        Max Clicks (Optional)
                      </label>
                      <Input
                        type="number"
                        min={1}
                        value={maxClicksInput}
                        onChange={(e) => setMaxClicksInput(e.target.value)}
                        placeholder="Unlimited"
                        className="mt-1 text-xs"
                      />
                    </div>
                  </div>
                  <label className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800/80 bg-[#111114]/60 px-3 py-2.5 text-xs text-zinc-300">
                    <div>
                      <span className="block font-medium">
                        18+ Content Age Gate
                      </span>
                      <span className="text-[10px] text-zinc-500">
                        Require visitors to confirm minimum age before
                        continuing
                      </span>
                    </div>
                    <Switch
                      checked={isAgeRestricted}
                      onCheckedChange={setIsAgeRestricted}
                      ariaLabel="Require 18+ age verification before accessing link"
                    />
                  </label>
                  <ScheduleExpirationSection
                    open={scheduleOpen}
                    onToggle={() => setScheduleOpen((prev) => !prev)}
                    startsAtInput={startsAtInput}
                    onStartsAtChange={setStartsAtInput}
                    expiresAtInput={expiresAtInput}
                    onExpiresAtChange={setExpiresAtInput}
                    expiredRedirectUrl={expiredRedirectUrl}
                    onExpiredRedirectUrlChange={setExpiredRedirectUrl}
                  />
                  {type === "DIRECT" && (
                    <>
                      <RoutingRulesSection
                        open={routingOpen}
                        onToggle={() => setRoutingOpen((prev) => !prev)}
                        routingRules={routingRules}
                        onChange={setRoutingRules}
                      />
                      <IframeCloakingSection
                        open={cloakingOpen}
                        onToggle={() => setCloakingOpen((prev) => !prev)}
                        isCloaked={isCloaked}
                        onCloakedChange={setIsCloaked}
                        destinationUrl={destinationUrl}
                        isCheckingFrame={isCheckingFrame}
                        frameCheckError={frameCheckError}
                        frameCheckResult={frameCheckResult}
                        onCheckFrameCompatibility={() =>
                          void handleCheckFrameCompatibility()
                        }
                      />
                    </>
                  )}
                  <SocialPreviewFieldset
                    ogMode={ogMode}
                    onOgModeChange={setOgMode}
                    ogImageUrl={ogImageUrl}
                    onOgImageUrlChange={setOgImageUrl}
                    title={title}
                    description={description}
                    slugInput={slugInput}
                    category={category}
                    type={type}
                    hasPin={hasDraftPin}
                    isPreviewing={isPreviewing}
                    previewUrl={
                      generatedFor === JSON.stringify(socialCardDraft)
                        ? previewUrl
                        : ""
                    }
                    previewError={previewError}
                    onGeneratePreview={(body) =>
                      void handleGenerateOgPreview(body)
                    }
                  />
                  <details className="editor-details">
                    <summary>Compatibility settings</summary>
                    <label>
                      Resolution mode
                      <Select
                        aria-label="Resolution mode"
                        value={type}
                        onChange={(e) => setType(e.target.value as LinkType)}
                      >
                        <option value="DIRECT">Direct link</option>
                        <option value="HUB">Project HUB</option>
                      </Select>
                    </label>
                    {type === "HUB" && (
                      <label>
                        Legacy Density Fallback
                        <Select
                          aria-label="Legacy Density Fallback"
                          value={hubAppearance.layout ?? ""}
                          onChange={(e) =>
                            setHubAppearance({
                              ...hubAppearance,
                              layout: (e.target.value || undefined) as
                                | HubLayoutMode
                                | undefined,
                            })
                          }
                        >
                          <option value="">Auto</option>
                          {HUB_LAYOUT_MODES.map((m) => (
                            <option key={m}>{m}</option>
                          ))}
                        </Select>
                      </label>
                    )}
                  </details>
                </>
              )}
            </div>
          </div>
          <aside className="editor-result">
            {type === "HUB" ? (
              <HubLivePreviewPanel
                categoryLabel={
                  categoryChoices.find((c) => c.slug === category)?.label
                }
                device={hubPreviewDevice}
                onDeviceChange={setHubPreviewDevice}
                previewThemeTokens={previewThemeTokens}
                linkTheme={buildThemeOverride()}
                category={category}
                slug={normalizeSlug(slugInput)}
                title={title}
                description={description}
                tags={parsedTagsList}
                hubLinks={hubLinks}
                hubAppearance={hubAppearance}
              />
            ) : (
              <DirectLinkPreview
                item={{
                  slug: normalizeSlug(slugInput) || "your-slug",
                  shortUrl:
                    getCanonicalUrl() +
                    "/" +
                    (normalizeSlug(slugInput) || "your-slug"),
                  type: "DIRECT",
                  title: title || "Untitled link",
                  description,
                  category,
                  tags: parsedTagsList,
                  icon,
                  isPinned,
                  sortOrder: 0,
                  hasPin: hasDraftPin,
                  isAgeRestricted,
                  isScheduled: Boolean(
                    startsAtInput && new Date(startsAtInput) > new Date(),
                  ),
                  startsAt: startsAtInput || null,
                  theme: sourceLink?.theme ?? null,
                }}
                settings={studioSettings}
                visible={directoryVisible}
                destination={destinationUrl}
                rules={sanitizeRoutingDrafts(routingRules)}
              />
            )}
          </aside>
        </div>
        <div className="editor-footer">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          {type === "HUB" && (
            <Button
              type="button"
              variant="secondary"
              disabled={isSubmitting || slugStatus.state === "blocked"}
              onClick={() => void submitLink(false)}
            >
              Save unlisted
            </Button>
          )}
          <Button
            type="submit"
            disabled={isSubmitting || slugStatus.state === "blocked"}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : isEdit ? (
              "Save Changes"
            ) : (
              "Create Link"
            )}
          </Button>
        </div>
      </form>
    </DialogModal>
  );
}
