import {
  and,
  asc,
  desc,
  eq,
  gte,
  isNotNull,
  isNull,
  lt,
  ne,
  sql,
  type SQL,
} from "drizzle-orm";
import type { AnySQLiteColumn } from "drizzle-orm/sqlite-core";
import { HUB_COVER_SUB_LINK_ID } from "@/lib/hub-appearance";
import { clickEvents, links } from "../db/schema";
import type { AppDatabase } from "./link.service";

export type AnalyticsRange = "7d" | "30d" | "90d";

export interface DailySeriesPoint {
  date: string; // YYYY-MM-DD (UTC)
  clicks: number;
}

export interface HourlyPoint {
  hour: number; // 0..23 UTC
  clicks: number;
}

export interface BreakdownItem {
  key: string;
  count: number;
  percentage: number;
}

export interface SubLinkBreakdownItem {
  subLinkId: string;
  label: string;
  count: number;
  percentage: number;
  linkId?: string;
  linkTitle?: string;
}

export interface TopLinkItem {
  id: string;
  slug: string;
  title: string;
  clicksInRange: number;
  allTimeClicks: number;
}

export interface RecentClickEventDTO {
  id: string;
  linkId: string;
  slug: string;
  linkTitle: string;
  subLinkId: string | null;
  country: string;
  city: string | null;
  device: string;
  os: string;
  browser: string;
  referrer: string;
  queryParamRef: string | null;
  clickedAt: string; // ISO string
}

export interface AnalyticsSummaryDTO {
  scope: "overview" | "link";
  linkId: string;
  range: AnalyticsRange;
  totalClicksInRange: number;
  previousPeriodClicks: number;
  deltaPercentage: number | null;
  hubSubLinkClicks: number;
  allTimeClicks: number;
  dailySeries: DailySeriesPoint[];
  heatmap90d: DailySeriesPoint[];
  hourlyDistribution: HourlyPoint[];
  countries: BreakdownItem[];
  cities: BreakdownItem[];
  devices: BreakdownItem[];
  os: BreakdownItem[];
  browsers: BreakdownItem[];
  referrers: BreakdownItem[];
  queryRefs: BreakdownItem[];
  categories: BreakdownItem[];
  subLinks: SubLinkBreakdownItem[];
  recentEvents: RecentClickEventDTO[];
  topLinks?: TopLinkItem[];
}

function rangeToDays(range: AnalyticsRange): number {
  switch (range) {
    case "7d":
      return 7;
    case "90d":
      return 90;
    case "30d":
    default:
      return 30;
  }
}

function toUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

function mapBreakdownRows(
  rows: Array<{ key: string | null; count: number }>,
  total: number,
  fallbackKey: string,
): BreakdownItem[] {
  if (total === 0) return [];
  return rows.map((row) => {
    const count = Number(row.count ?? 0);
    return {
      key: row.key && row.key.length > 0 ? row.key : fallbackKey,
      count,
      percentage: roundOneDecimal((count / total) * 100),
    };
  });
}

function parseHubLinkLabels(
  hubLinksJson: string | null,
  target: Map<string, string>,
): void {
  if (!hubLinksJson) return;
  try {
    const parsed = JSON.parse(hubLinksJson) as unknown;
    if (!Array.isArray(parsed)) return;
    for (const item of parsed) {
      if (
        typeof item === "object" &&
        item !== null &&
        "id" in item &&
        "label" in item &&
        typeof item.id === "string" &&
        typeof item.label === "string" &&
        item.id.length > 0
      ) {
        target.set(item.id, item.label);
      }
    }
  } catch {
    // Ignore malformed hubLinksJson and fall back to subLinkId
  }
}

