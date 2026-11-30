import {
  fetchWithSafeRedirects,
  MetadataServiceError,
  type PreviewMetadataDeps,
} from "./ssrf-guard";

export * from "./ssrf-guard";
export * from "./url-probes";

export type SuggestedLinkIcon =
  | "github"
  | "linkedin"
  | "twitter"
  | "youtube"
  | "book-open"
  | "globe";

export interface MetadataPreviewResult {
  url: string;
  title: string | null;
  description: string | null;
  icon: SuggestedLinkIcon;
}

const MAX_HTML_BYTES = 64 * 1024;

function decodeHtmlEntities(input: string): string {
  const named: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
  };

  return input
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : _;
    })
    .replace(/&#([0-9]+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : _;
    })
    .replace(
      /&([a-z]+);/gi,
      (full, name: string) => named[name.toLowerCase()] ?? full,
    );
}

function cleanText(
  raw: string | null | undefined,
  maxLength: number,
): string | null {
  if (!raw) return null;
  const decoded = decodeHtmlEntities(raw).replace(/\s+/g, " ").trim();
  if (!decoded) return null;
  return decoded.length > maxLength
    ? decoded.slice(0, maxLength).trimEnd()
    : decoded;
}

function extractMetaContent(html: string, keys: string[]): string | null {
  const metaTagRegex = /<meta\b[^>]*>/gi;
  const attrRegex =
    /([a-zA-Z0-9:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;

  let match: RegExpExecArray | null;
  while ((match = metaTagRegex.exec(html)) !== null) {
    const tag = match[0];
    const attrs: Record<string, string> = {};
    let attrMatch: RegExpExecArray | null;
    attrRegex.lastIndex = 0;
    while ((attrMatch = attrRegex.exec(tag)) !== null) {
      const attrName = attrMatch[1]!.toLowerCase();
      const attrVal = attrMatch[2] ?? attrMatch[3] ?? attrMatch[4] ?? "";
      attrs[attrName] = attrVal;
    }

    const key = (attrs["property"] ?? attrs["name"] ?? "").trim().toLowerCase();
    if (keys.includes(key) && attrs["content"]) {
      return attrs["content"];
    }
  }
  return null;
}

function extractHtmlTitle(html: string): string | null {
  const match = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return match ? (match[1] ?? null) : null;
}

export function suggestIconForUrl(url: URL): SuggestedLinkIcon {
  const host = url.hostname.toLowerCase();
  const path = url.pathname.toLowerCase();

  if (host === "github.com" || host.endsWith(".github.com")) return "github";
  if (host === "linkedin.com" || host.endsWith(".linkedin.com"))
    return "linkedin";
  if (
    host === "twitter.com" ||
    host.endsWith(".twitter.com") ||
    host === "x.com" ||
    host.endsWith(".x.com")
  ) {
    return "twitter";
  }
  if (
    host === "youtube.com" ||
    host.endsWith(".youtube.com") ||
    host === "youtu.be"
  ) {
    return "youtube";
  }
  if (
    host.startsWith("docs.") ||
    host.endsWith(".readthedocs.io") ||
    host === "medium.com" ||
    host.endsWith(".medium.com") ||
    host === "dev.to" ||
    host === "substack.com" ||
    host.endsWith(".substack.com") ||
    host === "notion.so" ||
    host.endsWith(".notion.site") ||
    path.startsWith("/docs") ||
    path.startsWith("/blog")
  ) {
    return "book-open";
  }

  return "globe";
}

async function readLimitedHtml(response: Response): Promise<string> {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (totalBytes < MAX_HTML_BYTES) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      const remaining = MAX_HTML_BYTES - totalBytes;
      if (value.byteLength > remaining) {
        chunks.push(value.subarray(0, remaining));
        totalBytes += remaining;
        await reader.cancel().catch(() => undefined);
        break;
      }
      chunks.push(value);
      totalBytes += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return new TextDecoder("utf-8", { fatal: false }).decode(combined);
}

/**
 * Fetches an external HTML page using SSRF-guarded redirects and extracts
 * safe Open Graph title, description, and suggested icon defaults.
 */
export async function previewUrlMetadata(
  rawUrl: string,
  deps: PreviewMetadataDeps = {},
): Promise<MetadataPreviewResult> {
  const { finalUrl, response } = await fetchWithSafeRedirects(rawUrl, deps, {
    method: "GET",
    userAgent: "InsideLink-MetadataPreview/1.0",
    acceptHeader: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1",
    timeoutMessage: "Timed out fetching target URL",
    failureMessage: "Failed to fetch target URL",
  });

  if (!response.ok) {
    await response.body?.cancel().catch(() => undefined);
    throw new MetadataServiceError(
      "FETCH_FAILED",
      `Target URL responded with status ${response.status}`,
      502,
    );
  }

  const icon = suggestIconForUrl(finalUrl);
  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  if (
    contentType &&
    !contentType.includes("text/html") &&
    !contentType.includes("application/xhtml+xml")
  ) {
    await response.body?.cancel().catch(() => undefined);
    return {
      url: finalUrl.toString(),
      title: null,
      description: null,
      icon,
    };
  }

  const html = await readLimitedHtml(response);
  const rawTitle =
    extractMetaContent(html, ["og:title", "twitter:title"]) ??
    extractHtmlTitle(html);
  const rawDescription = extractMetaContent(html, [
    "og:description",
    "description",
    "twitter:description",
  ]);

  return {
    url: finalUrl.toString(),
    title: cleanText(rawTitle, 150),
    description: cleanText(rawDescription, 500),
    icon,
  };
}
