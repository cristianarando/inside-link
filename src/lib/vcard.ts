import type { SiteSettingsDTO } from "@/lib/types/link-dto";

function escapeVCardText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function splitNameParts(displayName: string): {
  family: string;
  given: string;
} {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return { family: "", given: parts[0] || displayName.trim() };
  }
  const given = parts[0] || "";
  const family = parts.slice(1).join(" ");
  return { family, given };
}

function isHttpUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}

function extractEmailFromSocials(
  socialLinks: SiteSettingsDTO["socialLinks"],
): string | null {
  for (const item of socialLinks) {
    const trimmed = item.url.trim();
    if (/^mailto:/i.test(trimmed)) {
      const email = trimmed
        .replace(/^mailto:/i, "")
        .split("?")[0]
        ?.trim();
      if (email) return email;
    }
  }
  return null;
}

/**
 * Generates an RFC 6350 vCard 4.0 document string from InsideLink `SiteSettingsDTO`.
 * Safely escapes structured fields and uses CRLF (`\r\n`) line endings.
 */
export function buildVCardString(
  settings: Pick<
    SiteSettingsDTO,
    "displayName" | "headline" | "bio" | "avatarUrl" | "socialLinks"
  >,
  canonicalUrl?: string,
): string {
  const fullName = settings.displayName.trim() || "Contact";
  const { family, given } = splitNameParts(fullName);
  const lines: string[] = [
    "BEGIN:VCARD",
    "VERSION:4.0",
    `FN:${escapeVCardText(fullName)}`,
    `N:${escapeVCardText(family)};${escapeVCardText(given)};;;`,
  ];

  if (settings.headline?.trim()) {
    lines.push(`TITLE:${escapeVCardText(settings.headline.trim())}`);
  }

  if (settings.bio?.trim()) {
    lines.push(`NOTE:${escapeVCardText(settings.bio.trim())}`);
  }

  if (isHttpUrl(canonicalUrl)) {
    lines.push(`URL:${canonicalUrl.trim()}`);
  }

  if (isHttpUrl(settings.avatarUrl)) {
    lines.push(`PHOTO:${settings.avatarUrl.trim()}`);
  }

  const email = extractEmailFromSocials(settings.socialLinks ?? []);
  if (email) {
    lines.push(`EMAIL;TYPE=work:${email}`);
  }

  const seenUrls = new Set<string>();
  if (isHttpUrl(canonicalUrl)) seenUrls.add(canonicalUrl.trim());
  for (const item of settings.socialLinks ?? []) {
    const url = item.url.trim();
    if (!isHttpUrl(url) || seenUrls.has(url)) continue;
    seenUrls.add(url);
    const label = (item.label || item.platform || "profile")
      .replace(/[^a-z0-9_-]/gi, "")
      .toLowerCase();
    lines.push(`URL;TYPE=${label || "social"}:${url}`);
  }

  lines.push("END:VCARD");
  return `${lines.join("\r\n")}\r\n`;
}

/**
 * Builds and triggers a client-side `.vcf` contact download.
 */
export function downloadVCard(
  settings: Pick<
    SiteSettingsDTO,
    "displayName" | "headline" | "bio" | "avatarUrl" | "socialLinks"
  >,
  canonicalUrl?: string,
): void {
  if (typeof window === "undefined") return;
  const vcfContent = buildVCardString(settings, canonicalUrl);
  const blob = new Blob([vcfContent], {
    type: "text/vcard;charset=utf-8",
  });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  const slugName =
    settings.displayName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "contact";
  anchor.href = objectUrl;
  anchor.download = `${slugName}.vcf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}
