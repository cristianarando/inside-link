import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  clearGitHubWidgetCache,
  handleGitHubWidgetGet,
} from "@/app/api/v1/widgets/github/route";
import {
  DEFAULT_PRO_WIDGETS_CONFIG,
  ProWidgetsConfigSchema,
  parseAudioSource,
  sanitizeProWidgets,
} from "@/lib/pro-widgets";
import * as schema from "@/server/db/schema";
import { createSettingsService } from "@/server/services";

describe("Phase 4 Pro Widgets — parsers, schemas & persistence", () => {
  it("parses direct audio, Spotify, and SoundCloud URLs while rejecting unsafe URLs", () => {
    expect(
      parseAudioSource("https://cdn.example.com/tracks/ambient.mp3"),
    ).toEqual({
      kind: "direct-audio",
      audioUrl: "https://cdn.example.com/tracks/ambient.mp3",
      format: "MP3",
    });

    expect(parseAudioSource("https://cdn.example.com/audio.ogg?v=2")).toEqual({
      kind: "direct-audio",
      audioUrl: "https://cdn.example.com/audio.ogg?v=2",
      format: "OGG",
    });

    const spotify = parseAudioSource(
      "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT?si=abc",
    );
    expect(spotify).toMatchObject({
      kind: "spotify",
      embedUrl:
        "https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT?utm_source=generator&theme=0",
      label: "Spotify track",
    });

    const sc = parseAudioSource("https://soundcloud.com/lofi/night-drive");
    expect(sc).toMatchObject({
      kind: "soundcloud",
      label: "SoundCloud",
    });
    if (sc && sc.kind === "soundcloud") {
      expect(sc.embedUrl).toContain("auto_play=false");
    }

    expect(parseAudioSource("javascript:alert(1)")).toBeNull();
    expect(parseAudioSource("data:audio/mp3;base64,AAAA")).toBeNull();
    expect(
      parseAudioSource("https://user:pass@cdn.example.com/a.mp3"),
    ).toBeNull();
    expect(parseAudioSource("")).toBeNull();
  });

  it("validates ProWidgetsConfigSchema and falls back safely on malformed JSON", () => {
    const valid = ProWidgetsConfigSchema.parse({
      audio: {
        enabled: true,
        title: "Lo-fi Session",
        artist: "Cristian",
        sourceUrl: "https://cdn.example.com/lofi.mp3",
        coverUrl: "",
      },
      metricTile: {
        enabled: true,
        showLiveStats: true,
        showPresence: true,
        customLabel: "OSS Stars",
        customValue: "1.4k",
        customDelta: "+12%",
        githubTarget: "cristianarando/inside-link",
      },
      teaser: {
        enabledEverywhere: true,
        tint: "ember",
      },
      contactCta: {
        enabled: true,
        preset: "whatsapp",
        headline: "Need architecture help?",
        sublabel: "Replies in <2h",
        buttonLabel: "Chat now",
        href: "https://wa.me/15551234567",
        placement: "floating",
        pulseGlow: true,
      },
    });

    expect(valid.audio.coverUrl).toBeNull();
    expect(valid.teaser.tint).toBe("ember");
    expect(valid.contactCta.placement).toBe("floating");

    expect(() =>
      ProWidgetsConfigSchema.parse({
        metricTile: { githubTarget: "https://evil.com/foo/bar" },
      }),
    ).toThrow();

    expect(() =>
      ProWidgetsConfigSchema.parse({
        contactCta: { href: "javascript:alert(1)" },
      }),
    ).toThrow();

    expect(sanitizeProWidgets("{broken json")).toEqual(
      DEFAULT_PRO_WIDGETS_CONFIG,
    );
  });

  describe("SQLite migration 0009 & settings persistence", () => {
    let client: ReturnType<typeof createClient>;
    let settingsService: ReturnType<typeof createSettingsService>;

    beforeEach(async () => {
      client = createClient({ url: ":memory:" });
      await client.execute("PRAGMA foreign_keys = ON;");
      const db = drizzle(client, { schema });
      await migrate(db, {
        migrationsFolder: path.resolve(
          process.cwd(),
          "src/server/db/migrations",
        ),
      });
      settingsService = createSettingsService(
        db as unknown as Parameters<typeof createSettingsService>[0],
      );
    });

    afterEach(() => {
      client.close();
      clearGitHubWidgetCache();
    });

    it("persists proWidgets config in site_settings via 0009 migration", async () => {
      const cols = await client.execute("PRAGMA table_info('site_settings');");
      expect(cols.rows.map((r) => String(r.name))).toContain(
        "pro_widgets_json",
      );

      const initial = await settingsService.getSiteSettings();
      expect(initial.proWidgets).toEqual(DEFAULT_PRO_WIDGETS_CONFIG);

      const updated = await settingsService.updateSiteSettings({
        proWidgets: {
          ...DEFAULT_PRO_WIDGETS_CONFIG,
          audio: {
            enabled: true,
            title: "Build Soundtrack",
            artist: "Studio Mix",
            sourceUrl: "https://cdn.example.com/mix.mp3",
            coverUrl: null,
          },
          teaser: {
            enabledEverywhere: true,
            tint: "cyan",
          },
          contactCta: {
            enabled: true,
            preset: "calcom",
            headline: "Book an audit",
            sublabel: "30 min video call",
            buttonLabel: "Book Call",
            href: "https://cal.com/cristian/30m",
            placement: "inline",
            pulseGlow: true,
          },
        },
      });

      expect(updated.proWidgets.audio.enabled).toBe(true);
      expect(updated.proWidgets.audio.title).toBe("Build Soundtrack");
      expect(updated.proWidgets.teaser.enabledEverywhere).toBe(true);
      expect(updated.proWidgets.teaser.tint).toBe("cyan");
      expect(updated.proWidgets.contactCta.href).toBe(
        "https://cal.com/cristian/30m",
      );

      const reloaded = await settingsService.getSiteSettings();
      expect(reloaded.proWidgets).toEqual(updated.proWidgets);
    });

    it("rejects malformed GitHub targets and caches valid GitHub proxy lookups", async () => {
      const badRes = await handleGitHubWidgetGet(
        new Request(
          "https://links.local/api/v1/widgets/github?target=../etc/passwd",
        ),
      );
      expect(badRes.status).toBe(400);

      const fetchMock = vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              full_name: "vercel/next.js",
              stargazers_count: 130000,
              forks_count: 28000,
              language: "JavaScript",
              html_url: "https://github.com/vercel/next.js",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          ),
      );

      const firstRes = await handleGitHubWidgetGet(
        new Request(
          "https://links.local/api/v1/widgets/github?target=vercel/next.js",
        ),
        {
          fetchImpl: fetchMock as unknown as typeof fetch,
          now: () => 1_000_000,
        },
      );
      expect(firstRes.status).toBe(200);
      const firstBody = (await firstRes.json()) as {
        available: boolean;
        stars: number;
      };
      expect(firstBody.available).toBe(true);
      expect(firstBody.stars).toBe(130000);
      expect(fetchMock).toHaveBeenCalledTimes(1);

      // Cached within 10m TTL
      const secondRes = await handleGitHubWidgetGet(
        new Request(
          "https://links.local/api/v1/widgets/github?target=vercel/next.js",
        ),
        {
          fetchImpl: fetchMock as unknown as typeof fetch,
          now: () => 1_050_000,
        },
      );
      expect(secondRes.status).toBe(200);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });
});
