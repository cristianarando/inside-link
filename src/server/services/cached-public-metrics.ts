import { unstable_cache } from "next/cache";
import { cache } from "react";
import type { PublicSiteMetrics } from "@/lib/pro-widgets";
import { analyticsService } from "./index";
import {
  PUBLIC_METRICS_CACHE_TAG,
  PUBLIC_METRICS_CACHE_TTL_MS,
} from "./public-visibility";

const getSharedPublicSiteMetricsSnapshot = unstable_cache(
  async () => analyticsService.getPublicSiteMetricsSnapshot(),
  [PUBLIC_METRICS_CACHE_TAG],
  {
    tags: [PUBLIC_METRICS_CACHE_TAG],
    revalidate: Math.max(1, Math.floor(PUBLIC_METRICS_CACHE_TTL_MS / 1000)),
  },
);

export const getCachedPublicSiteMetricsForPage = cache(
  async (): Promise<PublicSiteMetrics | undefined> => {
    const now = new Date();
    const nowMs = now.getTime();
    try {
      const snapshot = await getSharedPublicSiteMetricsSnapshot();
      if (nowMs >= snapshot.cachedAtMs && nowMs < snapshot.validUntilMs) {
        return {
          publicLinksCount: snapshot.metrics.publicLinksCount,
          hubCount: snapshot.metrics.hubCount,
          clicks7d: snapshot.metrics.clicks7d,
          dailySeries7d: [...snapshot.metrics.dailySeries7d],
        };
      }
      return await analyticsService.getPublicSiteMetrics({
        now,
        bypassCache: true,
      });
    } catch {
      try {
        return await analyticsService.getPublicSiteMetrics({ now });
      } catch {
        return undefined;
      }
    }
  },
);
