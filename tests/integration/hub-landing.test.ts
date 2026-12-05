import { createClient } from "@libsql/client";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { renderHubDocumentHtml } from "../../src/components/hub/hub-document-renderer";
import { renderHubIconSvg } from "../../src/components/hub/hub-icon-svg";
import { resolveThemeTokens } from "../../src/lib/themes";
import { handleSlugGet } from "../../src/app/(public)/[slug]/route";
import { handleHubSubLinkClickPost } from "../../src/app/api/v1/slug/[slug]/hub-click/route";
import * as schema from "../../src/server/db/schema";
import { createLinkService } from "../../src/server/services/link.service";
import { createResolutionService } from "../../src/server/services/resolution.service";

async function setupEnv() {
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
    resolutionService: createResolutionService(db),
  };
}

describe("Project Micro-Landing Mode (type = 'HUB')", () => {
  it("renders inherited studio color, draft framing and the saved action order in both documents", async () => {
    const { client, linkService } = await setupEnv();
    try {
      const link = await linkService.createLink({
        slug: "preview-parity",
        title: "Preview parity",
        type: "HUB",
        hubAppearance: {
          backgroundStyle: "dots",
          heroComposition: "framed",
          coverImageUrl: "/covers/onelink-saas.webp",
          coverAspectRatio: "2:1",
          coverFit: "contain",
          coverPosition: "top",
          overlayGradient: "bottom-fade",
        },
        hubLinks: [
          {
            id: "source",
            kind: "github-repo",
            label: "Repository",
            url: "https://github.com/example/project",
            icon: "github",
            variant: "secondary",
          },
          {
            id: "docs",
            label: "Documentation",
            url: "https://example.com/docs",
            icon: "book-open",
            variant: "outline",
          },
        ],
      });
      const themeTokens = resolveThemeTokens({
        themePreset: "custom",
        customAccentHex: "#ffcc00",
      });
      for (const previewMode of [true, false]) {
        const html = renderHubDocumentHtml(link, { themeTokens, previewMode });
        expect(html).toContain("--il-btn-primary:#ffcc00");
        expect(html).toContain("--il-background:radial-gradient(circle,");
        expect(html).toContain("--il-overlay:linear-gradient(transparent 30%");
        expect(html).toContain(
          'class="hero-media-wrap is-framed fit-contain" style="aspect-ratio:2 / 1"',
        );
        expect(html).toContain("object-position:50% 15%");
        expect(html.indexOf('data-sub-link-id="source"')).toBeLessThan(
          html.indexOf('data-sub-link-id="docs"'),
        );
        expect(html).toContain(`var isPreview = ${previewMode};`);
      }
    } finally {
      client.close();
    }
  });
  it("renders title, description, tags, and buttons on GET /[slug] and records sub_link_id on button click", async () => {
    const { client, db, linkService, resolutionService } = await setupEnv();
    try {
      const hub = await linkService.createLink({
        slug: "smart-travel-guide",
        type: "HUB",
        title: "Smart Travel Guide",
        description: "Full-stack platform with interactive maps.",
        tags: ["nextjs", "turso", "tailwind"],
        hubLinks: [
          {
            id: "btn-repo",
            label: "GitHub Repository",
            url: "https://github.com/Crisutf/smart-travel-guide",
            icon: "github",
            variant: "primary",
          },
          {
            id: "btn-demo",
            label: "Live Demo",
            url: "https://guide.cristianarando.dev",
            icon: "globe",
            variant: "secondary",
          },
        ],
      });

      const pageRes = await handleSlugGet(
        new Request("https://cristianarando.dev/smart-travel-guide", {
          headers: { "user-agent": "Mozilla/5.0 Chrome/135.0" },
        }),
        "smart-travel-guide",
        resolutionService,
      );

      expect(pageRes.status).toBe(200);
      const html = await pageRes.text();
      expect(html).toContain("Smart Travel Guide");
      expect(html).toContain("Full-stack platform with interactive maps.");
      expect(html).not.toContain("#nextjs");
      expect(html).toContain("GitHub Repository");
      expect(html).toContain("Live Demo");

      await linkService.updateLink(hub.id, {
        hubAppearance: { sectionVisibility: { tags: true } },
      });
      const optInTagsRes = await handleSlugGet(
        new Request("https://cristianarando.dev/smart-travel-guide", {
          headers: { "user-agent": "Mozilla/5.0 Chrome/135.0" },
        }),
        "smart-travel-guide",
        resolutionService,
      );
      expect(await optInTagsRes.text()).toContain("#nextjs");

      // Simulate click on the "btn-demo" button
      const clickRes = await handleHubSubLinkClickPost(
        new Request(
          "https://cristianarando.dev/api/v1/slug/smart-travel-guide/hub-click",
          {
            method: "POST",
            headers: {
              "content-type": "application/json",
              "user-agent": "Mozilla/5.0 Chrome/135.0",
            },
            body: JSON.stringify({ subLinkId: "btn-demo" }),
          },
        ),
        "smart-travel-guide",
        { db, resolution: resolutionService },
      );

      expect(clickRes.status).toBe(200);

      const events = await db
        .select()
        .from(schema.clickEvents)
        .where(eq(schema.clickEvents.linkId, hub.id));
      expect(events.some((e) => e.subLinkId === "btn-demo")).toBe(true);
    } finally {
      client.close();
    }
  });

  it("renders editorial showcase GET /kerr with cover before h1, XSS escaping, image gallery, conditional cover click tracking, and PIN redaction", async () => {
    const { client, db, linkService, resolutionService } = await setupEnv();
    try {
      const kerr = await linkService.createLink({
        slug: "kerr",
        type: "HUB",
        title: "Kerr Spacetime Workstation",
        description: "Interactive exploration of rotating black holes.",
        category: "project",
        isPublic: true,
        tags: ["general-relativity", "webgl"],
        hubAppearance: {
          coverImageUrl: "/covers/kerr-spacetime-workstation.webp",
          coverAlt: 'Accretion <script>alert("xss")</script> horizon',
          coverTargetUrl:
            "https://cristianarando.github.io/kerr-spacetime-workstation/",
          eyebrow: 'SCIENTIFIC COMPUTING <img src="x" onerror="alert(1)">',
          coverFit: "cover",
          coverAspectRatio: "16:9",
          layout: "showcase",
        },
        hubLinks: [
          {
            id: "demo",
            kind: "button",
            label: "Launch Interactive Simulation",
            url: "https://cristianarando.github.io/kerr-spacetime-workstation/",
            icon: "play",
            variant: "primary",
          },
          {
            id: "source",
            kind: "github-repo",
            label: "cristianarando/kerr-spacetime-workstation",
            url: "https://github.com/cristianarando/kerr-spacetime-workstation",
            icon: "github",
            variant: "outline",
          },
          {
            id: "img-static",
            kind: "image",
            label: "Static Frame",
            imageUrl: "/covers/fluenttube-dictation.webp",
            imageAlt: "Dictation view",
            caption: 'Frame <b>caption</b> "safe"',
          },
          {
            id: "img-linked",
            kind: "image",
            label: "Linked Frame",
            imageUrl: "/covers/fluenttube-speaking.webp",
            imageAlt: "Speaking view",
            url: "https://cristianarando.dev/en/projects/fluenttube/",
          },
        ],
      });

      const res = await handleSlugGet(
        new Request("https://links.cristianarando.dev/kerr", {
          headers: { "user-agent": "Mozilla/5.0 Chrome/135.0" },
        }),
        "kerr",
        resolutionService,
      );
      expect(res.status).toBe(200);
      const html = await res.text();

      // Cover <img> is present BEFORE <h1>, without overlaid title text
      const coverPos = html.indexOf("/covers/kerr-spacetime-workstation.webp");
      const h1Pos = html.indexOf("<h1>");
      expect(coverPos).toBeGreaterThan(-1);
      expect(h1Pos).toBeGreaterThan(coverPos);

      // Custom eyebrow replaces generic badge; raw HTML is escaped
      expect(html).not.toContain("Project · HUB");
      expect(html).toContain(
        "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;",
      );
      expect(html).not.toContain('onerror="alert(1)"');
      // Inline image blocks render in place directly; opt-in Gallery section is omitted unless enabled
      expect(html).toContain('class="img-gallery-grid"');
      expect(html).not.toContain('id="hub-gallery-heading"');
      expect(html).toContain("Launch Interactive Simulation");
      expect(html).toContain("kerr-spacetime-workstation");
      expect(html).toContain("max-width:400px");

      await linkService.updateLink(kerr.id, {
        hubAppearance: {
          coverImageUrl: "/covers/kerr-spacetime-workstation.webp",
          coverTargetUrl:
            "https://cristianarando.github.io/kerr-spacetime-workstation/",
          gallery: [
            {
              id: "opt-shot",
              imageUrl: "/covers/inside-link.webp",
              imageAlt: "Directory preview",
              label: "Directory Shot",
            },
          ],
          sectionVisibility: { gallery: true },
        },
      });
      const galleryOptInRes = await handleSlugGet(
        new Request("https://links.cristianarando.dev/kerr", {
          headers: { "user-agent": "Mozilla/5.0 Chrome/135.0" },
        }),
        "kerr",
        resolutionService,
      );
      const galleryOptInHtml = await galleryOptInRes.text();
      expect(galleryOptInHtml).toContain('class="img-gallery-grid"');
      expect(galleryOptInHtml).toContain('id="hub-gallery-heading"');
      expect(galleryOptInHtml).toContain(">Gallery<");

      // Image view did NOT generate a __cover__ sub-link event
      const initialEvents = await db
        .select()
        .from(schema.clickEvents)
        .where(eq(schema.clickEvents.linkId, kerr.id));
      expect(initialEvents.some((e) => e.subLinkId === "__cover__")).toBe(
        false,
      );

      // Static image block without URL cannot be clicked in telemetry
      const staticImgClickRes = await handleHubSubLinkClickPost(
        new Request(
          "https://links.cristianarando.dev/api/v1/slug/kerr/hub-click",
          {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ subLinkId: "img-static" }),
          },
        ),
        "kerr",
        { db, resolution: resolutionService },
      );
      expect(staticImgClickRes.status).toBe(400);

      // Linked image block & clickable __cover__ record valid subLinkIds
      const linkedImgClickRes = await handleHubSubLinkClickPost(
        new Request(
          "https://links.cristianarando.dev/api/v1/slug/kerr/hub-click",
          {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ subLinkId: "img-linked" }),
          },
        ),
        "kerr",
        { db, resolution: resolutionService },
      );
      expect(linkedImgClickRes.status).toBe(200);

      const coverClickRes = await handleHubSubLinkClickPost(
        new Request(
          "https://links.cristianarando.dev/api/v1/slug/kerr/hub-click",
          {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ subLinkId: "__cover__" }),
          },
        ),
        "kerr",
        { db, resolution: resolutionService },
      );
      expect(coverClickRes.status).toBe(200);

      // Non-interactive cover rejects __cover__ click tracking
      await linkService.updateLink(kerr.id, {
        hubAppearance: {
          coverImageUrl: "/covers/kerr-spacetime-workstation.webp",
          coverTargetUrl: null,
        },
      });
      const disabledCoverClick = await handleHubSubLinkClickPost(
        new Request(
          "https://links.cristianarando.dev/api/v1/slug/kerr/hub-click",
          {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ subLinkId: "__cover__" }),
          },
        ),
        "kerr",
        { db, resolution: resolutionService },
      );
      expect(disabledCoverClick.status).toBe(400);

      // PIN-protected HUB never exposes cover before PIN unlock
      await linkService.createLink({
        slug: "locked-visual-hub",
        type: "HUB",
        title: "Secret Hardware Lab",
        pin: "5678",
        hubAppearance: {
          coverImageUrl: "/covers/crowdsafe-physics.webp",
          coverAlt: "Hidden cover",
        },
        hubLinks: [
          {
            id: "doc",
            kind: "button",
            label: "Internal Doc",
            url: "https://example.com/doc",
            icon: "lock",
            variant: "primary",
          },
        ],
      });
      const lockedRes = await handleSlugGet(
        new Request("https://links.cristianarando.dev/locked-visual-hub", {
          headers: { "user-agent": "Mozilla/5.0 Chrome/135.0" },
        }),
        "locked-visual-hub",
        resolutionService,
      );
      const lockedHtml = await lockedRes.text();
      expect(lockedHtml).not.toContain("/covers/crowdsafe-physics.webp");
    } finally {
      client.close();
    }
  });

  it("renders compact neutral shortlink card by default and unlocks opt-in sections when sectionVisibility enables them", async () => {
    const { client, linkService, resolutionService } = await setupEnv();
    try {
      const hub = await linkService.createLink({
        slug: "onelink-pilot-test",
        type: "HUB",
        title: "OneLink Architecture",
        description: "Multi-tenant link platform with distributed telemetry.",
        category: "project",
        isPublic: true,
        theme: null,
        hubAppearance: {
          heroArtwork: "onelink-architecture",
          eyebrow: "MULTI-TENANT SAAS",
          coverTargetUrl: "https://onelink-saas.vercel.app/",
          techStack: [
            {
              name: "Next.js & <script>Edge</script>",
              role: "Sub-millisecond SSR & ISR",
              icon: "zap",
            },
            {
              name: "TimescaleDB",
              role: "Time-series click telemetry",
              icon: "database",
            },
          ],
          gallery: [
            {
              id: "g1",
              imageUrl: "/covers/onelink-saas.webp",
              imageAlt: "OneLink landing overview",
              label: "Landing Page",
              caption: "Primary creator storefront",
              fit: "cover",
            },
            {
              id: "g2",
              imageUrl: "/covers/inside-link.webp",
              imageAlt: "InsideLink comparison view",
              label: "Directory View",
              fit: "cover",
            },
          ],
        },
        tags: ["saas", "hidden-tag"],
        hubLinks: [
          {
            id: "demo",
            kind: "button",
            label: "Explore Live Platform",
            url: "https://onelink-saas.vercel.app/",
            icon: "external-link",
            variant: "primary",
          },
          {
            id: "source",
            kind: "github-repo",
            label: "Source code",
            url: "https://github.com/cristianarando/onelink-saas",
            icon: "github",
            variant: "outline",
          },
          {
            id: "overview",
            kind: "callout",
            label: "Engineering focus",
            sublabel: "Hidden in default compact card mode",
            icon: "sparkles",
            variant: "secondary",
          },
        ],
      });

      const compactRes = await handleSlugGet(
        new Request("https://links.cristianarando.dev/onelink-pilot-test", {
          headers: { "user-agent": "Mozilla/5.0 Chrome/135.0" },
        }),
        "onelink-pilot-test",
        resolutionService,
      );
      expect(compactRes.status).toBe(200);
      const compactHtml = await compactRes.text();

      expect(compactHtml).toContain("--il-btn-primary:#f4f4f5");
      expect(compactHtml).toContain("MULTI-TENANT SAAS");
      expect(compactHtml).toContain("Explore Live Platform");
      expect(compactHtml).toContain(">Source code<");
      expect(compactHtml).not.toContain('class="tech-grid"');
      expect(compactHtml).not.toContain('<dialog class="hub-lightbox"');
      expect(compactHtml).not.toContain("#hidden-tag");
      expect(compactHtml).toContain("Hidden in default compact card mode");

      // Opting into optional sections + custom theme renders them on demand
      await linkService.updateLink(hub.id, {
        theme: { preset: "midnight-cyan" },
        hubAppearance: {
          heroArtwork: "onelink-architecture",
          eyebrow: "MULTI-TENANT SAAS",
          coverTargetUrl: "https://onelink-saas.vercel.app/",
          techStack: [
            {
              name: "Next.js & <script>Edge</script>",
              role: "Sub-millisecond SSR & ISR",
              icon: "zap",
            },
            {
              name: "TimescaleDB",
              role: "Time-series click telemetry",
              icon: "database",
            },
          ],
          gallery: [
            {
              id: "g1",
              imageUrl: "/covers/onelink-saas.webp",
              imageAlt: "OneLink landing overview",
              label: "Landing Page",
              caption: "Primary creator storefront",
              fit: "cover",
            },
          ],
          sectionVisibility: {
            techStack: true,
            gallery: true,
            tags: true,
          },
        },
      });

      const optedInRes = await handleSlugGet(
        new Request("https://links.cristianarando.dev/onelink-pilot-test", {
          headers: { "user-agent": "Mozilla/5.0 Chrome/135.0" },
        }),
        "onelink-pilot-test",
        resolutionService,
      );
      const optedInHtml = await optedInRes.text();

      expect(optedInHtml).toContain("--il-btn-primary:#06b6d4");
      expect(optedInHtml).toContain("&lt;script&gt;Edge&lt;/script&gt;");
      expect(optedInHtml).toContain("Time-series click telemetry");
      expect(optedInHtml).toContain("data-hub-lightbox");
      expect(optedInHtml).toContain("#hidden-tag");
      expect(optedInHtml).toContain("Hidden in default compact card mode");
    } finally {
      client.close();
    }
  });

  it("preserves exact mixed block order, renders direct Spotify iframes, real Spotify SVG icon, callout tones, and custom section headings", async () => {
    const { client, linkService } = await setupEnv();
    try {
      const spotifySvg = renderHubIconSvg("spotify");
      const headphonesSvg = renderHubIconSvg("headphones");
      expect(spotifySvg).not.toBe(headphonesSvg);
      expect(spotifySvg).toContain("M12 0C5.4 0");

      const hub = await linkService.createLink({
        slug: "ordered-music-hub",
        type: "HUB",
        title: "Ordered Music & Links",
        hubAppearance: {
          techStackTitle: "Key Credits <script>x</script>",
          galleryTitle: "Photo Highlights & More",
          techStack: [
            { name: "Producer", role: "Mixing & mastering", icon: "spotify" },
          ],
          gallery: [
            {
              id: "g-cover",
              imageUrl: "/covers/my-portfolio.webp",
              imageAlt: "Cover artwork",
              label: "Session photo",
            },
          ],
          sectionVisibility: {
            techStack: true,
            gallery: true,
          },
        },
        hubLinks: [
          {
            id: "sp-track",
            kind: "spotify",
            label: "Featured Track",
            sublabel: "Play directly without double-clicking",
            url: "https://open.spotify.com/embed/track/15KjgKM4Vq02gBUud4fbXW?utm_source=generator&theme=0&si=3e1e0cd610fe46da",
            icon: "spotify",
            variant: "secondary",
          },
          {
            id: "btn-main",
            kind: "button",
            label: "Visit Site",
            url: "https://cristianarando.dev/en/",
            icon: "external-link",
            variant: "primary",
          },
          {
            id: "note-tip",
            kind: "callout",
            label: "Release Note",
            sublabel: "Available on all streaming platforms.",
            icon: "sparkles",
            variant: "secondary",
            calloutTone: "tip",
          },
          {
            id: "gh-repo",
            kind: "github-repo",
            label: "Audio Tools Repo",
            url: "https://github.com/cristianarando/inside-link",
            icon: "github",
            variant: "outline",
          },
          {
            id: "inline-img",
            kind: "image",
            label: "Studio Desk",
            imageUrl: "/covers/inside-link.webp",
            imageAlt: "Studio desk preview",
          },
          {
            id: "code-cli",
            kind: "code",
            label: "Install",
            codeLanguage: "bash",
            codeText: "pnpm dev",
            icon: "terminal",
            variant: "secondary",
          },
          {
            id: "sp-playlist",
            kind: "spotify",
            label: "Curated Playlist",
            url: "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M",
            icon: "spotify",
            variant: "secondary",
          },
          {
            id: "note-warn",
            kind: "callout",
            label: "Notice",
            sublabel: "Explicit lyrics warning.",
            icon: "alert-triangle",
            variant: "secondary",
            calloutTone: "warning",
          },
        ],
      });

      for (const previewMode of [true, false]) {
        const html = renderHubDocumentHtml(hub, { previewMode });

        // Direct Spotify iframe (no facade button) with exact heights
        expect(html).not.toContain('data-embed-kind="spotify"');
        expect(html).toContain(
          'src="https://open.spotify.com/embed/track/15KjgKM4Vq02gBUud4fbXW?utm_source=generator&amp;theme=0"',
        );
        expect(html).toContain('height="152"');
        expect(html).toContain('height="352"');
        expect(html).toContain("Play directly without double-clicking");

        // Respects custom github-repo label & variant + callout tones
        expect(html).toContain(">Audio Tools Repo<");
        expect(html).toContain('class="btn outline"');
        expect(html).toContain("callout-tip");
        expect(html).toContain("callout-warning");

        // Custom section headings escaped safely
        expect(html).toContain("Key Credits &lt;script&gt;x&lt;/script&gt;");
        expect(html).toContain("Photo Highlights &amp; More");

        // Exact block order preserved sequentially
        const idxSpotifyTrack = html.indexOf('data-sub-link-id="sp-track"');
        const idxButton = html.indexOf('data-sub-link-id="btn-main"');
        const idxCallout = html.indexOf('data-callout-id="note-tip"');
        const idxRepo = html.indexOf('data-sub-link-id="gh-repo"');
        const idxImage = html.indexOf("Studio Desk");
        const idxCode = html.indexOf('data-sub-link-id="code-cli"');
        const idxSpotifyPlaylist = html.indexOf(
          'data-sub-link-id="sp-playlist"',
        );
        const idxWarn = html.indexOf('data-callout-id="note-warn"');

        expect(idxSpotifyTrack).toBeGreaterThan(-1);
        expect(idxSpotifyTrack).toBeLessThan(idxButton);
        expect(idxButton).toBeLessThan(idxCallout);
        expect(idxCallout).toBeLessThan(idxRepo);
        expect(idxRepo).toBeLessThan(idxImage);
        expect(idxImage).toBeLessThan(idxCode);
        expect(idxCode).toBeLessThan(idxSpotifyPlaylist);
        expect(idxSpotifyPlaylist).toBeLessThan(idxWarn);
      }
    } finally {
      client.close();
    }
  });
});
