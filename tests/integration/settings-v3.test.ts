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

describe("SiteSettings v3 Migration & Persistence Integration", () => {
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

  it("creates Visual Studio 3.0 columns on site_settings and persists light editorial settings", async () => {
    const cols = await client.execute("PRAGMA table_info('site_settings');");
    const colNames = cols.rows.map((r) => String(r.name));
    expect(colNames).toContain("background_style");
    expect(colNames).toContain("background_image_url");
    expect(colNames).toContain("background_scrim_opacity");
    expect(colNames).toContain("background_blur");
    expect(colNames).toContain("font_pair");

    const updated = await settingsService.updateSiteSettings({
      themePreset: "alpine-snow",
      surfaceTone: "alpine",
      cardStyle: "neo-brutalist",
      backgroundStyle: "wallpaper",
      backgroundImageUrl:
        "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe",
      backgroundScrimOpacity: 75,
      backgroundBlur: 8,
      fontPair: "playfair-dm",
    });

    expect(updated.themePreset).toBe("alpine-snow");
    expect(updated.surfaceTone).toBe("alpine");
    expect(updated.cardStyle).toBe("neo-brutalist");
    expect(updated.backgroundStyle).toBe("wallpaper");
    expect(updated.backgroundImageUrl).toBe(
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe",
    );
    expect(updated.backgroundScrimOpacity).toBe(75);
    expect(updated.backgroundBlur).toBe(8);
    expect(updated.fontPair).toBe("playfair-dm");
    expect(updated.resolvedTheme.isLight).toBe(true);
    expect(updated.resolvedTheme.displayFontStack).toContain("--font-playfair");
  });

  it("rejects insecure or private wallpaper URLs via UpdateSiteSettingsSchema", async () => {
    await expect(
      settingsService.updateSiteSettings({
        backgroundStyle: "wallpaper",
        backgroundImageUrl: "http://example.com/bg.jpg",
      }),
    ).rejects.toThrow(SettingsServiceError);

    await expect(
      settingsService.updateSiteSettings({
        backgroundStyle: "wallpaper",
        backgroundImageUrl: "https://127.0.0.1/bg.png",
      }),
    ).rejects.toThrow(SettingsServiceError);
  });
});
