import { createClient } from "@libsql/client";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import path from "node:path";
import { monotonicFactory } from "ulidx";
import { describe, expect, it, vi } from "vitest";

import { handleSlugGet } from "@/app/(public)/[slug]/route";
import {
  GET as getLinkAnalyticsRoute,
  handleGetLinkAnalytics,
} from "@/app/api/v1/links/[id]/analytics/route";
import { handleBulkActionLinksPost } from "@/app/api/v1/links/bulk/route";
import { handleListPublicLinksGet } from "@/app/api/v1/links/public/route";
import { handleListLinksGet } from "@/app/api/v1/links/route";
import { handleAgeConfirmPost } from "@/app/api/v1/slug/[slug]/age-confirm/route";
import { handleHubSubLinkClickPost } from "@/app/api/v1/slug/[slug]/hub-click/route";
import { handlePinUnlockPost } from "@/app/api/v1/slug/[slug]/unlock/route";
import type { PaginatedResult, PublicLinkDTO } from "@/lib/types/link-dto";
import { createAgeGateCookieHeader } from "@/server/crypto/pin-token";
import * as schema from "@/server/db/schema";
import { createAnalyticsService } from "@/server/services/analytics.service";
import { createCategoryService } from "@/server/services/category.service";
import {
  createLinkService,
  MAX_PAGE_SIZE,
} from "@/server/services/link.service";
import { createResolutionService } from "@/server/services/resolution.service";
import { createSettingsService } from "@/server/services/settings.service";

const makeUlid = monotonicFactory();

const HUMAN_HEADERS = {
  "user-agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_4) AppleWebKit/537.36 Chrome/135.0.0.0 Safari/537.36",
  "x-vercel-ip-country": "BO",
};

async function setupTestEnv() {
  const client = createClient({ url: ":memory:" });
  await client.execute("PRAGMA foreign_keys = ON;");
  const db = drizzle(client, { schema });
  await migrate(db, {
    migrationsFolder: path.resolve(process.cwd(), "src/server/db/migrations"),
  });
  return {
    client,
    db,
    linkService: createLinkService(db),
    categoryService: createCategoryService(db),
    resolutionService: createResolutionService(db),
    analyticsService: createAnalyticsService(db),
    settingsService: createSettingsService(db),
  };
}

function buildBulkPublicLinkRow(index: number, now: Date): schema.NewLink {
  const isHub = index % 4 === 0; // 25% HUBs distributed across all positions (including >50 and >200)
  const padded = String(index).padStart(4, "0");
  return {
    id: makeUlid(now.getTime() + index),
    slug: `scale-link-${padded}`,
    type: isHub ? "HUB" : "DIRECT",
    destinationUrl: isHub ? null : `https://example.com/item/${padded}`,
    redirectStatus: 307,
    forwardQueryParams: false,
    hubLinksJson: isHub
      ? JSON.stringify([
          {
            id: "primary",
            label: "Open Project",
            url: `https://example.com/hub/${padded}`,
            icon: "globe",
            variant: "primary",
          },
        ])
      : null,
    title: `Scale Link ${padded}`,
    description: null,
    ogImageUrl: null,
    ogMode: "auto",
    category: "project",
    tagsJson: "[]",
    icon: "link",
    isActive: true,
    isPublic: true,
    isPinned: false,
    sortOrder: (index + 1) * 10,
    isNoindex: false,
    passwordHash: null,
    isAgeRestricted: false,
    expiresAt: null,
    maxClicks: null,
    clicksCount: 0,
    themeJson: null,
    hubAppearanceJson: null,
    startsAt: null,
    expiredRedirectUrl: null,
    isCloaked: false,
    routingRulesJson: null,
    createdAt: now,
    updatedAt: now,
  };
}

