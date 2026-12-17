import { and, eq, isNull, sql, type SQL } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import type { PublicSiteMetrics } from "@/lib/pro-widgets";
import { categories, links } from "../db/schema";
import type { AppDatabase } from "./link-errors";

export const PUBLIC_METRICS_CACHE_TTL_MS = 30_000;
export const PUBLIC_METRICS_CACHE_TAG = "public-site-metrics" as const;

export interface PublicSiteMetricsSnapshot {
  metrics: PublicSiteMetrics;
  cachedAtMs: number;
  validUntilMs: number;
}

interface PublicMetricsCacheEntry {
  cachedAtMs: number;
  validUntilMs: number;
  value: PublicSiteMetrics;
}

const publicMetricsCache = new WeakMap<object, PublicMetricsCacheEntry>();

export function getCachedPublicSiteMetrics(
  db: AppDatabase,
  nowMs: number,
): PublicSiteMetrics | null {
  const entry = publicMetricsCache.get(db);
  if (!entry) return null;
  if (nowMs < entry.cachedAtMs || nowMs >= entry.validUntilMs) {
    publicMetricsCache.delete(db);
    return null;
  }
  return {
    publicLinksCount: entry.value.publicLinksCount,
    hubCount: entry.value.hubCount,
    clicks7d: entry.value.clicks7d,
    dailySeries7d: [...entry.value.dailySeries7d],
  };
}

export function setCachedPublicSiteMetrics(
  db: AppDatabase,
  value: PublicSiteMetrics,
  nowMs: number,
  validUntilMs: number,
): void {
  if (validUntilMs <= nowMs) {
    publicMetricsCache.delete(db);
    return;
  }
  publicMetricsCache.set(db, {
    cachedAtMs: nowMs,
    validUntilMs,
    value: {
      publicLinksCount: value.publicLinksCount,
      hubCount: value.hubCount,
      clicks7d: value.clicks7d,
      dailySeries7d: [...value.dailySeries7d],
    },
  });
}

export function invalidatePublicMetricsCache(db: AppDatabase): void {
  publicMetricsCache.delete(db);
  try {
    revalidateTag(PUBLIC_METRICS_CACHE_TAG, { expire: 0 });
  } catch {
    // Outside Next.js request/server lifecycle (e.g., Vitest or standalone scripts)
  }
}

export function notExpiredSql(nowMs: number): SQL {
  return sql`((${links.expiresAt} IS NULL OR ${links.expiresAt} > ${nowMs}) AND (${links.maxClicks} IS NULL OR ${links.clicksCount} < ${links.maxClicks}))`;
}

export function expiredSql(nowMs: number): SQL {
  return sql`((${links.expiresAt} IS NOT NULL AND ${links.expiresAt} <= ${nowMs}) OR (${links.maxClicks} IS NOT NULL AND ${links.clicksCount} >= ${links.maxClicks}))`;
}

export function notScheduledSql(nowMs: number): SQL {
  return sql`(${links.startsAt} IS NULL OR ${links.startsAt} <= ${nowMs})`;
}

export function visibleCategoryExistsSql(): SQL {
  return sql`EXISTS (SELECT 1 FROM ${categories} c WHERE c.slug = ${links.category} AND c.is_visible = 1)`;
}

/**
 * Link-row conditions for cards listed on the public directory `/`
 * (requires explicit `isPublic`, `isActive`, and non-expired status).
 */
export function publicDirectoryLinkConditionsSql(nowMs: number): SQL {
  return and(
    eq(links.isPublic, true),
    eq(links.isActive, true),
    notExpiredSql(nowMs),
  )!;
}

/**
 * Full SQL predicate for the public directory `/` listing, requiring
 * `publicDirectoryLinkConditionsSql` plus an active visible category.
 */
export function publicDirectoryWhereSql(nowMs: number): SQL {
  return and(
    publicDirectoryLinkConditionsSql(nowMs),
    visibleCategoryExistsSql(),
  )!;
}

/**
 * Centralized SQL counterpart of `isPubliclyDiscoverable(link, categoryVisible)`.
 * Used by public site metrics and canonical sitemap discovery so private, unlisted,
 * hidden-category, noindex, cloaked, PIN-protected, 18+ age-gated, scheduled,
 * expired, and deactivated links/HUBs never leak into public aggregations or indices.
 */
export function publicDiscoverableWhereSql(nowMs: number): SQL {
  return and(
    eq(links.isPublic, true),
    eq(links.isActive, true),
    eq(links.isNoindex, false),
    eq(links.isCloaked, false),
    eq(links.isAgeRestricted, false),
    isNull(links.passwordHash),
    notExpiredSql(nowMs),
    notScheduledSql(nowMs),
    visibleCategoryExistsSql(),
  )!;
}

/**
 * Escapes SQLite LIKE wildcards and scopes free-text search by authorization tier.
 * Public search never matches `destination_url`, preventing boolean search-oracle
 * inference of secret destinations on PIN-protected, 18+, scheduled, or cloaked links.
 */
export function searchSql(
  term: string,
  scope: "admin" | "public" = "admin",
): SQL {
  const escaped = term.replace(/[\\%_]/g, (ch) => `\\${ch}`);
  const pattern = `%${escaped}%`;
  if (scope === "public") {
    return sql`(${links.slug} LIKE ${pattern} ESCAPE '\\' OR ${links.title} LIKE ${pattern} ESCAPE '\\' OR ${links.description} LIKE ${pattern} ESCAPE '\\' OR ${links.tagsJson} LIKE ${pattern} ESCAPE '\\')`;
  }
  return sql`(${links.slug} LIKE ${pattern} ESCAPE '\\' OR ${links.title} LIKE ${pattern} ESCAPE '\\' OR ${links.description} LIKE ${pattern} ESCAPE '\\' OR ${links.destinationUrl} LIKE ${pattern} ESCAPE '\\' OR ${links.tagsJson} LIKE ${pattern} ESCAPE '\\')`;
}
