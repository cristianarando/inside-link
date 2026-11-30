"use client";

import React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Sparkles,
  Wand2,
} from "lucide-react";
import { Button, Input, Select, Switch } from "@/components/ui/primitives";
import type { LinkCategory, LinkType, OgMode } from "@/lib/types/link-dto";
import { normalizeSlug } from "@/lib/validations/slug.schema";

export const VALID_REDIRECT_STATUSES = [301, 302, 307, 308] as const;
export type RedirectStatusCode = (typeof VALID_REDIRECT_STATUSES)[number];

export type SlugStatusState =
  | { state: "idle" }
  | { state: "checking"; normalized: string }
  | { state: "available"; normalized: string }
  | { state: "blocked"; normalized: string; message: string };

export function normalizeRedirectStatus(
  code: number | undefined,
): RedirectStatusCode {
  return VALID_REDIRECT_STATUSES.includes(code as RedirectStatusCode)
    ? (code as RedirectStatusCode)
    : 307;
}

export function SlugInputField({
  canonicalHost,
  slugInput,
  onSlugChange,
  onGenerateRandomSlug,
  slugStatus,
}: {
  canonicalHost: string;
  slugInput: string;
  onSlugChange: (val: string) => void;
  onGenerateRandomSlug: () => void;
  slugStatus: SlugStatusState;
}) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <label className="text-xs font-medium text-zinc-300">
          Custom Slug{" "}
          <span className="text-zinc-500">
            (leave empty to autogenerate 6 chars)
          </span>
        </label>
        <button
          type="button"
          onClick={onGenerateRandomSlug}
          className="inline-flex cursor-pointer items-center gap-1 rounded text-xs text-zinc-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50"
        >
          <Sparkles className="h-3 w-3" />
          Autogenerate (6 chars)
        </button>
      </div>
      <div className="mt-1.5 flex items-center rounded-xl border border-zinc-800 bg-[#111114] px-3 focus-within:border-emerald-500/60 focus-within:ring-2 focus-within:ring-emerald-500/30">
        <span className="select-none font-mono text-xs text-zinc-500">
          {canonicalHost}/
        </span>
        <input
          type="text"
          aria-label="Custom slug"
          value={slugInput}
          onChange={(e) => onSlugChange(e.target.value)}
          placeholder="smart-travel-guide"
          className="w-full bg-transparent py-2 pl-1 font-mono text-sm text-white placeholder:text-zinc-600 focus:outline-none"
        />
      </div>

      {slugStatus.state === "checking" && (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-zinc-400">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Checking availability for{" "}
          <code className="text-zinc-200">/{slugStatus.normalized}</code>...
        </p>
      )}
      {slugStatus.state === "available" && (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Available:{" "}
          <code className="font-mono">
            {canonicalHost}/{slugStatus.normalized}
          </code>
        </p>
      )}
      {slugStatus.state === "blocked" && (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-400">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{slugStatus.message}</span>
        </p>
      )}
    </div>
  );
}

