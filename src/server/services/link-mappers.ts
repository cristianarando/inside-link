import { eq, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { normalizeCategorySlug } from "@/lib/categories";
import {
  isSafeEditorialImageUrl,
  resolveEffectiveHeroComposition,
  resolveHubPreset,
  resolveHubPresetId,
  safeParseHubAppearance,
  type HubAppearance,
} from "@/lib/hub-appearance";
import { RoutingRuleSchema, type RoutingRule } from "@/lib/smart-routing";
import { LinkThemeOverrideSchema, type LinkThemeOverride } from "@/lib/themes";
import type {
  LinkBackupItem,
  LinkCategory,
  LinkDTO,
  LinkHealthStatus,
  PublicLinkDTO,
} from "@/lib/types/link-dto";
import {
  HubLinkItemSchema,
  type HubLinkItem,
} from "@/lib/validations/link.schema";
import { categories, links, type Link } from "../db/schema";
import { LinkServiceError, type AppDatabase } from "./link-errors";

export const TagsSchema = z.array(z.string());
export const HubLinksSchema = z.array(HubLinkItemSchema);
export const RoutingRulesArraySchema = z.array(RoutingRuleSchema);
export const LinkHealthStatusSchema = z.enum([
  "healthy",
  "redirect",
  "broken",
  "timeout",
]);

export function canonicalBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_CANONICAL_URL || "https://links.cristianarando.dev"
  ).replace(/\/+$/, "");
}

