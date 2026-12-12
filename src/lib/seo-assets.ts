// Shared by Next.js metadata and raw HTML route handlers.
export const SEARCH_FAVICON = {
  url: "/apple-icon.png",
  type: "image/png",
  sizes: "180x180",
} as const;

export const SEARCH_FAVICON_TAG = [
  `<link rel="icon" href="/favicon.ico" sizes="any" />`,
  `<link rel="icon" href="/icon.svg" type="image/svg+xml" />`,
  `<link rel="icon" href="${SEARCH_FAVICON.url}" type="${SEARCH_FAVICON.type}" sizes="${SEARCH_FAVICON.sizes}" />`,
  `<link rel="apple-touch-icon" href="${SEARCH_FAVICON.url}" sizes="${SEARCH_FAVICON.sizes}" />`,
].join("\n  ");

export const SITE_BRAND_NAME = "Cristian Arando Links";

export function buildHomeSeoTitle(displayName?: string | null): string {
  return `${displayName?.trim() || "Cristian Arando"} — Official Links & Projects | InsideLink`;
}

export const HOME_OG_PATH = "/api/v1/og/home/image.png";
export const DEFAULT_OG_PATH = "/api/v1/og/default/image.png";
export const PROTECTED_OG_PATH = "/api/v1/og/protected/image.png";
export const PUBLISHED_OG_PREFIX = "/api/v1/og/published/";