export function DirectDestinationFields({
  destinationUrl,
  onDestinationUrlChange,
  onMagicFill,
  isMagicFilling,
  magicFillMessage,
  redirectStatus,
  onRedirectStatusChange,
  forwardQueryParams,
  onForwardQueryParamsChange,
}: {
  destinationUrl: string;
  onDestinationUrlChange: (val: string) => void;
  onMagicFill: () => void;
  isMagicFilling: boolean;
  magicFillMessage: { kind: "success" | "error"; text: string } | null;
  redirectStatus: RedirectStatusCode;
  onRedirectStatusChange: (status: RedirectStatusCode) => void;
  forwardQueryParams: boolean;
  onForwardQueryParamsChange: (val: boolean) => void;
}) {
  return (
    <div className="space-y-3 rounded-xl border border-zinc-800/80 bg-[#111114]/60 p-3.5">
      <div>
        <label className="text-xs font-medium text-zinc-300">
          Destination URL *
        </label>
        <div className="mt-1 flex flex-col gap-2 sm:flex-row">
          <Input
            required
            type="url"
            aria-label="Destination URL"
            value={destinationUrl}
            onChange={(e) => onDestinationUrlChange(e.target.value)}
            placeholder="https://github.com/cristianarando/..."
            className="flex-1 font-mono text-xs"
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onMagicFill}
            disabled={isMagicFilling || !destinationUrl.trim()}
            title="Auto-fill title, description, and icon from URL metadata"
            className="shrink-0 py-2"
          >
            {isMagicFilling ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
            ) : (
              <Wand2 className="h-3.5 w-3.5 text-zinc-300" />
            )}
            Magic Fill
          </Button>
        </div>
        {magicFillMessage && (
          <p
            role="status"
            className={`mt-1.5 text-[11px] ${
              magicFillMessage.kind === "success"
                ? "text-emerald-400"
                : "text-red-400"
            }`}
          >
            {magicFillMessage.text}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <label className="text-xs text-zinc-400">HTTP Status:</label>
          <Select
            aria-label="Redirect status"
            value={redirectStatus}
            onChange={(e) =>
              onRedirectStatusChange(
                normalizeRedirectStatus(Number(e.target.value)),
              )
            }
            className="w-auto rounded-lg px-2.5 py-1 text-xs text-zinc-200"
          >
            <option value={307}>
              307 Temporary (Preserve Method · Recommended)
            </option>
            <option value={308}>308 Permanent (Preserve Method)</option>
            <option value={302}>302 Found (Temporary)</option>
            <option value={301}>301 Moved Permanently (High cache)</option>
          </Select>
        </div>
        <label className="flex items-center gap-2 text-xs text-zinc-300">
          <Switch
            checked={forwardQueryParams}
            onCheckedChange={onForwardQueryParamsChange}
            ariaLabel="Forward Query Params"
          />
          Forward query params (<code>?ref=cv</code>)
        </label>
      </div>
    </div>
  );
}

export function SocialPreviewFieldset({
  ogMode,
  onOgModeChange,
  ogImageUrl,
  onOgImageUrlChange,
  title,
  description,
  slugInput,
  category,
  type,
  hasPin,
  isPreviewing,
  previewUrl,
  previewError,
  onGeneratePreview,
}: {
  ogMode: OgMode;
  onOgModeChange: (mode: OgMode) => void;
  ogImageUrl: string;
  onOgImageUrlChange: (url: string) => void;
  title: string;
  description: string;
  slugInput: string;
  category: LinkCategory;
  type: LinkType;
  hasPin: boolean;
  isPreviewing: boolean;
  previewUrl: string;
  previewError: string;
  onGeneratePreview: (payload: {
    title: string;
    description: string;
    slug: string;
    category: LinkCategory;
    type: LinkType;
    ogMode: OgMode;
    hasPin: boolean;
  }) => void;
}) {
  const customImage =
    !hasPin && ogMode === "custom" && /^https:\/\//i.test(ogImageUrl.trim())
      ? ogImageUrl.trim()
      : "";
  const socialImage = customImage || previewUrl;
  return (
    <fieldset className="space-y-2 rounded-xl border border-zinc-800/80 bg-[#111114]/40 p-3.5">
      <legend className="px-1 text-xs font-medium text-zinc-300">
        Social card
      </legend>
      <div className="flex flex-wrap items-center gap-2">
        <Select
          aria-label="Social preview mode"
          className="w-auto rounded-lg p-2 text-xs text-zinc-200"
          value={ogMode}
          onChange={(event) => onOgModeChange(event.target.value as OgMode)}
        >
          <option value="auto">Automatic</option>
          <option value="custom">Custom image</option>
          <option value="minimal">Generic card</option>
        </Select>
        {!customImage && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPreviewing || !title.trim()}
            onClick={() =>
              onGeneratePreview({
                title,
                description,
                slug: normalizeSlug(slugInput),
                category,
                type,
                ogMode,
                hasPin,
              })
            }
          >
            {isPreviewing ? "Generating..." : "Preview generated card"}
          </Button>
        )}
      </div>
      {ogMode === "custom" && (
        <Input
          type="url"
          aria-label="Custom social image URL"
          placeholder="https://example.com/social-image.png"
          value={ogImageUrl}
          onChange={(event) => onOgImageUrlChange(event.target.value)}
          required
        />
      )}
      {socialImage && (
        <img
          src={socialImage}
          referrerPolicy="no-referrer"
          alt="Social card preview"
          className="w-full rounded-lg border border-zinc-800"
        />
      )}
      {previewError && (
        <p role="status" className="text-xs text-red-300">
          {previewError}
        </p>
      )}
      <p className="text-[11px] text-zinc-500">
        Social previews can show the title and description of unlisted links.
        PIN-protected links use a generic protected card.
      </p>
    </fieldset>
  );
}
