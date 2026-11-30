import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import type { HubAppearance } from "@/lib/hub-appearance";
import type { LinkThemeOverride } from "@/lib/themes";
import {
  HubLinkItemSchema,
  type HubLinkItem,
} from "@/lib/validations/link.schema";
import * as schema from "../src/server/db/schema";
import { exportLinksBackupOp } from "../src/server/services/link-backup.ops";

if (fs.existsSync(".env")) {
  process.loadEnvFile?.(".env");
}

interface CuratedVisualPatch {
  slug: string;
  title?: string;
  description?: string;
  primaryCtaLabel?: string;
  theme: LinkThemeOverride;
  appearance: HubAppearance;
}

const CURATED_VISUAL_HUBS: readonly CuratedVisualPatch[] = [
  {
    slug: "kerr",
    title: "Kerr Spacetime Workstation",
    description:
      "An interactive exploration of rotating black holes, relativistic physics and numerical geodesics.",
    primaryCtaLabel: "Launch Interactive Simulation",
    theme: {
      preset: "obsidian-emerald",
      surfaceTone: "obsidian",
      glowIntensity: "subtle",
    },
    appearance: {
      layoutPreset: "cinematic",
      heroComposition: "conceptual",
      heroArtwork: "kerr-black-hole",
      coverImageUrl: "/covers/kerr-spacetime-workstation.webp",
      coverAlt:
        "Kerr Spacetime Workstation WebGL simulation showing a rotating black hole accretion disk and geodesic telemetry",
      coverTargetUrl:
        "https://cristianarando.github.io/kerr-spacetime-workstation/",
      eyebrow: "SCIENTIFIC COMPUTING / NUMERICAL RELATIVITY",
      coverFit: "cover",
      coverAspectRatio: "16:9",
      secondaryAccentHex: "#f59e0b",
      backgroundStyle: "aurora",
      overlayGradient: "bottom-fade",
      heroAnimated: true,
      layout: "showcase",
      techStack: [
        {
          name: "WebGL 2.0 & GLSL",
          role: "Real-time relativistic ray-marching shaders",
          icon: "zap",
        },
        {
          name: "Three.js r160",
          role: "Interactive 3D spacetime camera & geometry",
          icon: "layers",
        },
        {
          name: "RK4 Integrator",
          role: "4th-order timelike & null geodesic solver",
          icon: "activity",
        },
        {
          name: "Boyer-Lindquist",
          role: "Exact Kerr metric tensor g_μν evaluation",
          icon: "cpu",
        },
      ],
      gallery: [
        {
          id: "kerr-ui",
          imageUrl: "/covers/kerr-spacetime-workstation.webp",
          imageAlt:
            "Kerr Spacetime Workstation WebGL simulation and covariant tensor telemetry",
          label: "Interactive Workstation Viewport",
          caption:
            "Real-time metric tensor diagnostics, photon sphere rings, and effective potential plots.",
          fit: "cover",
          aspectRatio: "16:9",
        },
      ],
    },
  },
  {
    slug: "crowdsafe",
    primaryCtaLabel: "Explore Simulation Case Study",
    theme: {
      preset: "laboratory-teal",
      surfaceTone: "obsidian",
      glowIntensity: "subtle",
    },
    appearance: {
      layoutPreset: "scientific-research",
      heroComposition: "conceptual",
      heroArtwork: "crowdsafe-evacuation",
      coverImageUrl: "/covers/crowdsafe-physics.webp",
      coverAlt:
        "CrowdSafe Physics pedestrian evacuation simulation canvas and live telemetry panel",
      coverTargetUrl:
        "https://cristianarando.dev/en/projects/crowdsafe-physics/",
      eyebrow: "PEDESTRIAN DYNAMICS / SCIENTIFIC SIMULATION",
      coverFit: "cover",
      coverAspectRatio: "16:9",
      secondaryAccentHex: "#f59e0b",
      backgroundStyle: "grid",
      overlayGradient: "subtle",
      heroAnimated: true,
      layout: "showcase",
      techStack: [
        {
          name: "Python",
          role: "Numerical computation & scientific experiments",
          icon: "terminal",
        },
        {
          name: "FastAPI",
          role: "Simulation lifecycle & API architecture",
          icon: "server",
        },
        {
          name: "NumPy",
          role: "Helbing-Farkas-Vicsek social-force math",
          icon: "cpu",
        },
        {
          name: "WebSockets",
          role: "Real-time crowd telemetry & frame streaming",
          icon: "radio",
        },
      ],
      gallery: [
        {
          id: "crowdsafe-ui",
          imageUrl: "/covers/crowdsafe-physics.webp",
          imageAlt:
            "CrowdSafe Physics studio showing scenario geometry and live pressure metrics",
          label: "Evacuation Simulation Studio",
          caption:
            "Scenario editor, agent social-force solver, and bottleneck pressure telemetry.",
          fit: "cover",
          aspectRatio: "16:9",
        },
      ],
    },
  },
  {
    slug: "onelink",
    primaryCtaLabel: "Explore Live Platform",
    theme: {
      preset: "midnight-cyan",
      surfaceTone: "obsidian",
      glowIntensity: "subtle",
    },
    appearance: {
      layoutPreset: "saas-product",
      heroComposition: "split",
      heroArtwork: "onelink-architecture",
      coverImageUrl: "/covers/onelink-saas.webp",
      coverAlt:
        "OneLink SaaS creator link-in-bio platform landing and live studio interface",
      coverTargetUrl: "https://onelink-saas.vercel.app/",
      eyebrow: "CREATOR ARCHITECTURE / MULTI-TENANT SAAS",
      coverFit: "cover",
      coverAspectRatio: "16:9",
      secondaryAccentHex: "#3b82f6",
      backgroundStyle: "aurora",
      overlayGradient: "subtle",
      heroAnimated: true,
      layout: "showcase",
      techStack: [
        {
          name: "Next.js & Turborepo",
          role: "Sub-millisecond ISR vanity profiles",
          icon: "layers",
        },
        {
          name: "NestJS SWC",
          role: "Clean hexagonal backend & OpenAPI contracts",
          icon: "server",
        },
        {
          name: "TimescaleDB & Postgres",
          role: "Relational core with hypertable click rollups",
          icon: "database",
        },
        {
          name: "Redis & BullMQ",
          role: "Cache-aside lookups & async telemetry queues",
          icon: "zap",
        },
      ],
      gallery: [
        {
          id: "onelink-ui",
          imageUrl: "/covers/onelink-saas.webp",
          imageAlt: "OneLink SaaS creator link-in-bio platform overview",
          label: "Multi-Tenant Creator Platform",
          caption:
            "Public creator hub experience backed by asynchronous telemetry and RBAC controls.",
          fit: "cover",
          aspectRatio: "16:9",
        },
      ],
    },
  },
  {
    slug: "fluenttube",
    primaryCtaLabel: "View Engineering Case Study",
    theme: {
      preset: "cosmic-violet",
      surfaceTone: "obsidian",
      glowIntensity: "subtle",
    },
    appearance: {
      layoutPreset: "cinematic",
      heroComposition: "conceptual",
      heroArtwork: "fluenttube-waveform",
      coverImageUrl: "/covers/fluenttube.webp",
      coverAlt:
        "FluentTube AI local-first video library interface for sentence-by-sentence English practice",
      coverTargetUrl: "https://cristianarando.dev/en/projects/fluenttube/",
      eyebrow: "LOCAL-FIRST AI / AUDIO & SPEECH SYSTEMS",
      coverFit: "contain",
      coverAspectRatio: "16:9",
      backgroundStyle: "aurora",
      overlayGradient: "bottom-fade",
      heroAnimated: true,
      layout: "showcase",
      techStack: [
        {
          name: "Faster-Whisper",
          role: "Checkpointed local video-to-sentence ASR",
          icon: "headphones",
        },
        {
          name: "FastAPI & SQLite WAL",
          role: "Bounded import queue & progress persistence",
          icon: "database",
        },
        {
          name: "React & Zustand",
          role: "Listen, write & shadow practice studio",
          icon: "layers",
        },
        {
          name: "FFmpeg & British IPA",
          role: "Audio extraction & 67k-spelling offline lexicon",
          icon: "code-2",
        },
      ],
      gallery: [
        {
          id: "fluenttube-overview",
          imageUrl: "/covers/fluenttube.webp",
          imageAlt:
            "FluentTube personal local video library with progress filters",
          label: "Local Video Library",
          caption:
            "Offline-first media workspace with resume checkpoints and sentence counts.",
          fit: "contain",
          aspectRatio: "16:9",
        },
        {
          id: "dictation-preview",
          imageUrl: "/covers/fluenttube-dictation.webp",
          imageAlt:
            "FluentTube sentence dictation practice screen with word-level feedback",
          label: "Sentence Dictation Workspace",
          caption:
            "Interactive word-by-word checking with hints and contraction support.",
          fit: "cover",
          aspectRatio: "16:9",
        },
        {
          id: "speaking-preview",
          imageUrl: "/covers/fluenttube-speaking.webp",
          imageAlt:
            "FluentTube speaking practice studio with IPA phonetic guide",
          label: "Shadowing & Phonetics Studio",
          caption:
            "British IPA sentence reference paired with local voice recording playback.",
          fit: "cover",
          aspectRatio: "16:9",
        },
      ],
    },
  },
  {
    slug: "inside-link",
    primaryCtaLabel: "Open Public Directory",
    theme: {
      preset: "obsidian-emerald",
      surfaceTone: "obsidian",
      glowIntensity: "subtle",
    },
    appearance: {
      layoutPreset: "developer-infrastructure",
      heroComposition: "conceptual",
      heroArtwork: "insidelink-network",
      coverImageUrl: "/covers/inside-link.webp",
      coverAlt:
        "InsideLink Obsidian public directory showcasing categorized engineering projects and links",
      coverTargetUrl: "https://links.cristianarando.dev/",
      eyebrow: "EDGE ROUTING / PERSONAL INFRASTRUCTURE",
      coverFit: "cover",
      coverAspectRatio: "16:9",
      backgroundStyle: "dots",
      overlayGradient: "subtle",
      heroAnimated: true,
      layout: "showcase",
      techStack: [
        {
          name: "Next.js 16 App Router",
          role: "Edge slug resolution & after() non-blocking metrics",
          icon: "zap",
        },
        {
          name: "Turso & Drizzle ORM",
          role: "Distributed libSQL storage & single-roundtrip analytics",
          icon: "database",
        },
        {
          name: "Better-Auth & scrypt",
          role: "Fail-closed single-owner security & PIN vaults",
          icon: "shield-check",
        },
        {
          name: "Smart Conditional Routing",
          role: "Country, language, device & schedule dispatch",
          icon: "globe",
        },
      ],
      gallery: [
        {
          id: "inside-link-ui",
          imageUrl: "/covers/inside-link.webp",
          imageAlt:
            "InsideLink public Bento directory showing curated categories and projects",
          label: "Public Infrastructure Directory",
          caption:
            "Single-owner Bento & Grouped directory with category filters and Rich HUB routing.",
          fit: "cover",
          aspectRatio: "16:9",
        },
      ],
    },
  },
  {
    slug: "reservations",
    primaryCtaLabel: "Explore Reservation System",
    theme: {
      preset: "sky-architect",
      surfaceTone: "obsidian",
      glowIntensity: "subtle",
    },
    appearance: {
      layoutPreset: "saas-product",
      heroComposition: "conceptual",
      heroArtwork: "reservations-timeline",
      coverImageUrl: "/covers/reservation-microsystem.webp",
      coverAlt:
        "Reservation Microsystem booking interface for dental clinic appointments and services",
      coverTargetUrl: "https://citas.cristianarando.dev/",
      eyebrow: "SYSTEM ARCHITECTURE / SCHEDULING WORKFLOWS",
      coverFit: "cover",
      coverAspectRatio: "16:9",
      backgroundStyle: "grid",
      overlayGradient: "subtle",
      heroAnimated: true,
      layout: "showcase",
      techStack: [
        {
          name: "Next.js & React 19",
          role: "4-step booking wizard, QR pass & .ics calendar export",
          icon: "calendar",
        },
        {
          name: "Prisma & SQLite WAL",
          role: "BEGIN IMMEDIATE locks & IANA conflict prevention",
          icon: "database",
        },
        {
          name: "Native Web Push",
          role: "Zero-dependency RFC 8292 VAPID reminders (24h/2h)",
          icon: "radio",
        },
        {
          name: "Role-Scoped SSE",
          role: "Real-time live schedule updates without PII leaks",
          icon: "shield-check",
        },
      ],
      gallery: [
        {
          id: "reservations-ui",
          imageUrl: "/covers/reservation-microsystem.webp",
          imageAlt:
            "Reservation Microsystem customer scheduling workflow screen",
          label: "Customer Booking Workflow",
          caption:
            "Live slot selection, auto-assigned provider availability, and instant confirmation.",
          fit: "cover",
          aspectRatio: "16:9",
        },
      ],
    },
  },
  {
    slug: "my-portfolio",
    primaryCtaLabel: "Explore Portfolio",
    theme: {
      preset: "cosmic-indigo",
      surfaceTone: "obsidian",
      glowIntensity: "subtle",
    },
    appearance: {
      layoutPreset: "editorial",
      heroComposition: "conceptual",
      heroArtwork: "portfolio-constellation",
      coverImageUrl: "/covers/my-portfolio.webp",
      coverAlt:
        "Cristian Arando multilingual Astro digital portfolio hero interface",
      coverTargetUrl: "https://cristianarando.dev/en/",
      eyebrow: "DIGITAL IDENTITY / ASTRO & MULTILINGUAL",
      coverFit: "cover",
      coverAspectRatio: "16:9",
      backgroundStyle: "contour",
      overlayGradient: "vignette",
      heroAnimated: true,
      layout: "showcase",
      techStack: [
        {
          name: "Astro Islands",
          role: "Zero-bloat static architecture for deep technical content",
          icon: "sparkles",
        },
        {
          name: "TypeScript & MDX",
          role: "Strictly typed case studies, bookshelf & essays",
          icon: "code-2",
        },
        {
          name: "5-Locale i18n",
          role: "Synchronized EN · ES · DE · RU · JA navigation",
          icon: "globe",
        },
        {
          name: "Structured Metadata",
          role: "Canonical graph, RSS feeds & CI validation",
          icon: "layers",
        },
      ],
      gallery: [
        {
          id: "portfolio-ui",
          imageUrl: "/covers/my-portfolio.webp",
          imageAlt:
            "Cristian Arando Astro portfolio home screen with interactive identity graph",
          label: "Portfolio Home & Writing Index",
          caption:
            "Canonical hub for architectural case studies, reading paths, and engineering essays.",
          fit: "cover",
          aspectRatio: "16:9",
        },
      ],
    },
  },
  {
    slug: "research",
    theme: {
      preset: "arctic-mono",
      surfaceTone: "obsidian",
      glowIntensity: "subtle",
    },
    appearance: {
      layoutPreset: "scientific-research",
      heroComposition: "conceptual",
      heroArtwork: "research-lattice",
      eyebrow: "ACADEMIC RESEARCH · INFORMATION SECURITY",
      coverTargetUrl: "https://cristianarando.dev/en/blog/my-final-project/",
      backgroundStyle: "grid",
      overlayGradient: "subtle",
      layout: "showcase",
      techStack: [
        {
          name: "OWASP Methodologies",
          role: "Structured Web & API vulnerability assessment",
          icon: "shield-check",
        },
        {
          name: "Access & Auth Auditing",
          role: "Systematic authorization & input validation review",
          icon: "lock",
        },
        {
          name: "Institutional Reporting",
          role: "Authorized 2024 academic security evaluation scope",
          icon: "file-text",
        },
      ],
    },
  },
];

