export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function getPublicCanonicalBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_CANONICAL_URL || "https://links.cristianarando.dev"
  ).replace(/\/+$/, "");
}

export function getPublicPortfolioBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_PORTFOLIO_URL || "https://cristianarando.dev"
  ).replace(/\/+$/, "");
}
