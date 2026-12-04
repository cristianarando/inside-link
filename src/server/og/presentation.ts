import { createHash } from "node:crypto";
import { getCanonicalHost, getCanonicalUrl } from "@/lib/env";
import type { LinkDTO } from "@/lib/types/link-dto";
import {
  allowsRichPreview,
  isPubliclyDiscoverable,
} from "@/lib/publication-policy";

type OgLink = Pick<
  LinkDTO,
  "title" | "description" | "slug" | "category" | "type" | "hasPin" | "ogMode"
>;

function clip(value: string, limit: number): string {
  const parts = Array.from(
    new Intl.Segmenter().segment(value.trim().replace(/\s+/g, " ")),
  );
  const text = parts
    .slice(0, limit)
    .map(({ segment }) => segment)
    .join("");
  return parts.length > limit ? `${text.trimEnd()}…` : text;
}

export function buildProtectedOgPresentation() {
  return {
    title: "Protected link",
    description: "This link requires a PIN to open.",
    label: "INSIDELINK",
    slug: "",
  };
}

export function buildOgPresentation(link?: OgLink) {
  if (link?.hasPin) return buildProtectedOgPresentation();
  if (!link || link.ogMode === "minimal") {
    return {
      title: "InsideLink",
      description: "Official links and project resources.",
      label: "INSIDELINK",
      slug: "",
    };
  }

  return {
    title: clip(link.title, 76),
    description: clip(
      link.description || `Official link on ${getCanonicalHost()}.`,
      128,
    ),
    label: link.type === "HUB" ? "PROJECT HUB" : link.category.toUpperCase(),
    slug: clip(`/${link.slug}`, 48),
  };
}

export type OgPresentation = ReturnType<typeof buildOgPresentation>;

export function ogRevision(presentation: OgPresentation): string {
  return createHash("sha256")
    .update(JSON.stringify(["inside-link-card-v6", presentation]))
    .digest("hex")
    .slice(0, 32);
}

export function getCanonicalBaseUrl(): string {
  return getCanonicalUrl();
}

export function getPortfolioBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_PORTFOLIO_URL || "https://cristianarando.dev"
  ).replace(/\/+$/, "");
}

export const PUBLISHED_OG_PREFIX = "/api/v1/og/published/";
export const DEFAULT_OG_PATH = "/api/v1/og/default/image.png";
export const PROTECTED_OG_PATH = "/api/v1/og/protected/image.png";

export function resolvePublicOg(link: LinkDTO, categoryVisible: boolean) {
  const discoverable = isPubliclyDiscoverable(link, categoryVisible);
  const rich = allowsRichPreview(link, categoryVisible);
  const presentation = buildOgPresentation(
    link.hasPin || rich ? link : undefined,
  );
  const custom =
    rich &&
    link.ogMode === "custom" &&
    /^https:\/\//i.test(link.ogImageUrl ?? "");
  if (custom && link.ogImageUrl)
    return {
      discoverable,
      presentation,
      image: { url: link.ogImageUrl, generated: false },
    };

  const path = link.hasPin
    ? PROTECTED_OG_PATH
    : rich
      ? `${PUBLISHED_OG_PREFIX}${link.id}/${ogRevision(presentation)}/image.png`
      : DEFAULT_OG_PATH;
  return {
    discoverable,
    presentation,
    image: { url: `${getCanonicalBaseUrl()}${path}`, generated: true },
  };
}