export function createAnalyticsService(db: AppDatabase) {
  function breakdownQuery(
    col: AnySQLiteColumn,
    conditions: SQL[],
    limit: number,
  ) {
    const countExpr = sql<number>`COUNT(*)`;
    return db
      .select({
        key: sql<string | null>`${col}`,
        count: countExpr,
      })
      .from(clickEvents)
      .where(and(...conditions))
      .groupBy(col)
      .orderBy(desc(countExpr), asc(col))
      .limit(limit);
  }

  async function getAnalyticsSummary(input: {
    linkId: string | "overview";
    range?: AnalyticsRange;
    now?: Date;
  }): Promise<AnalyticsSummaryDTO | null> {
    const range: AnalyticsRange = input.range ?? "30d";
    const days = rangeToDays(range);
    const now = input.now ?? new Date();
    const isOverview = input.linkId === "overview";

    // Start of UTC day (days - 1) days ago, end of current UTC day, and preceding N-day window
    const startUtc = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() - (days - 1),
        0,
        0,
        0,
        0,
      ),
    );
    const endUtc = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + 1,
        0,
        0,
        0,
        0,
      ),
    );
    const prevStartUtc = new Date(
      Date.UTC(
        startUtc.getUTCFullYear(),
        startUtc.getUTCMonth(),
        startUtc.getUTCDate() - days,
        0,
        0,
        0,
        0,
      ),
    );
    const HEATMAP_DAYS = 90;
    const heatmapStartUtc = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() - (HEATMAP_DAYS - 1),
        0,
        0,
        0,
        0,
      ),
    );

    const linkFilter: SQL[] = isOverview
      ? []
      : [eq(clickEvents.linkId, input.linkId)];

    const primaryEventFilters: SQL[] = [
      ...linkFilter,
      isNull(clickEvents.subLinkId),
      gte(clickEvents.clickedAt, startUtc),
      lt(clickEvents.clickedAt, endUtc),
    ];

    const prevEventFilters: SQL[] = [
      ...linkFilter,
      isNull(clickEvents.subLinkId),
      gte(clickEvents.clickedAt, prevStartUtc),
      lt(clickEvents.clickedAt, startUtc),
    ];

    const hubEventFilters: SQL[] = [
      ...linkFilter,
      isNotNull(clickEvents.subLinkId),
      gte(clickEvents.clickedAt, startUtc),
      lt(clickEvents.clickedAt, endUtc),
    ];

    const heatmapEventFilters: SQL[] = [
      ...linkFilter,
      isNull(clickEvents.subLinkId),
      gte(clickEvents.clickedAt, heatmapStartUtc),
      lt(clickEvents.clickedAt, endUtc),
    ];

    const dayExpr = sql<string>`strftime('%Y-%m-%d', ${clickEvents.clickedAt} / 1000, 'unixepoch')`;
    const hourExpr = sql<number>`CAST(strftime('%H', ${clickEvents.clickedAt} / 1000, 'unixepoch') AS INTEGER)`;
    const cityLabelExpr = sql<string>`CASE WHEN ${clickEvents.country} != 'XX' THEN ${clickEvents.city} || ' (' || ${clickEvents.country} || ')' ELSE ${clickEvents.city} END`;
    const cityCountExpr = sql<number>`COUNT(*)`;
    const subLinkCountExpr = sql<number>`COUNT(*)`;
    const topLinkClicksExpr = sql<number>`COUNT(${clickEvents.id})`;

    const linkMetaQuery = isOverview
      ? db
          .select({
            id: links.id,
            clicksCount: sql<number>`COALESCE(SUM(${links.clicksCount}), 0)`,
            hubLinksJson: sql<string | null>`NULL`,
          })
          .from(links)
      : db
          .select({
            id: links.id,
            clicksCount: links.clicksCount,
            hubLinksJson: links.hubLinksJson,
          })
          .from(links)
          .where(eq(links.id, input.linkId))
          .limit(1);

    const prevCountQuery = db
      .select({ count: sql<number>`COUNT(*)` })
      .from(clickEvents)
      .where(and(...prevEventFilters));

    const hubTotalQuery = db
      .select({ count: sql<number>`COUNT(*)` })
      .from(clickEvents)
      .where(and(...hubEventFilters));

    const dailySeriesQuery = db
      .select({
        date: dayExpr,
        count: sql<number>`COUNT(*)`,
      })
      .from(clickEvents)
      .where(and(...primaryEventFilters))
      .groupBy(dayExpr)
      .orderBy(asc(dayExpr));

    const heatmap90dQuery = db
      .select({
        date: dayExpr,
        count: sql<number>`COUNT(*)`,
      })
      .from(clickEvents)
      .where(and(...heatmapEventFilters))
      .groupBy(dayExpr)
      .orderBy(asc(dayExpr));

    const hourlyQuery = db
      .select({
        hour: hourExpr,
        count: sql<number>`COUNT(*)`,
      })
      .from(clickEvents)
      .where(and(...primaryEventFilters))
      .groupBy(hourExpr)
      .orderBy(asc(hourExpr));

    const countriesQuery = breakdownQuery(
      clickEvents.country,
      primaryEventFilters,
      10,
    );
    const citiesQuery = db
      .select({
        key: cityLabelExpr,
        count: cityCountExpr,
      })
      .from(clickEvents)
      .where(
        and(
          ...primaryEventFilters,
          isNotNull(clickEvents.city),
          ne(clickEvents.city, ""),
        ),
      )
      .groupBy(cityLabelExpr)
      .orderBy(desc(cityCountExpr), asc(cityLabelExpr))
      .limit(10);
    const devicesQuery = breakdownQuery(
      clickEvents.device,
      primaryEventFilters,
      5,
    );
    const osQuery = breakdownQuery(clickEvents.os, primaryEventFilters, 6);
    const browsersQuery = breakdownQuery(
      clickEvents.browser,
      primaryEventFilters,
      6,
    );
    const referrersQuery = breakdownQuery(
      clickEvents.referrer,
      primaryEventFilters,
      10,
    );
    const queryRefsQuery = breakdownQuery(
      clickEvents.queryParamRef,
      [
        ...primaryEventFilters,
        isNotNull(clickEvents.queryParamRef),
        ne(clickEvents.queryParamRef, ""),
      ],
      10,
    );

    const categoryCountExpr = sql<number>`COUNT(*)`;
    const categoriesQuery = db
      .select({
        key: sql<string | null>`${links.category}`,
        count: categoryCountExpr,
      })
      .from(clickEvents)
      .innerJoin(links, eq(clickEvents.linkId, links.id))
      .where(and(...primaryEventFilters))
      .groupBy(links.category)
      .orderBy(desc(categoryCountExpr), asc(links.category))
      .limit(12);

    const subLinksQuery = db
      .select({
        linkId: clickEvents.linkId,
        linkTitle: links.title,
        subLinkId: sql<string>`${clickEvents.subLinkId}`,
        count: subLinkCountExpr,
      })
      .from(clickEvents)
      .innerJoin(links, eq(clickEvents.linkId, links.id))
      .where(and(...hubEventFilters))
      .groupBy(clickEvents.linkId, links.title, clickEvents.subLinkId)
      .orderBy(
        desc(subLinkCountExpr),
        asc(links.title),
        asc(clickEvents.subLinkId),
      );

    const hubConfigsQuery = isOverview
      ? db
          .select({ id: links.id, hubLinksJson: links.hubLinksJson })
          .from(links)
          .where(isNotNull(links.hubLinksJson))
      : db
          .select({ id: links.id, hubLinksJson: links.hubLinksJson })
          .from(links)
          .where(and(eq(links.id, input.linkId), isNotNull(links.hubLinksJson)))
          .limit(1);

    const topLinksQuery = db
      .select({
        id: links.id,
        slug: links.slug,
        title: links.title,
        clicksInRange: topLinkClicksExpr,
        allTimeClicks: links.clicksCount,
      })
      .from(links)
      .leftJoin(
        clickEvents,
        and(
          eq(clickEvents.linkId, links.id),
          isNull(clickEvents.subLinkId),
          gte(clickEvents.clickedAt, startUtc),
          lt(clickEvents.clickedAt, endUtc),
        ),
      )
      .groupBy(links.id)
      .orderBy(
        desc(topLinkClicksExpr),
        desc(links.clicksCount),
        asc(links.slug),
      )
      .limit(8);

    const recentEventsQuery = db
      .select({
        id: clickEvents.id,
        linkId: clickEvents.linkId,
        slug: links.slug,
        linkTitle: links.title,
        subLinkId: clickEvents.subLinkId,
        country: clickEvents.country,
        city: clickEvents.city,
        device: clickEvents.device,
        os: clickEvents.os,
        browser: clickEvents.browser,
        referrer: clickEvents.referrer,
        queryParamRef: clickEvents.queryParamRef,
        clickedAt: clickEvents.clickedAt,
      })
      .from(clickEvents)
      .innerJoin(links, eq(clickEvents.linkId, links.id))
      .where(and(...linkFilter))
      .orderBy(desc(clickEvents.clickedAt), desc(clickEvents.id))
      .limit(25);

    const commonBatch = [
      linkMetaQuery,
      prevCountQuery,
      hubTotalQuery,
      dailySeriesQuery,
      heatmap90dQuery,
      hourlyQuery,
      countriesQuery,
      citiesQuery,
      devicesQuery,
      osQuery,
      browsersQuery,
      referrersQuery,
      queryRefsQuery,
      categoriesQuery,
      subLinksQuery,
      hubConfigsQuery,
      recentEventsQuery,
    ] as const;

    let linkMetaRows;
    let prevCountRows;
    let hubTotalRows;
    let dailyRows;
    let heatmapRows;
    let hourlyRows;
    let countryRows;
    let cityRows;
    let deviceRows;
    let osRows;
    let browserRows;
    let referrerRows;
    let queryRefRows;
    let categoryRows;
    let subLinkRows;
    let hubConfigRows;
    let recentEventRows;
    let topLinkRows: Array<{
      id: string;
      slug: string;
      title: string;
      clicksInRange: number;
      allTimeClicks: number;
    }> = [];

    if (isOverview) {
      [
        linkMetaRows,
        prevCountRows,
        hubTotalRows,
        dailyRows,
        heatmapRows,
        hourlyRows,
        countryRows,
        cityRows,
        deviceRows,
        osRows,
        browserRows,
        referrerRows,
        queryRefRows,
        categoryRows,
        subLinkRows,
        hubConfigRows,
        recentEventRows,
        topLinkRows,
      ] = await db.batch([...commonBatch, topLinksQuery]);
    } else {
      [
        linkMetaRows,
        prevCountRows,
        hubTotalRows,
        dailyRows,
        heatmapRows,
        hourlyRows,
        countryRows,
        cityRows,
        deviceRows,
        osRows,
        browserRows,
        referrerRows,
        queryRefRows,
        categoryRows,
        subLinkRows,
        hubConfigRows,
        recentEventRows,
      ] = await db.batch([...commonBatch]);
    }

    if (!isOverview && !linkMetaRows[0]) {
      return null;
    }

    const allTimeClicks = Number(linkMetaRows[0]?.clicksCount ?? 0);
    const previousPeriodClicks = Number(prevCountRows[0]?.count ?? 0);
    const hubSubLinkClicks = Number(hubTotalRows[0]?.count ?? 0);

    // Pre-fill all UTC days in the window with 0 so charts have no gaps
    const dailyMap = new Map<string, number>();
    for (let i = 0; i < days; i++) {
      const d = new Date(
        Date.UTC(
          startUtc.getUTCFullYear(),
          startUtc.getUTCMonth(),
          startUtc.getUTCDate() + i,
          0,
          0,
          0,
        ),
      );
      dailyMap.set(toUtcDateKey(d), 0);
    }

    let totalClicksInRange = 0;
    for (const row of dailyRows) {
      const count = Number(row.count ?? 0);
      totalClicksInRange += count;
      if (row.date && dailyMap.has(row.date)) {
        dailyMap.set(row.date, count);
      }
    }

    const dailySeries: DailySeriesPoint[] = Array.from(dailyMap.entries()).map(
      ([date, clicks]) => ({
        date,
        clicks,
      }),
    );

    // Pre-fill all 90 UTC days ending today with 0 regardless of active KPI range
    const heatmapMap = new Map<string, number>();
    for (let i = 0; i < HEATMAP_DAYS; i++) {
      const d = new Date(
        Date.UTC(
          heatmapStartUtc.getUTCFullYear(),
          heatmapStartUtc.getUTCMonth(),
          heatmapStartUtc.getUTCDate() + i,
          0,
          0,
          0,
        ),
      );
      heatmapMap.set(toUtcDateKey(d), 0);
    }
    for (const row of heatmapRows) {
      const count = Number(row.count ?? 0);
      if (row.date && heatmapMap.has(row.date)) {
        heatmapMap.set(row.date, count);
      }
    }
    const heatmap90d: DailySeriesPoint[] = Array.from(heatmapMap.entries()).map(
      ([date, clicks]) => ({
        date,
        clicks,
      }),
    );

    // Pre-fill all 24 UTC hours (0..23) with 0
    const hourlyMap = new Map<number, number>();
    for (let h = 0; h < 24; h++) {
      hourlyMap.set(h, 0);
    }
    for (const row of hourlyRows) {
      const hour = Number(row.hour);
      const count = Number(row.count ?? 0);
      if (Number.isInteger(hour) && hour >= 0 && hour <= 23) {
        hourlyMap.set(hour, count);
      }
    }
    const hourlyDistribution: HourlyPoint[] = Array.from(
      hourlyMap.entries(),
    ).map(([hour, clicks]) => ({
      hour,
      clicks,
    }));

    const deltaPercentage =
      previousPeriodClicks === 0
        ? null
        : roundOneDecimal(
            ((totalClicksInRange - previousPeriodClicks) /
              previousPeriodClicks) *
              100,
          );

    const perLinkLabelMap = new Map<string, Map<string, string>>();
    for (const cfg of hubConfigRows) {
      let map = perLinkLabelMap.get(cfg.id);
      if (!map) {
        map = new Map<string, string>([
          [HUB_COVER_SUB_LINK_ID, "Project Cover"],
        ]);
        perLinkLabelMap.set(cfg.id, map);
      }
      parseHubLinkLabels(cfg.hubLinksJson, map);
    }

    const subLinks: SubLinkBreakdownItem[] = subLinkRows.map((row) => {
      const count = Number(row.count ?? 0);
      const linkMap = perLinkLabelMap.get(row.linkId);
      const resolvedLabel =
        linkMap?.get(row.subLinkId) ??
        (row.subLinkId === HUB_COVER_SUB_LINK_ID
          ? "Project Cover"
          : row.subLinkId);
      const percentage =
        hubSubLinkClicks > 0
          ? roundOneDecimal((count / hubSubLinkClicks) * 100)
          : 0;
      if (isOverview) {
        return {
          subLinkId: row.subLinkId,
          label: row.linkTitle
            ? `${row.linkTitle} · ${resolvedLabel}`
            : resolvedLabel,
          linkId: row.linkId,
          linkTitle: row.linkTitle,
          count,
          percentage,
        };
      }
      return {
        subLinkId: row.subLinkId,
        label: resolvedLabel,
        count,
        percentage,
      };
    });

    const recentEvents: RecentClickEventDTO[] = recentEventRows.map((row) => ({
      id: row.id,
      linkId: row.linkId,
      slug: row.slug,
      linkTitle: row.linkTitle,
      subLinkId: row.subLinkId ?? null,
      country: row.country || "XX",
      city: row.city ?? null,
      device: row.device || "desktop",
      os: row.os || "Other",
      browser: row.browser || "Other",
      referrer: row.referrer || "Direct",
      queryParamRef: row.queryParamRef ?? null,
      clickedAt:
        row.clickedAt instanceof Date
          ? row.clickedAt.toISOString()
          : new Date(Number(row.clickedAt)).toISOString(),
    }));

    const summary: AnalyticsSummaryDTO = {
      scope: isOverview ? "overview" : "link",
      linkId: input.linkId,
      range,
      totalClicksInRange,
      previousPeriodClicks,
      deltaPercentage,
      hubSubLinkClicks,
      allTimeClicks,
      dailySeries,
      heatmap90d,
      hourlyDistribution,
      countries: mapBreakdownRows(countryRows, totalClicksInRange, "XX"),
      cities: mapBreakdownRows(cityRows, totalClicksInRange, "Unknown"),
      devices: mapBreakdownRows(deviceRows, totalClicksInRange, "desktop"),
      os: mapBreakdownRows(osRows, totalClicksInRange, "Other"),
      browsers: mapBreakdownRows(browserRows, totalClicksInRange, "Other"),
      referrers: mapBreakdownRows(referrerRows, totalClicksInRange, "Direct"),
      queryRefs: mapBreakdownRows(queryRefRows, totalClicksInRange, ""),
      categories: mapBreakdownRows(categoryRows, totalClicksInRange, "project"),
      subLinks,
      recentEvents,
    };

    if (isOverview) {
      summary.topLinks = topLinkRows.map((row) => ({
        id: row.id,
        slug: row.slug,
        title: row.title,
        clicksInRange: Number(row.clicksInRange ?? 0),
        allTimeClicks: Number(row.allTimeClicks ?? 0),
      }));
    }

    return summary;
  }

  return {
    getAnalyticsSummary,
  };
}

export type AnalyticsService = ReturnType<typeof createAnalyticsService>;