describe("InsideLink — Metrics Scalability, Visibility Isolation & Cache Invalidation", () => {
  it("computes exact publicLinksCount and hubCount across 0, 1, 49, 50, 51, 200, 201, and 1,000 links independently of 50-item pagination", async () => {
    const { client, db, linkService, analyticsService } = await setupTestEnv();
    try {
      const now = new Date("2026-11-15T12:00:00.000Z");
      const checkpoints = [0, 1, 49, 50, 51, 200, 201, 1000] as const;

      let insertedCount = 0;
      let expectedHubs = 0;

      for (const target of checkpoints) {
        const toInsert: schema.NewLink[] = [];
        while (insertedCount < target) {
          const row = buildBulkPublicLinkRow(insertedCount, now);
          if (row.type === "HUB") expectedHubs++;
          toInsert.push(row);
          insertedCount++;
        }

        // Batch-insert in chunks of 100 to stay well under SQLite variable limits
        for (let offset = 0; offset < toInsert.length; offset += 100) {
          await db
            .insert(schema.links)
            .values(toInsert.slice(offset, offset + 100));
        }

        const metrics = await analyticsService.getPublicSiteMetrics({
          now,
          bypassCache: true,
        });

        expect(metrics.publicLinksCount).toBe(target);
        expect(metrics.hubCount).toBe(expectedHubs);

        // Verify paginated public endpoint contract remains capped at MAX_PAGE_SIZE = 50
        const page = await linkService.listPublicLinks({
          limit: 200,
          now,
        });
        expect(page.items.length).toBe(Math.min(target, MAX_PAGE_SIZE));
        expect(page.hasNextPage).toBe(target > MAX_PAGE_SIZE);
      }

      // Traverse full keyset cursor chain over all 1,000 links without duplicates or loss
      const visitedSlugs: string[] = [];
      let cursor: string | null = null;
      let pagesFetched = 0;
      do {
        const res = await handleListPublicLinksGet(
          new Request(
            `https://links.cristianarando.dev/api/v1/links/public?limit=50${
              cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""
            }`,
          ),
          linkService,
        );
        expect(res.status).toBe(200);
        if (pagesFetched === 0) {
          expect(res.headers.get("cache-control")).toBe(
            "public, max-age=10, s-maxage=15, stale-while-revalidate=30",
          );
        }
        const page = (await res.json()) as PaginatedResult<PublicLinkDTO>;
        visitedSlugs.push(...page.items.map((i) => i.slug));
        cursor = page.nextCursor;
        pagesFetched++;
      } while (cursor !== null);

      expect(pagesFetched).toBe(20); // 1,000 / 50 = 20 exact pages
      expect(visitedSlugs).toHaveLength(1000);
      expect(new Set(visitedSlugs).size).toBe(1000);

      // Verify covering index idx_click_events_primary_window is registered and chosen by SQLite planner
      const plan = await client.execute(
        `EXPLAIN QUERY PLAN
         SELECT strftime('%Y-%m-%d', ce.clicked_at / 1000, 'unixepoch') AS d, COUNT(*)
         FROM click_events ce
         INNER JOIN links l ON ce.link_id = l.id
         WHERE ce.sub_link_id IS NULL
           AND ce.clicked_at >= 1700000000000
           AND ce.clicked_at < 1700604800000
           AND l.is_public = 1
           AND l.is_active = 1
         GROUP BY d`,
      );
      const planDetails = plan.rows.map((r) => String(r.detail)).join(" | ");
      expect(planDetails).toContain(
        "COVERING INDEX idx_click_events_primary_window",
      );
    } finally {
      client.close();
    }
  });

  it("isolates public metrics from private, hidden, PIN, 18+, scheduled, expired, paused, and non-public HUB telemetry while preserving full admin analytics", async () => {
    const {
      client,
      db,
      linkService,
      categoryService,
      resolutionService,
      analyticsService,
    } = await setupTestEnv();

    try {
      const now = new Date("2026-11-10T16:00:00.000Z");
      const twoDaysAgo = new Date("2026-11-08T10:00:00.000Z");
      const yesterday = new Date("2026-11-09T14:00:00.000Z");
      const tomorrow = new Date("2026-11-11T16:00:00.000Z");

      // Create a hidden category
      await categoryService.createCategory({
        slug: "stealth-ops",
        label: "Stealth Ops",
        isVisible: false,
      });

      // 1. Strictly public discoverable DIRECT link (3 clicks: 1 twoDaysAgo, 2 today)
      const pubDirect = await linkService.createLink({
        slug: "pub-direct",
        type: "DIRECT",
        destinationUrl: "https://cristianarando.dev/projects",
        title: "Public Direct",
        category: "project",
        isPublic: true,
        isActive: true,
      });

      // 2. Strictly public discoverable HUB (2 primary visits yesterday + 4 sub-link taps today)
      const pubHub = await linkService.createLink({
        slug: "pub-hub",
        type: "HUB",
        title: "Public Hub",
        category: "project",
        isPublic: true,
        isActive: true,
        hubLinks: [
          {
            id: "repo",
            label: "Repository",
            url: "https://github.com/cristianarando/inside-link",
            icon: "github",
            variant: "primary",
          },
        ],
      });

      // 3. Private / unlisted DIRECT link (5 clicks)
      const privDirect = await linkService.createLink({
        slug: "priv-direct",
        type: "DIRECT",
        destinationUrl: "https://internal.example.com/private-doc",
        title: "Private Direct",
        category: "project",
        isPublic: false,
        isActive: true,
      });

      // 4. Non-public HUB (isPublic=false) (4 primary visits + 3 sub-link clicks)
      const privHub = await linkService.createLink({
        slug: "priv-hub",
        type: "HUB",
        title: "Private Hub",
        category: "project",
        isPublic: false,
        isActive: true,
        hubLinks: [
          {
            id: "repo",
            label: "Private Repo",
            url: "https://github.com/example/private",
            icon: "lock",
            variant: "primary",
          },
        ],
      });

      // 5. Public-flagged link & HUB inside a HIDDEN category (6 clicks)
      const hiddenCatHub = await linkService.createLink({
        slug: "hidden-cat-hub",
        type: "HUB",
        title: "Hidden Category Hub",
        category: "stealth-ops",
        isPublic: true,
        isActive: true,
        hubLinks: [
          {
            id: "doc",
            label: "Doc",
            url: "https://example.com/stealth",
            icon: "file-text",
            variant: "primary",
          },
        ],
      });

      // 6. Public-flagged Noindex & Cloaked links (4 clicks total)
      const noindexLink = await linkService.createLink({
        slug: "noindex-pub",
        type: "DIRECT",
        destinationUrl: "https://example.com/noindex-target",
        title: "Noindex Public",
        isPublic: true,
        isNoindex: true,
      });
      const cloakedLink = await linkService.createLink({
        slug: "cloaked-pub",
        type: "DIRECT",
        destinationUrl: "https://example.com/cloaked-target",
        title: "Cloaked Public",
        isPublic: true,
        isCloaked: true,
      });

      // 7. PIN-protected public DIRECT & HUB unlocked via real PIN endpoint (3 clicks)
      await linkService.createLink({
        slug: "pin-pub-direct",
        type: "DIRECT",
        destinationUrl: "https://secret-client.example.com/contract-9912",
        title: "PIN Protected Direct",
        isPublic: true,
        pin: "4829",
      });
      await linkService.createLink({
        slug: "pin-pub-hub",
        type: "HUB",
        title: "PIN Protected Hub",
        isPublic: true,
        pin: "4829",
        hubLinks: [
          {
            id: "vault",
            label: "Vault",
            url: "https://secret-client.example.com/vault",
            icon: "lock",
            variant: "primary",
          },
        ],
      });

      // 8. 18+ Age-restricted public DIRECT & HUB (2 clicks)
      const ageDirect = await linkService.createLink({
        slug: "age-pub-direct",
        type: "DIRECT",
        destinationUrl: "https://mature.example.com/archive-token",
        title: "18+ Public Direct",
        isPublic: true,
        isAgeRestricted: true,
      });
      await linkService.createLink({
        slug: "age-pub-hub",
        type: "HUB",
        title: "18+ Public Hub",
        isPublic: true,
        isAgeRestricted: true,
        hubLinks: [
          {
            id: "enter",
            label: "Enter",
            url: "https://mature.example.com/hub",
            icon: "globe",
            variant: "primary",
          },
        ],
      });

      // 9. Scheduled future link (including one that got 2 clicks yesterday before being rescheduled!)
      const rescheduledLink = await linkService.createLink({
        slug: "rescheduled-drop",
        type: "DIRECT",
        destinationUrl: "https://launch.example.com/unreleased-v4",
        title: "Scheduled Drop",
        isPublic: true,
      });

      // 10. Expired links: time-expired (3 clicks before expiring) + maxClicks-expired (2 clicks exhausting cap)
      const expiringByTime = await linkService.createLink({
        slug: "time-expiring",
        type: "DIRECT",
        destinationUrl: "https://example.com/flash-sale",
        title: "Flash Sale",
        isPublic: true,
        expiresAt: new Date("2026-11-09T23:00:00.000Z"),
      });
      const expiringByCap = await linkService.createLink({
        slug: "cap-expiring",
        type: "DIRECT",
        destinationUrl: "https://example.com/burn-after-2",
        title: "Two Click Voucher",
        isPublic: true,
        maxClicks: 2,
      });

      // 11. Deactivated / Paused link (received 3 clicks yesterday, then paused)
      const pausedAfterClicks = await linkService.createLink({
        slug: "paused-after-traffic",
        type: "DIRECT",
        destinationUrl: "https://example.com/paused",
        title: "Paused Campaign",
        isPublic: true,
      });

      const recordMany = async (
        linkId: string,
        count: number,
        at: Date,
        subLinkId?: string,
      ) => {
        for (let i = 0; i < count; i++) {
          const ok = await resolutionService.recordClickEvent({
            linkId,
            subLinkId,
            headers: HUMAN_HEADERS,
            now: at,
          });
          expect(ok).toBe(true);
        }
      };

      // Record public discoverable clicks: 1 on Nov 8 + 2 on Nov 9 + 2 on Nov 10 = 5 primary clicks
      await recordMany(pubDirect.id, 1, twoDaysAgo);
      await recordMany(pubDirect.id, 2, now);
      await recordMany(pubHub.id, 2, yesterday);
      // Outbound sub-link clicks on public HUB must NOT inflate clicks7d
      await recordMany(pubHub.id, 4, now, "repo");

      // Record restricted/private clicks across all non-discoverable categories (30 primary clicks + 3 private HUB sub-clicks)
      await recordMany(privDirect.id, 5, now);
      await recordMany(privHub.id, 4, now);
      await recordMany(privHub.id, 3, now, "repo");
      await recordMany(hiddenCatHub.id, 6, now);
      await recordMany(noindexLink.id, 2, now);
      await recordMany(cloakedLink.id, 2, now);
      await recordMany(ageDirect.id, 2, now);
      await recordMany(rescheduledLink.id, 2, yesterday);
      await recordMany(expiringByTime.id, 3, twoDaysAgo); // valid on Nov 8 before Nov 9 expiry!
      await recordMany(expiringByCap.id, 2, now); // reaches maxClicks = 2 -> now expired!
      await recordMany(pausedAfterClicks.id, 3, yesterday);

      // Unlock PIN links via real HTTP unlock route (records 2 + 1 = 3 primary clicks)
      for (const slug of ["pin-pub-direct", "pin-pub-direct", "pin-pub-hub"]) {
        const unlockRes = await handlePinUnlockPost(
          new Request(
            `https://links.cristianarando.dev/api/v1/slug/${slug}/unlock`,
            {
              method: "POST",
              headers: {
                ...HUMAN_HEADERS,
                "content-type": "application/json",
                "x-forwarded-for": "198.51.100.42",
              },
              body: JSON.stringify({ pin: "4829" }),
            },
          ),
          slug,
          { db, resolution: resolutionService, now },
        );
        expect(unlockRes.status).toBe(200);
      }

      // Transition rescheduledLink -> future startsAt, and pausedAfterClicks -> isActive: false
      await linkService.updateLink(rescheduledLink.id, { startsAt: tomorrow });
      await linkService.toggleLinkFlags(pausedAfterClicks.id, {
        isActive: false,
      });

      // Verify PUBLIC metrics strictly expose ONLY pubDirect + pubHub
      const publicMetrics = await analyticsService.getPublicSiteMetrics({
        now,
      });
      expect(publicMetrics.publicLinksCount).toBe(2);
      expect(publicMetrics.hubCount).toBe(1);
      expect(publicMetrics.clicks7d).toBe(5);
      // 7-day UTC window for Nov 10: [Nov 4, Nov 5, Nov 6, Nov 7, Nov 8, Nov 9, Nov 10]
      expect(publicMetrics.dailySeries7d).toEqual([0, 0, 0, 0, 1, 2, 2]);
      expect(publicMetrics.dailySeries7d.reduce((sum, n) => sum + n, 0)).toBe(
        publicMetrics.clicks7d,
      );

      // Verify ADMINISTRATIVE overview analytics preserves 100% of primary & sub-link clicks
      // Total primary clicks = 5 (public) + 5 (privDirect) + 4 (privHub) + 6 (hiddenCat) + 2 (noindex)
      //   + 2 (cloaked) + 2 (ageDirect) + 2 (rescheduled) + 3 (timeExpired) + 2 (capExpired)
      //   + 3 (paused) + 3 (PIN unlocks) = 39
      const adminOverview = await analyticsService.getAnalyticsSummary({
        linkId: "overview",
        range: "7d",
        now,
      });
      expect(adminOverview?.totalClicksInRange).toBe(39);
      expect(adminOverview?.allTimeClicks).toBe(39);
      expect(adminOverview?.hubSubLinkClicks).toBe(7); // 4 on pubHub + 3 on privHub

      // Zero-public-links inference test: make pubDirect & pubHub private -> public metrics drop to 0 despite 39 DB clicks
      await linkService.toggleLinkFlags(pubDirect.id, { isPublic: false });
      await linkService.toggleLinkFlags(pubHub.id, { isPublic: false });

      const zeroPublicMetrics = await analyticsService.getPublicSiteMetrics({
        now,
      });
      expect(zeroPublicMetrics).toEqual({
        publicLinksCount: 0,
        hubCount: 0,
        clicks7d: 0,
        dailySeries7d: [0, 0, 0, 0, 0, 0, 0],
      });
    } finally {
      client.close();
    }
  });

  it("serves cached public metrics within TTL and invalidates immediately across all visibility mutations and time boundaries", async () => {
    const {
      client,
      db,
      linkService,
      categoryService,
      resolutionService,
      analyticsService,
    } = await setupTestEnv();

    try {
      const t0 = new Date("2026-11-12T10:00:00.000Z");
      const batchSpy = vi.spyOn(db, "batch");

      const linkA = await linkService.createLink({
        slug: "cache-link-a",
        type: "HUB",
        title: "Cache Link A",
        category: "project",
        isPublic: true,
        isActive: true,
        hubLinks: [
          {
            id: "open",
            label: "Open",
            url: "https://example.com/a",
            icon: "globe",
            variant: "primary",
          },
        ],
      });

      batchSpy.mockClear();

      // First call populates cache (1 db.batch call)
      const m1 = await analyticsService.getPublicSiteMetrics({ now: t0 });
      expect(m1).toMatchObject({
        publicLinksCount: 1,
        hubCount: 1,
        clicks7d: 0,
      });
      expect(batchSpy).toHaveBeenCalledTimes(1);

      // Second call 5 seconds later hits cache with 0 DB batch calls
      const m2 = await analyticsService.getPublicSiteMetrics({
        now: new Date(t0.getTime() + 5_000),
      });
      expect(m2).toEqual(m1);
      expect(batchSpy).toHaveBeenCalledTimes(1);

      // 1. Primary click recording invalidates cache
      await resolutionService.recordClickEvent({
        linkId: linkA.id,
        headers: HUMAN_HEADERS,
        now: new Date(t0.getTime() + 6_000),
      });
      const afterClick = await analyticsService.getPublicSiteMetrics({
        now: new Date(t0.getTime() + 6_000),
      });
      expect(afterClick.clicks7d).toBe(1);

      // 2. Hiding category invalidates cache and hides linkA + its click
      await categoryService.updateCategory("project", { isVisible: false });
      expect(
        await analyticsService.getPublicSiteMetrics({
          now: new Date(t0.getTime() + 7_000),
        }),
      ).toMatchObject({ publicLinksCount: 0, hubCount: 0, clicks7d: 0 });

      // Restore category visibility -> immediately visible again
      await categoryService.updateCategory("project", { isVisible: true });
      expect(
        await analyticsService.getPublicSiteMetrics({
          now: new Date(t0.getTime() + 8_000),
        }),
      ).toMatchObject({ publicLinksCount: 1, hubCount: 1, clicks7d: 1 });

      // 3. Adding a PIN invalidates cache and removes linkA from public metrics
      await linkService.updateLink(linkA.id, { pin: "1234" });
      expect(
        await analyticsService.getPublicSiteMetrics({
          now: new Date(t0.getTime() + 9_000),
        }),
      ).toMatchObject({ publicLinksCount: 0, hubCount: 0, clicks7d: 0 });

      // Removing PIN restores linkA to public metrics
      await linkService.updateLink(linkA.id, { pin: null });
      expect(
        await analyticsService.getPublicSiteMetrics({
          now: new Date(t0.getTime() + 10_000),
        }),
      ).toMatchObject({ publicLinksCount: 1, hubCount: 1, clicks7d: 1 });

      // 4. Bulk pause / activate via HTTP route invalidates cache
      const authedBulkDeps = {
        service: linkService,
        checkAuth: async () => ({
          authorized: true as const,
          session: {
            user: {
              id: "owner",
              name: "Owner",
              email: "owner@example.com",
              emailVerified: true,
              createdAt: t0,
              updatedAt: t0,
            },
            session: {
              id: "s1",
              userId: "owner",
              token: "t1",
              expiresAt: new Date(t0.getTime() + 60_000),
              createdAt: t0,
              updatedAt: t0,
            },
          },
        }),
      };
      await handleBulkActionLinksPost(
        new Request("https://links.cristianarando.dev/api/v1/links/bulk", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ids: [linkA.id], action: "pause" }),
        }),
        authedBulkDeps,
      );
      expect(
        await analyticsService.getPublicSiteMetrics({
          now: new Date(t0.getTime() + 11_000),
        }),
      ).toMatchObject({ publicLinksCount: 0, clicks7d: 0 });

      await handleBulkActionLinksPost(
        new Request("https://links.cristianarando.dev/api/v1/links/bulk", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ids: [linkA.id], action: "activate" }),
        }),
        authedBulkDeps,
      );
      expect(
        await analyticsService.getPublicSiteMetrics({
          now: new Date(t0.getTime() + 12_000),
        }),
      ).toMatchObject({ publicLinksCount: 1, clicks7d: 1 });

      // 5. resetLinkClicks invalidates cache and zeroes clicks7d
      await linkService.resetLinkClicks(linkA.id);
      expect(
        await analyticsService.getPublicSiteMetrics({
          now: new Date(t0.getTime() + 13_000),
        }),
      ).toMatchObject({ publicLinksCount: 1, clicks7d: 0 });

      // 6. Automatic time-boundary cache expiration for startsAt & expiresAt WITHOUT DB writes
      const launchAt = new Date(t0.getTime() + 18_000); // within 30s TTL!
      const expireAt = new Date(t0.getTime() + 24_000); // within 30s TTL!
      await linkService.createLink({
        slug: "timed-window-link",
        type: "DIRECT",
        destinationUrl: "https://example.com/timed",
        title: "Timed Window Link",
        isPublic: true,
        startsAt: launchAt,
        expiresAt: expireAt,
      });

      // Verify snapshot validUntilMs clamps exactly to launchAt before launch and expireAt before expiry
      const preLaunchSnapshot =
        await analyticsService.getPublicSiteMetricsSnapshot({
          now: new Date(launchAt.getTime() - 100),
        });
      expect(preLaunchSnapshot.validUntilMs).toBe(launchAt.getTime());
      expect(preLaunchSnapshot.metrics.publicLinksCount).toBe(1);

      const postLaunchSnapshot =
        await analyticsService.getPublicSiteMetricsSnapshot({
          now: launchAt,
        });
      expect(postLaunchSnapshot.validUntilMs).toBe(expireAt.getTime());
      expect(postLaunchSnapshot.metrics.publicLinksCount).toBe(2);

      // 1ms before launchAt -> excluded (publicLinksCount = 1), cached with validUntilMs = launchAt
      expect(
        await analyticsService.getPublicSiteMetrics({
          now: new Date(launchAt.getTime() - 1),
        }),
      ).toMatchObject({ publicLinksCount: 1 });

      // Exact millisecond launchAt -> automatic cache miss -> included (publicLinksCount = 2)!
      expect(
        await analyticsService.getPublicSiteMetrics({ now: launchAt }),
      ).toMatchObject({ publicLinksCount: 2 });

      // 1ms before expireAt -> still 2 (cache hit)
      expect(
        await analyticsService.getPublicSiteMetrics({
          now: new Date(expireAt.getTime() - 1),
        }),
      ).toMatchObject({ publicLinksCount: 2 });

      // Exact millisecond expireAt -> automatic cache miss -> drops back to 1!
      expect(
        await analyticsService.getPublicSiteMetrics({ now: expireAt }),
      ).toMatchObject({ publicLinksCount: 1 });

      // 7. deleteLink invalidates cache
      await linkService.deleteLink(linkA.id);
      expect(
        await analyticsService.getPublicSiteMetrics({
          now: new Date(expireAt.getTime() + 100),
        }),
      ).toMatchObject({ publicLinksCount: 0, hubCount: 0, clicks7d: 0 });
    } finally {
      client.close();
    }
  });

  it("blocks unauthorized analytics/admin requests, prevents destinationUrl search-oracle leaks, and enforces cross-HUB & 18+ isolation", async () => {
    const {
      client,
      db,
      linkService,
      categoryService,
      resolutionService,
      analyticsService,
      settingsService,
    } = await setupTestEnv();

    try {
      const now = new Date("2026-11-14T15:00:00.000Z");

      const pinLink = await linkService.createLink({
        slug: "oracle-target",
        type: "DIRECT",
        destinationUrl:
          "https://docs.google.com/document/d/1UltraSecretToken987654/edit",
        title: "Client Deliverable",
        description: "Quarterly architecture review",
        isPublic: true,
        pin: "7744",
      });

      const ageAndPinHubA = await linkService.createLink({
        slug: "gated-hub-a",
        type: "HUB",
        title: "Gated Hub A",
        isPublic: true,
        isAgeRestricted: true,
        pin: "5511",
        hubLinks: [
          {
            id: "shared-btn",
            label: "Hub A Resource",
            url: "https://example.com/hub-a-only",
            icon: "lock",
            variant: "primary",
          },
          {
            id: "only-a",
            label: "Exclusive A",
            url: "https://example.com/exclusive-a",
            icon: "sparkles",
            variant: "secondary",
          },
        ],
      });

      const ageDirect = await linkService.createLink({
        slug: "age-only-direct",
        type: "DIRECT",
        destinationUrl: "https://restricted-vault.example.com/secret-18plus",
        title: "Age Restricted Direct",
        isPublic: true,
        isAgeRestricted: true,
      });

      const hubB = await linkService.createLink({
        slug: "gated-hub-b",
        type: "HUB",
        title: "Gated Hub B",
        isPublic: true,
        pin: "9922",
        hubLinks: [
          {
            id: "shared-btn",
            label: "Hub B Resource",
            url: "https://example.com/hub-b-only",
            icon: "lock",
            variant: "primary",
          },
          {
            id: "only-b",
            label: "Exclusive B",
            url: "https://example.com/exclusive-b",
            icon: "globe",
            variant: "secondary",
          },
        ],
      });

      // 1. Unauthorized analytics & admin endpoint access must return 401
      const unauthOverviewRes = await getLinkAnalyticsRoute(
        new Request(
          "https://links.cristianarando.dev/api/v1/links/overview/analytics?range=7d",
        ),
        { params: Promise.resolve({ id: "overview" }) },
      );
      expect(unauthOverviewRes.status).toBe(401);

      const unauthLinkAnalyticsRes = await handleGetLinkAnalytics(
        new Request(
          `https://links.cristianarando.dev/api/v1/links/${pinLink.id}/analytics?range=7d`,
        ),
        pinLink.id,
        { service: analyticsService },
      );
      expect(unauthLinkAnalyticsRes.status).toBe(401);

      // Authorized admin analytics succeeds with private, no-store Cache-Control
      const authedAnalyticsRes = await handleGetLinkAnalytics(
        new Request(
          "https://links.cristianarando.dev/api/v1/links/overview/analytics?range=7d",
        ),
        "overview",
        {
          service: analyticsService,
          checkAuth: async () => ({
            authorized: true as const,
            session: {
              user: {
                id: "owner",
                name: "Owner",
                email: "owner@example.com",
                emailVerified: true,
                createdAt: now,
                updatedAt: now,
              },
              session: {
                id: "sess",
                userId: "owner",
                token: "tok",
                expiresAt: new Date(now.getTime() + 60_000),
                createdAt: now,
                updatedAt: now,
              },
            },
          }),
        },
      );
      expect(authedAnalyticsRes.status).toBe(200);
      expect(authedAnalyticsRes.headers.get("cache-control")).toBe(
        "private, no-store",
      );

      // 2. Public search oracle prevention: querying secret destinationUrl token on public API returns 0 results
      const publicOracleAttempt = await handleListPublicLinksGet(
        new Request(
          "https://links.cristianarando.dev/api/v1/links/public?q=1UltraSecretToken987654",
        ),
        linkService,
      );
      expect(publicOracleAttempt.status).toBe(200);
      const oraclePage =
        (await publicOracleAttempt.json()) as PaginatedResult<PublicLinkDTO>;
      expect(oraclePage.items).toHaveLength(0);

      // Public search by public title still works normally
      const publicTitleSearch = await handleListPublicLinksGet(
        new Request(
          "https://links.cristianarando.dev/api/v1/links/public?q=Deliverable",
        ),
        linkService,
      );
      expect(
        ((await publicTitleSearch.json()) as PaginatedResult<PublicLinkDTO>)
          .items,
      ).toHaveLength(1);

      // Admin search by destinationUrl continues to work for authenticated owner
      const adminDestSearch = await handleListLinksGet(
        new Request(
          "https://links.cristianarando.dev/api/v1/links?q=1UltraSecretToken987654",
        ),
        {
          service: linkService,
          checkAuth: async () => ({
            authorized: true as const,
            session: {
              user: {
                id: "owner",
                name: "Owner",
                email: "owner@example.com",
                emailVerified: true,
                createdAt: now,
                updatedAt: now,
              },
              session: {
                id: "sess",
                userId: "owner",
                token: "tok",
                expiresAt: new Date(now.getTime() + 60_000),
                createdAt: now,
                updatedAt: now,
              },
            },
          }),
        },
      );
      expect(adminDestSearch.status).toBe(200);
      expect((await adminDestSearch.json()).items).toHaveLength(1);

      // 3. Social preview bot UA spoofing on 18+ link must NOT leak destinationUrl, and sitemap excludes 18+ HUBs
      const botSpoofRes = await handleSlugGet(
        new Request("https://links.cristianarando.dev/age-only-direct", {
          headers: { "User-Agent": "Twitterbot/1.0" },
        }),
        "age-only-direct",
        resolutionService,
        settingsService,
        categoryService,
      );
      expect(botSpoofRes.status).toBe(200);
      const botHtml = await botSpoofRes.text();
      expect(botHtml).not.toContain("restricted-vault.example.com");
      expect(botHtml).not.toContain("secret-18plus");

      const sitemapSlugs = (await linkService.listSitemapHubLinks(now)).map(
        (h) => h.slug,
      );
      expect(sitemapSlugs).not.toContain(ageAndPinHubA.slug);
      expect(sitemapSlugs).not.toContain(hubB.slug);

      // 4. Dual-gated HUB A (18+ AND PIN): PIN unlock without 18+ cookie is blocked (403)
      const bypassAgeUnlock = await handlePinUnlockPost(
        new Request(
          "https://links.cristianarando.dev/api/v1/slug/gated-hub-a/unlock",
          {
            method: "POST",
            headers: {
              ...HUMAN_HEADERS,
              "content-type": "application/json",
            },
            body: JSON.stringify({ pin: "5511" }),
          },
        ),
        "gated-hub-a",
        { db, resolution: resolutionService, now },
      );
      expect(bypassAgeUnlock.status).toBe(403);

      // Age cookie from ageDirect CANNOT unlock age gate on gated-hub-a (per-link HMAC isolation)
      const foreignAgeCookie =
        createAgeGateCookieHeader(ageDirect.id, now).split(";")[0] ?? "";
      const crossLinkAgeAttempt = await handlePinUnlockPost(
        new Request(
          "https://links.cristianarando.dev/api/v1/slug/gated-hub-a/unlock",
          {
            method: "POST",
            headers: {
              ...HUMAN_HEADERS,
              "content-type": "application/json",
              cookie: foreignAgeCookie,
            },
            body: JSON.stringify({ pin: "5511" }),
          },
        ),
        "gated-hub-a",
        { db, resolution: resolutionService, now },
      );
      expect(crossLinkAgeAttempt.status).toBe(403);

      // Confirm 18+ on gated-hub-a, then unlock PIN on gated-hub-a
      const ageConfirmRes = await handleAgeConfirmPost(
        new Request(
          "https://links.cristianarando.dev/api/v1/slug/gated-hub-a/age-confirm",
          {
            method: "POST",
            headers: { accept: "application/json" },
          },
        ),
        "gated-hub-a",
        { db, now },
      );
      expect(ageConfirmRes.status).toBe(200);
      const hubAAgeCookie =
        (ageConfirmRes.headers.get("set-cookie") ?? "").split(";")[0] ?? "";

      const unlockHubARes = await handlePinUnlockPost(
        new Request(
          "https://links.cristianarando.dev/api/v1/slug/gated-hub-a/unlock",
          {
            method: "POST",
            headers: {
              ...HUMAN_HEADERS,
              "content-type": "application/json",
              cookie: hubAAgeCookie,
            },
            body: JSON.stringify({ pin: "5511" }),
          },
        ),
        "gated-hub-a",
        { db, resolution: resolutionService, now },
      );
      expect(unlockHubARes.status).toBe(200);
      const hubAPinCookie =
        (unlockHubARes.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
      const hubACookies = `${hubAAgeCookie}; ${hubAPinCookie}`;

      // 5. Cross-HUB cookie & sub-link isolation
      // Hub A's unlock cookie CANNOT record sub-link clicks on Hub B (401 PIN_UNLOCK_REQUIRED)
      const crossHubCookieClick = await handleHubSubLinkClickPost(
        new Request(
          "https://links.cristianarando.dev/api/v1/slug/gated-hub-b/hub-click",
          {
            method: "POST",
            headers: {
              ...HUMAN_HEADERS,
              "content-type": "application/json",
              cookie: hubACookies,
            },
            body: JSON.stringify({ subLinkId: "shared-btn" }),
          },
        ),
        "gated-hub-b",
        { db, resolution: resolutionService, now },
      );
      expect(crossHubCookieClick.status).toBe(401);

      // Hub A rejects subLinkId "only-b" belonging to Hub B (400 INVALID_SUB_LINK)
      const crossSubLinkAttempt = await handleHubSubLinkClickPost(
        new Request(
          "https://links.cristianarando.dev/api/v1/slug/gated-hub-a/hub-click",
          {
            method: "POST",
            headers: {
              ...HUMAN_HEADERS,
              "content-type": "application/json",
              cookie: hubACookies,
            },
            body: JSON.stringify({ subLinkId: "only-b" }),
          },
        ),
        "gated-hub-a",
        { db, resolution: resolutionService, now },
      );
      expect(crossSubLinkAttempt.status).toBe(400);

      // Valid sub-link clicks on Hub A and Hub B remain strictly isolated in per-HUB and overview analytics
      const validHubASubClick = await handleHubSubLinkClickPost(
        new Request(
          "https://links.cristianarando.dev/api/v1/slug/gated-hub-a/hub-click",
          {
            method: "POST",
            headers: {
              ...HUMAN_HEADERS,
              "content-type": "application/json",
              cookie: hubACookies,
            },
            body: JSON.stringify({ subLinkId: "shared-btn" }),
          },
        ),
        "gated-hub-a",
        { db, resolution: resolutionService, now },
      );
      expect(validHubASubClick.status).toBe(200);

      // Also test 18+-only HUB sub-link click requires age cookie
      await db
        .update(schema.links)
        .set({ passwordHash: null })
        .where(eq(schema.links.id, ageAndPinHubA.id));
      const missingAgeSubClick = await handleHubSubLinkClickPost(
        new Request(
          "https://links.cristianarando.dev/api/v1/slug/gated-hub-a/hub-click",
          {
            method: "POST",
            headers: {
              ...HUMAN_HEADERS,
              "content-type": "application/json",
            },
            body: JSON.stringify({ subLinkId: "shared-btn" }),
          },
        ),
        "gated-hub-a",
        { db, resolution: resolutionService, now },
      );
      expect(missingAgeSubClick.status).toBe(403);

      // Unlock Hub B and click its "shared-btn" twice
      const unlockHubBRes = await handlePinUnlockPost(
        new Request(
          "https://links.cristianarando.dev/api/v1/slug/gated-hub-b/unlock",
          {
            method: "POST",
            headers: {
              ...HUMAN_HEADERS,
              "content-type": "application/json",
            },
            body: JSON.stringify({ pin: "9922" }),
          },
        ),
        "gated-hub-b",
        { db, resolution: resolutionService, now },
      );
      expect(unlockHubBRes.status).toBe(200);
      const hubBPinCookie =
        (unlockHubBRes.headers.get("set-cookie") ?? "").split(";")[0] ?? "";

      for (let k = 0; k < 2; k++) {
        const resB = await handleHubSubLinkClickPost(
          new Request(
            "https://links.cristianarando.dev/api/v1/slug/gated-hub-b/hub-click",
            {
              method: "POST",
              headers: {
                ...HUMAN_HEADERS,
                "content-type": "application/json",
                cookie: hubBPinCookie,
              },
              body: JSON.stringify({ subLinkId: "shared-btn" }),
            },
          ),
          "gated-hub-b",
          { db, resolution: resolutionService, now },
        );
        expect(resB.status).toBe(200);
      }

      const summaryA = await analyticsService.getAnalyticsSummary({
        linkId: ageAndPinHubA.id,
        range: "7d",
        now,
      });
      const summaryB = await analyticsService.getAnalyticsSummary({
        linkId: hubB.id,
        range: "7d",
        now,
      });
      expect(summaryA?.subLinks).toEqual([
        expect.objectContaining({
          subLinkId: "shared-btn",
          label: "Hub A Resource",
          count: 1,
        }),
      ]);
      expect(summaryB?.subLinks).toEqual([
        expect.objectContaining({
          subLinkId: "shared-btn",
          label: "Hub B Resource",
          count: 2,
        }),
      ]);
    } finally {
      client.close();
    }
  });
});
