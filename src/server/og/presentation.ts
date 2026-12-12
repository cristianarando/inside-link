import { createHash } from "node:crypto";
import { getCanonicalHost, getCanonicalUrl } from "@/lib/env";
import {
  DEFAULT_OG_PATH,
  PROTECTED_OG_PATH,
  PUBLISHED_OG_PREFIX,
} from "@/lib/seo-assets";
import type { LinkDTO, SiteSettingsDTO } from "@/lib/types/link-dto";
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
    label: "PROTECTED",
    slug: "",
  };
}

export function buildOgPresentation(link?: OgLink) {
  if (link?.hasPin) return buildProtectedOgPresentation();
  if (!link || link.ogMode === "minimal") {
    return {
      title: "InsideLink",
      description: "Official links and project resources.",
      label: "DIRECTORY",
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

export function buildHomeOgPresentation(
  settings?: Partial<Pick<SiteSettingsDTO, "displayName" | "headline" | "bio">>,
): OgPresentation {
  const displayName = settings?.displayName?.trim() || "Cristian Arando";
  const bio =
    settings?.bio?.trim() ||
    "Curated directory of full-stack software projects, interactive micro-landings, open-source repositories, and verified profiles.";
  return {
    title: clip(`${displayName} — Official Links & Projects`, 76),
    description: clip(bio, 128),
    label: "OFFICIAL LINKS & PROJECTS",
    slug: "",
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