export function safeJsonArray<T>(
  raw: string | null,
  parser: z.ZodType<T[], z.ZodTypeDef, unknown>,
): T[] | null {
  if (!raw) return null;
  try {
    const result = parser.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

function safeParseTheme(raw: string | null): LinkThemeOverride | null {
  if (!raw) return null;
  try {
    const parsed = LinkThemeOverrideSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return null;
    const data = parsed.data;
    if (
      !data.preset &&
      !data.accentHex &&
      !data.surfaceTone &&
      !data.glowIntensity
    ) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

function safeParseHealthStatus(raw: string | null): LinkHealthStatus | null {
  if (!raw) return null;
  const parsed = LinkHealthStatusSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

export function toCategory(value: string): LinkCategory {
  const normalized = normalizeCategorySlug(value);
  return normalized.length >= 2 ? normalized : "project";
}

function isSelfReferencingUrl(
  candidateUrl: string | null | undefined,
  slug: string,
): boolean {
  if (!candidateUrl) return false;
  try {
    const candidate = new URL(candidateUrl);
    const canonical = new URL(canonicalBaseUrl());
    const cleanCandidatePath = candidate.pathname
      .replace(/^\/+|\/+$/g, "")
      .toLowerCase();
    return (
      candidate.hostname.toLowerCase() === canonical.hostname.toLowerCase() &&
      cleanCandidatePath === slug.toLowerCase()
    );
  } catch {
    return false;
  }
}

/** Rejects redirect, expiry fallback, cover target, and routing URLs pointing back to `/{slug}`. */
export function assertNoSelfRedirectLoop(
  slug: string,
  payload: {
    type?: string;
    destinationUrl?: string | null;
    expiredRedirectUrl?: string | null;
    routingRules?: readonly RoutingRule[] | null;
    hubAppearance?: HubAppearance | null;
  },
): void {
  if (
    payload.type === "DIRECT" &&
    isSelfReferencingUrl(payload.destinationUrl, slug)
  ) {
    throw new LinkServiceError(
      "VALIDATION_ERROR",
      `Destination URL cannot point back to /${slug} (redirect loop)`,
      {
        destinationUrl: [
          `Self-referencing redirect loop to /${slug} is not allowed`,
        ],
      },
    );
  }

  if (
    payload.type === "HUB" &&
    isSelfReferencingUrl(payload.hubAppearance?.coverTargetUrl, slug)
  ) {
    throw new LinkServiceError(
      "VALIDATION_ERROR",
      `Cover target URL cannot point back to /${slug} (redirect loop)`,
      {
        hubAppearance: [
          `Self-referencing cover target URL to /${slug} is not allowed`,
        ],
      },
    );
  }

  if (isSelfReferencingUrl(payload.expiredRedirectUrl, slug)) {
    throw new LinkServiceError(
      "VALIDATION_ERROR",
      `Expired fallback URL cannot point back to /${slug} (redirect loop)`,
      {
        expiredRedirectUrl: [
          `Self-referencing redirect loop to /${slug} is not allowed`,
        ],
      },
    );
  }

  if (payload.type === "DIRECT" && payload.routingRules) {
    for (const rule of payload.routingRules) {
      if (isSelfReferencingUrl(rule.destinationUrl, slug)) {
        throw new LinkServiceError(
          "VALIDATION_ERROR",
          `Smart routing rule destination cannot point back to /${slug}`,
          {
            routingRules: [
              `Rule "${rule.label || rule.id}" creates a redirect loop to /${slug}`,
            ],
          },
        );
      }
    }
  }
}

export function validateOgMode(
  mode: Link["ogMode"],
  imageUrl: string | null,
): void {
  if (mode === "custom" && !imageUrl) {
    throw new LinkServiceError(
      "VALIDATION_ERROR",
      "Custom OG mode requires an image URL",
      {
        ogImageUrl: ["Enter an image URL for custom mode."],
      },
    );
  }
}

/** Verifies that `categorySlug` exists in the `categories` catalog table. */
export async function assertCategoryInCatalog(
  db: AppDatabase,
  categorySlug: string,
): Promise<string> {
  const normalized = categorySlug.trim().toLowerCase();
  const rows = await db
    .select({ slug: categories.slug })
    .from(categories)
    .where(eq(categories.slug, normalized))
    .limit(1);
  if (!rows[0]) {
    throw new LinkServiceError(
      "VALIDATION_ERROR",
      `Unknown category "${normalized}"`,
      {
        category: [`Category "${normalized}" does not exist in catalog`],
      },
    );
  }
  return rows[0].slug;
}

export function isLinkExpired(
  row: Pick<Link, "expiresAt" | "maxClicks" | "clicksCount">,
  now: Date = new Date(),
): boolean {
  if (row.expiresAt && row.expiresAt.getTime() <= now.getTime()) return true;
  if (row.maxClicks !== null && row.clicksCount >= row.maxClicks) return true;
  return false;
}

export function isLinkScheduled(
  row: Pick<Link, "startsAt">,
  now: Date = new Date(),
): boolean {
  return Boolean(row.startsAt && row.startsAt.getTime() > now.getTime());
}

/** Maps a DB `Link` row to full owner DTO (never exposes `passwordHash`). */
export function toLinkDTO(row: Link, now: Date = new Date()): LinkDTO {
  return {
    id: row.id,
    slug: row.slug,
    shortUrl: `${canonicalBaseUrl()}/${row.slug}`,
    type: row.type,
    destinationUrl: row.destinationUrl,
    redirectStatus: row.redirectStatus,
    forwardQueryParams: row.forwardQueryParams,
    hubLinks: safeJsonArray<HubLinkItem>(row.hubLinksJson, HubLinksSchema),
    title: row.title,
    description: row.description,
    ogImageUrl: row.ogImageUrl,
    ogMode: row.ogMode,
    category: toCategory(row.category),
    tags: safeJsonArray<string>(row.tagsJson, TagsSchema) ?? [],
    icon: row.icon,
    isActive: row.isActive,
    isPublic: row.isPublic,
    isPinned: row.isPinned,
    sortOrder: row.sortOrder ?? 0,
    isNoindex: Boolean(row.isNoindex),
    hasPin: row.passwordHash !== null,
    isAgeRestricted: Boolean(row.isAgeRestricted),
    isScheduled: isLinkScheduled(row, now),
    startsAt: row.startsAt ? row.startsAt.toISOString() : null,
    isExpired: isLinkExpired(row, now),
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    expiredRedirectUrl: row.expiredRedirectUrl ?? null,
    maxClicks: row.maxClicks,
    clicksCount: row.clicksCount,
    isCloaked: row.isCloaked,
    theme: safeParseTheme(row.themeJson),
    hubAppearance: safeParseHubAppearance(row.hubAppearanceJson),
    routingRules:
      safeJsonArray<RoutingRule>(
        row.routingRulesJson,
        RoutingRulesArraySchema,
      ) ?? [],
    healthStatus: safeParseHealthStatus(row.healthStatus),
    healthStatusCode: row.healthStatusCode ?? null,
    healthLatencyMs: row.healthLatencyMs ?? null,
    healthCheckedAt: row.healthCheckedAt
      ? row.healthCheckedAt.toISOString()
      : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Maps a DB `Link` row to a redacted public DTO (omits internal `id` and private/protected covers). */
export function toPublicLinkDTO(
  row: Link,
  now: Date = new Date(),
): PublicLinkDTO {
  const scheduled = isLinkScheduled(row, now);
  const hasPin = row.passwordHash !== null;
  const isAgeRestricted = Boolean(row.isAgeRestricted);
  const appearance = safeParseHubAppearance(row.hubAppearanceJson);
  const canExposePublicVisuals =
    row.type === "HUB" &&
    row.isPublic &&
    !hasPin &&
    !isAgeRestricted &&
    !scheduled;
  const canExposeCover =
    canExposePublicVisuals &&
    Boolean(
      appearance?.coverImageUrl &&
      isSafeEditorialImageUrl(appearance.coverImageUrl),
    );
  const categorySlug = toCategory(row.category);
  const preset = resolveHubPreset(appearance, categorySlug);
  const effectiveHero = resolveEffectiveHeroComposition(appearance, preset);
  const canExposeHeroArtwork =
    canExposePublicVisuals &&
    Boolean(appearance?.heroArtwork) &&
    (effectiveHero === "conceptual" || effectiveHero === "split");
  const canExposeCoverMedia = canExposeCover && effectiveHero !== "minimal";

  return {
    slug: row.slug,
    shortUrl: `${canonicalBaseUrl()}/${row.slug}`,
    type: row.type,
    title: row.title,
    description: row.description,
    category: categorySlug,
    tags: safeJsonArray<string>(row.tagsJson, TagsSchema) ?? [],
    icon: row.icon,
    isPinned: row.isPinned,
    sortOrder: row.sortOrder ?? 0,
    hasPin,
    isAgeRestricted,
    isScheduled: scheduled,
    startsAt: row.startsAt ? row.startsAt.toISOString() : null,
    theme: safeParseTheme(row.themeJson),
    coverImageUrl: canExposeCoverMedia ? appearance!.coverImageUrl! : null,
    coverAlt: canExposeCoverMedia ? (appearance?.coverAlt ?? null) : null,
    coverFit: canExposeCoverMedia ? (appearance?.coverFit ?? "cover") : null,
    heroArtwork: canExposeHeroArtwork
      ? (appearance?.heroArtwork ?? null)
      : null,
    eyebrow: canExposePublicVisuals ? (appearance?.eyebrow ?? null) : null,
    layoutPreset: canExposePublicVisuals
      ? resolveHubPresetId(appearance, categorySlug)
      : null,
  };
}

/** Maps a DB `Link` row to exportable backup shape without secrets or click totals. */
export function toLinkBackupItem(row: Link): LinkBackupItem {
  return {
    slug: row.slug,
    type: row.type,
    destinationUrl: row.destinationUrl,
    redirectStatus: row.redirectStatus,
    forwardQueryParams: row.forwardQueryParams,
    hubLinks: safeJsonArray<HubLinkItem>(row.hubLinksJson, HubLinksSchema),
    title: row.title,
    description: row.description,
    ogImageUrl: row.ogImageUrl,
    ogMode: row.ogMode,
    category: toCategory(row.category),
    tags: safeJsonArray<string>(row.tagsJson, TagsSchema) ?? [],
    icon: row.icon,
    isActive: row.isActive,
    isPublic: row.isPublic,
    isPinned: row.isPinned,
    sortOrder: row.sortOrder ?? 0,
    isNoindex: Boolean(row.isNoindex),
    hasPin: row.passwordHash !== null,
    isAgeRestricted: Boolean(row.isAgeRestricted),
    startsAt: row.startsAt ? row.startsAt.toISOString() : null,
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    expiredRedirectUrl: row.expiredRedirectUrl ?? null,
    maxClicks: row.maxClicks,
    isCloaked: row.isCloaked,
    theme: safeParseTheme(row.themeJson),
    hubAppearance: safeParseHubAppearance(row.hubAppearanceJson),
    routingRules:
      safeJsonArray<RoutingRule>(
        row.routingRulesJson,
        RoutingRulesArraySchema,
      ) ?? [],
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function notExpiredSql(nowMs: number): SQL {
  return sql`((${links.expiresAt} IS NULL OR ${links.expiresAt} > ${nowMs}) AND (${links.maxClicks} IS NULL OR ${links.clicksCount} < ${links.maxClicks}))`;
}

export function expiredSql(nowMs: number): SQL {
  return sql`((${links.expiresAt} IS NOT NULL AND ${links.expiresAt} <= ${nowMs}) OR (${links.maxClicks} IS NOT NULL AND ${links.clicksCount} >= ${links.maxClicks}))`;
}

export function searchSql(term: string): SQL {
  // Escape SQLite LIKE wildcards so searches match literal characters safely.
  const escaped = term.replace(/[\\%_]/g, (ch) => `\\${ch}`);
  const pattern = `%${escaped}%`;
  return sql`(${links.slug} LIKE ${pattern} ESCAPE '\\' OR ${links.title} LIKE ${pattern} ESCAPE '\\' OR ${links.description} LIKE ${pattern} ESCAPE '\\' OR ${links.destinationUrl} LIKE ${pattern} ESCAPE '\\' OR ${links.tagsJson} LIKE ${pattern} ESCAPE '\\')`;
}
