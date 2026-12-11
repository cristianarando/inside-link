import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import path from "path";
import { beforeEach, describe, expect, it } from "vitest";
import * as schema from "@/server/db/schema";
import {
  createSettingsService,
  SettingsServiceError,
} from "@/server/services/settings.service";

describe("SiteSettings Kinetic Slash FX Migration & Persistence Integration", () => {
  let client: ReturnType<typeof createClient>;
  let settingsService: ReturnType<typeof createSettingsService>;

  beforeEach(async () => {
    client = createClient({ url: ":memory:" });
    await client.execute("PRAGMA foreign_keys = ON;");
    const db = drizzle(client, { schema });
    await migrate(db, {
      migrationsFolder: path.resolve(process.cwd(), "src/server/db/migrations"),
    });
    settingsService = createSettingsService(
      db as unknown as Parameters<typeof createSettingsService>[0],
    );
  });

  it("creates 0007_kinetic_slash_fx columns and persists modular FX combinations", async () => {
    const cols = await client.execute("PRAGMA table_info('site_settings');");
    const colNames = cols.rows.map((r) => String(r.name));
    expect(colNames).toContain("ambient_particles");
    expect(colNames).toContain("title_effect");
    expect(colNames).toContain("hero_style");
    expect(colNames).toContain("hero_banner_url");
    expect(colNames).toContain("social_chips_style");
    expect(colNames).toContain("scroll_auto_activate");
    expect(colNames).toContain("sticky_mobile_bar");

    const updated = await settingsService.updateSiteSettings({
      themePreset: "custom",
      customAccentHex: "#e8763a",
      cardStyle: "kinetic-slash",
      directoryLayout: "kinetic",
      ambientParticles: "embers",
      titleEffect: "typewriter",
      heroStyle: "full-bleed",
      heroBannerUrl:
        "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe",
      socialChipsStyle: "kinetic-wave",
      scrollAutoActivate: true,
      stickyMobileBar: true,
    });

    expect(updated.cardStyle).toBe("kinetic-slash");
    expect(updated.directoryLayout).toBe("kinetic");
    expect(updated.ambientParticles).toBe("embers");
    expect(updated.titleEffect).toBe("typewriter");
    expect(updated.heroStyle).toBe("full-bleed");
    expect(updated.heroBannerUrl).toBe(
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe",
    );
    expect(updated.socialChipsStyle).toBe("kinetic-wave");
    expect(updated.scrollAutoActivate).toBe(true);
    expect(updated.stickyMobileBar).toBe(true);
    expect(updated.resolvedTheme.ambientParticles).toBe("embers");
    expect(updated.resolvedTheme.titleEffect).toBe("typewriter");
    expect(updated.resolvedTheme.stickyMobileBar).toBe(true);
  });

  it("rejects insecure or private heroBannerUrl values", async () => {
    await expect(
      settingsService.updateSiteSettings({
        heroStyle: "full-bleed",
        heroBannerUrl: "http://example.com/banner.jpg",
      }),
    ).rejects.toThrow(SettingsServiceError);

    await expect(
      settingsService.updateSiteSettings({
        heroStyle: "full-bleed",
        heroBannerUrl: "https://127.0.0.1/banner.png",
      }),
    ).rejects.toThrow(SettingsServiceError);
  });
});