function parseArgFlag(name: string): boolean {
  return process.argv.includes(name);
}

function parseArgValue(prefix: string): string | null {
  const found = process.argv.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : null;
}

function safeParseBlocks(raw: string | null): HubLinkItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => HubLinkItemSchema.safeParse(item))
      .filter((r) => r.success)
      .map((r) => r.data);
  } catch {
    return [];
  }
}

async function main() {
  const apply = parseArgFlag("--apply");
  const backupOutArg = parseArgValue("--backup-out=");
  const url = process.env.TURSO_DATABASE_URL || "file:local.db";
  const authToken = process.env.TURSO_AUTH_TOKEN || undefined;

  console.log(`Mode: ${apply ? "APPLY CHANGES" : "DRY-RUN PREVIEW"}`);
  console.log(
    `Target DB: ${url.startsWith("libsql://") ? "remote libSQL" : url}`,
  );

  const client = createClient({ url, authToken });
  await client.execute("PRAGMA foreign_keys = ON;");
  const db = drizzle(client, { schema });

  const targetSlugs = CURATED_VISUAL_HUBS.map((h) => h.slug);
  const existingRows = await db
    .select()
    .from(schema.links)
    .where(inArray(schema.links.slug, targetSlugs));
  const rowBySlug = new Map(existingRows.map((r) => [r.slug, r]));

  if (apply) {
    const backup = await exportLinksBackupOp(db);
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const backupPath =
      backupOutArg ||
      path.resolve(process.cwd(), "backups", `pre-visual-hubs-${stamp}.json`);
    fs.mkdirSync(path.dirname(backupPath), { recursive: true });
    fs.writeFileSync(backupPath, JSON.stringify(backup, null, 2), "utf8");
    console.log(
      `Saved pre-rollout JSON backup (${backup.count} links) -> ${backupPath}`,
    );
  }

  let plannedCount = 0;
  let updatedCount = 0;

  for (const patch of CURATED_VISUAL_HUBS) {
    const row = rowBySlug.get(patch.slug);
    if (!row) {
      console.log(`- [SKIP] /${patch.slug}: not found in links table`);
      continue;
    }
    if (row.type !== "HUB") {
      console.log(`- [SKIP] /${patch.slug}: type is ${row.type}, expected HUB`);
      continue;
    }

    const currentBlocks = safeParseBlocks(row.hubLinksJson);
    const nextBlocks: HubLinkItem[] = currentBlocks.map((block, index) => {
      if (
        index === 0 &&
        (block.kind ?? "button") === "button" &&
        patch.primaryCtaLabel
      ) {
        return { ...block, label: patch.primaryCtaLabel, variant: "primary" };
      }
      if (block.id === "case-study" && (block.kind ?? "button") === "button") {
        return { ...block, variant: "outline" };
      }
      return block;
    });

    const nextAppearance = {
      ...patch.appearance,
    };

    plannedCount++;
    console.log(
      `- [${apply ? "UPDATE" : "PLAN"}] /${patch.slug} (id=${row.id}, clicks=${row.clicksCount}): preset=${nextAppearance.layoutPreset}, artwork=${nextAppearance.heroArtwork ?? "none"}, theme=${patch.theme.preset}, tech=${nextAppearance.techStack?.length ?? 0}, gallery=${nextAppearance.gallery?.length ?? 0}`,
    );

    if (apply) {
      await db
        .update(schema.links)
        .set({
          title: patch.title ?? row.title,
          description: patch.description ?? row.description,
          themeJson: JSON.stringify(patch.theme),
          hubAppearanceJson: JSON.stringify(nextAppearance),
          hubLinksJson: JSON.stringify(nextBlocks),
          updatedAt: new Date(),
        })
        .where(eq(schema.links.id, row.id));
      updatedCount++;
    }
  }

  console.log(
    apply
      ? `Done. Updated ${updatedCount} curated visual HUBs cleanly (IDs, PINs, clicks, and OG config preserved).`
      : `Dry-run complete (${plannedCount} HUBs ready). Re-run with --apply to commit selective updates.`,
  );
  client.close();
}

main().catch((err) => {
  console.error("Failed to run curated visual HUBs updater:", err);
  process.exit(1);
});
