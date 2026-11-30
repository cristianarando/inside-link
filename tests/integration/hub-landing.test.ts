import { createClient } from "@libsql/client";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import path from "node:path";
import { describe, expect, it } from "vitest";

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
      expect(html).toContain("#nextjs");
      expect(html).toContain("GitHub Repository");
      expect(html).toContain("Live Demo");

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
      expect(html).toContain("img-gallery-grid");
      expect(html).toContain("Launch Interactive Simulation");
      expect(html).toContain("kerr-spacetime-workstation");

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

  it("renders preset hero artworks, split wide composition, tech stack cards, lightbox gallery, and respects sectionVisibility", async () => {
    const { client, linkService, resolutionService } = await setupEnv();
    try {
      await linkService.createLink({
        slug: "onelink-pilot-test",
        type: "HUB",
        title: "OneLink Architecture",
        description: "Multi-tenant link platform with distributed telemetry.",
        category: "project",
        isPublic: true,
        theme: { preset: "midnight-cyan" },
        hubAppearance: {
          layoutPreset: "saas-product",
          heroComposition: "split",
          heroArtwork: "onelink-architecture",
          eyebrow: "CREATOR SAAS / INFRASTRUCTURE",
          secondaryAccentHex: "#3b82f6",
          coverTargetUrl: "https://onelink-saas.vercel.app/",
          backgroundStyle: "aurora",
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
          sectionVisibility: {
            tags: false,
            gallery: true,
          },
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
            sublabel: "Should be superseded by structured tech cards",
            icon: "sparkles",
            variant: "secondary",
          },
        ],
      });

      const res = await handleSlugGet(
        new Request("https://links.cristianarando.dev/onelink-pilot-test", {
          headers: { "user-agent": "Mozilla/5.0 Chrome/135.0" },
        }),
        "onelink-pilot-test",
        resolutionService,
      );
      expect(res.status).toBe(200);
      const html = await res.text();

      expect(html).toContain('data-hub-preset="saas-product"');
      expect(html).toContain('data-hero-composition="split"');
      expect(html).toContain("is-split");
      expect(html).toContain("hero-chrome-bar");
      expect(html).toContain("LIVE ARCHITECTURE");
      expect(html).toContain("DISTRIBUTED TELEMETRY");
      expect(html).toContain("&lt;script&gt;Edge&lt;/script&gt;");
      expect(html).toContain("Time-series click telemetry");
      expect(html).not.toContain(
        "Should be superseded by structured tech cards",
      );
      expect(html).toContain("data-hub-lightbox");
      expect(html).toContain("data-lightbox-open");
      expect(html).not.toContain("#hidden-tag");
      expect(html).toContain("cristianarando");
      expect(html).toContain("onelink-saas");
      expect(html).not.toContain(">Source code<");
    } finally {
      client.close();
    }
  });
});
