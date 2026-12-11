import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { handleSlugGet } from "@/app/(public)/[slug]/route";
import { handleAgeConfirmPost } from "@/app/api/v1/slug/[slug]/age-confirm/route";
import {
  createAgeGateCookieHeader,
  getAgeGateCookieName,
  hasValidAgeGateCookie,
} from "@/server/crypto/pin-token";
import * as schema from "@/server/db/schema";
import {
  createCategoryService,
  createLinkService,
  createResolutionService,
  createSettingsService,
} from "@/server/services";

describe("Phase 3 Migration, Age Gate 18+ & vCard Setting Integration", () => {
  let client: ReturnType<typeof createClient>;
  let db: ReturnType<typeof drizzle<typeof schema>>;
  let linkService: ReturnType<typeof createLinkService>;
  let resolutionService: ReturnType<typeof createResolutionService>;
  let settingsService: ReturnType<typeof createSettingsService>;
  let categoryService: ReturnType<typeof createCategoryService>;

  beforeEach(async () => {
    client = createClient({ url: ":memory:" });
    await client.execute("PRAGMA foreign_keys = ON;");
    db = drizzle(client, { schema });
    await migrate(db, {
      migrationsFolder: path.resolve(process.cwd(), "src/server/db/migrations"),
    });
    const appDb = db as unknown as Parameters<typeof createLinkService>[0];
    linkService = createLinkService(appDb);
    resolutionService = createResolutionService(appDb);
    settingsService = createSettingsService(appDb);
    categoryService = createCategoryService(appDb);
  });

  afterEach(() => {
    client.close();
  });

  it("applies 0008 migration columns and persists vcardEnabled setting", async () => {
    const linkCols = await client.execute("PRAGMA table_info('links');");
    expect(linkCols.rows.map((r) => String(r.name))).toContain(
      "is_age_restricted",
    );

    const settingsCols = await client.execute(
      "PRAGMA table_info('site_settings');",
    );
    expect(settingsCols.rows.map((r) => String(r.name))).toContain(
      "vcard_enabled",
    );

    const defaults = await settingsService.getSiteSettings();
    expect(defaults.vcardEnabled).toBe(true);

    const disabled = await settingsService.updateSiteSettings({
      vcardEnabled: false,
    });
    expect(disabled.vcardEnabled).toBe(false);
  });

  it("issues HMAC age-gate cookies, rejects expired or tampered cookies, and unlocks 18+ routes", async () => {
    const link = await linkService.createLink({
      slug: "adult-release",
      type: "DIRECT",
      destinationUrl: "https://example.com/mature-archive",
      title: "Mature Showcase",
      isAgeRestricted: true,
    });
    expect(link.isAgeRestricted).toBe(true);

    const now = new Date("2026-06-01T12:00:00.000Z");
    const first = await resolutionService.resolveSlugRequest("adult-release", {
      now,
    });
    expect(first.kind).toBe("AGE_GATE_REQUIRED");

    // HTML interstitial served on public GET
    const htmlRes = await handleSlugGet(
      new Request("https://links.cristianarando.dev/adult-release"),
      "adult-release",
      resolutionService,
      settingsService,
      categoryService,
    );
    expect(htmlRes.status).toBe(200);
    const html = await htmlRes.text();
    expect(html).toContain("18+ · Age Verification Required");
    expect(html).toContain("/api/v1/slug/adult-release/age-confirm");

    // Confirm via POST handler
    const confirmRes = await handleAgeConfirmPost(
      new Request(
        "https://links.cristianarando.dev/api/v1/slug/adult-release/age-confirm",
        {
          method: "POST",
          headers: { accept: "application/json" },
        },
      ),
      "adult-release",
      {
        db: db as unknown as Parameters<typeof createLinkService>[0],
        now,
      },
    );
    expect(confirmRes.status).toBe(200);
    const setCookie = confirmRes.headers.get("set-cookie");
    expect(setCookie).toContain(getAgeGateCookieName(link.id));
    expect(setCookie).toContain("HttpOnly");

    const cookiePair = (setCookie ?? "").split(";")[0] ?? "";
    const validHeaders = new Headers({ cookie: cookiePair });
    expect(hasValidAgeGateCookie(validHeaders, link.id, now)).toBe(true);

    // Tampered cookie fails verification
    const tamperedHeaders = new Headers({
      cookie: `${cookiePair.slice(0, -4)}0000`,
    });
    expect(hasValidAgeGateCookie(tamperedHeaders, link.id, now)).toBe(false);

    // Expired cookie fails verification after TTL
    const expiredDate = new Date(now.getTime() + 86_500_000);
    expect(hasValidAgeGateCookie(validHeaders, link.id, expiredDate)).toBe(
      false,
    );

    // Resolution succeeds with valid age cookie
    const second = await resolutionService.resolveSlugRequest("adult-release", {
      headers: validHeaders,
      now,
    });
    expect(second.kind).toBe("REDIRECT");
    if (second.kind === "REDIRECT") {
      expect(second.location).toBe("https://example.com/mature-archive");
    }

    // Standalone createAgeGateCookieHeader works deterministically
    const manualHeader = createAgeGateCookieHeader(link.id, now);
    expect(manualHeader).toContain(`Max-Age=86400`);
  });
});
