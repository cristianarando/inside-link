import { getCanonicalHost } from "@/lib/env";
import type { LinkDTO } from "@/lib/types/link-dto";
import {
  getCanonicalBaseUrl,
  getPortfolioBaseUrl,
  resolvePublicOg,
} from "@/server/og/presentation";

export { getCanonicalBaseUrl, getPortfolioBaseUrl };

export function renderOgMetaTags(
  link: LinkDTO,
  categoryVisible = false,
): string {
  const { presentation, image, discoverable } = resolvePublicOg(
    link,
    categoryVisible,
  );
  const title = escapeHtml(presentation.title);
  const description = escapeHtml(presentation.description);
  const url = escapeHtml(image.url);
  const canonical = escapeHtml(link.shortUrl);
  const canonicalTag =
    discoverable && link.type === "HUB"
      ? `<link rel="canonical" href="${canonical}" />\n  `
      : "";
  return `${canonicalTag}<meta property="og:type" content="website" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="${escapeHtml(getCanonicalHost())}" />
  <meta property="og:locale" content="en_US" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  ${discoverable ? `<meta property="og:url" content="${canonical}" />` : ""}
  <meta property="og:image" content="${url}" />
  <meta property="og:image:alt" content="${title}" />
  ${image.generated ? '<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />' : ""}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="${url}" />
  <meta name="twitter:image:alt" content="${title}" />`;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Renders a lightweight HTML document with Open Graph and Twitter Card metadata
 * for social preview crawlers (WhatsApp, LinkedIn, X, Discord, Slack, Telegram).
 * Never exposes the private destination URL when the link is PIN-protected.
 */
export function renderOpenGraphHtml(
  link: LinkDTO,
  categoryVisible: boolean,
): string {
  const { presentation, discoverable } = resolvePublicOg(link, categoryVisible);
  const title = escapeHtml(presentation.title);
  const description = escapeHtml(presentation.description);

  const canClientRedirect =
    discoverable && link.type === "DIRECT" && Boolean(link.destinationUrl);
  const safeDestination =
    canClientRedirect && link.destinationUrl
      ? escapeHtml(link.destinationUrl)
      : "";
  const redirectScript =
    canClientRedirect && link.destinationUrl
      ? `<script>window.location.replace(${JSON.stringify(link.destinationUrl).replace(/</g, "\\u003c")});</script>`
      : "";

  return `<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title}</title>
  <meta name="description" content="${description}" />
  ${renderOgMetaTags(link, categoryVisible)}
  ${redirectScript}
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#09090b;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;padding:16px}
    main{max-width:420px;width:100%;border:1px solid #27272a;background:#18181b;border-radius:16px;padding:28px;text-align:center}
    h1{margin:0 0 10px;font-size:20px;font-weight:600}
    p{margin:0 0 20px;font-size:14px;color:#a1a1aa;line-height:1.5}
    a{display:inline-block;padding:10px 18px;border-radius:10px;background:#10b981;color:#052e16;font-weight:600;font-size:13px;text-decoration:none}
  </style>
</head>
<body>
  <main>
    <h1>${title}</h1>
    <p>${description}</p>
    ${safeDestination ? `<a href="${safeDestination}">Continue to destination &rarr;</a>` : ""}
  </main>
</body>
</html>`;
}
