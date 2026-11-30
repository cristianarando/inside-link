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
  primaryCtaLabel: string;
  theme: LinkThemeOverride;
  appearance: HubAppearance;
  appendImageBlocks?: HubLinkItem[];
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
      coverImageUrl: "/covers/kerr-spacetime-workstation.webp",
      coverAlt:
        "Kerr Spacetime Workstation WebGL simulation showing a rotating black hole accretion disk and geodesic telemetry",
      coverTargetUrl:
        "https://cristianarando.github.io/kerr-spacetime-workstation/",
      eyebrow: "SCIENTIFIC COMPUTING / NUMERICAL RELATIVITY",
      coverFit: "cover",
      coverAspectRatio: "16:9",
      layout: "showcase",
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
      coverImageUrl: "/covers/onelink-saas.webp",
      coverAlt:
        "OneLink SaaS creator link-in-bio platform landing and live studio interface",
      coverTargetUrl: "https://onelink-saas.vercel.app/",
      eyebrow: "CREATOR ARCHITECTURE / MULTI-TENANT SAAS",
      coverFit: "cover",
      coverAspectRatio: "16:9",
      layout: "showcase",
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
      coverImageUrl: "/covers/fluenttube.webp",
      coverAlt:
        "FluentTube AI local-first video library interface for sentence-by-sentence English practice",
      coverTargetUrl: "https://cristianarando.dev/en/projects/fluenttube/",
      eyebrow: "LOCAL-FIRST AI / AUDIO & SPEECH SYSTEMS",
      coverFit: "contain",
      coverAspectRatio: "16:9",
      layout: "showcase",
    },
    appendImageBlocks: [
      {
        id: "dictation-preview",
        kind: "image",
        label: "Sentence Dictation Workspace",
        imageUrl: "/covers/fluenttube-dictation.webp",
        imageAlt:
          "FluentTube sentence dictation practice screen with word-level feedback",
        caption: "Interactive sentence dictation & hints",
        imageFit: "cover",
        icon: "image",
        variant: "outline",
      },
      {
        id: "speaking-preview",
        kind: "image",
        label: "Shadowing & Phonetics Studio",
        imageUrl: "/covers/fluenttube-speaking.webp",
        imageAlt: "FluentTube speaking practice studio with IPA phonetic guide",
        caption: "Shadowing workspace & IPA phonetic comparison",
        imageFit: "cover",
        icon: "image",
        variant: "outline",
      },
    ],
  },
  {
    slug: "crowdsafe",
    primaryCtaLabel: "Explore Simulation Case Study",
    theme: {
      preset: "solar-amber",
      surfaceTone: "obsidian",
      glowIntensity: "subtle",
    },
    appearance: {
      coverImageUrl: "/covers/crowdsafe-physics.webp",
      coverAlt:
        "CrowdSafe Physics pedestrian evacuation simulation canvas and live telemetry panel",
      coverTargetUrl:
        "https://cristianarando.dev/en/projects/crowdsafe-physics/",
      eyebrow: "PEDESTRIAN DYNAMICS / SCIENTIFIC SIMULATION",
      coverFit: "contain",
      coverAspectRatio: "16:9",
      layout: "showcase",
    },
  },
  {
    slug: "reservations",
    primaryCtaLabel: "Explore Reservation System",
    theme: {
      preset: "obsidian-emerald",
      surfaceTone: "obsidian",
      glowIntensity: "subtle",
    },
    appearance: {
      coverImageUrl: "/covers/reservation-microsystem.webp",
      coverAlt:
        "Reservation Microsystem booking interface for dental clinic appointments and services",
      coverTargetUrl: "https://citas.cristianarando.dev/",
      eyebrow: "SYSTEM ARCHITECTURE / SCHEDULING WORKFLOWS",
      coverFit: "contain",
      coverAspectRatio: "16:9",
      layout: "showcase",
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
      coverImageUrl: "/covers/inside-link.webp",
      coverAlt:
        "InsideLink Obsidian public directory showcasing categorized engineering projects and links",
      coverTargetUrl: "https://links.cristianarando.dev/",
      eyebrow: "EDGE ROUTING / LINK ARCHITECTURE",
      coverFit: "cover",
      coverAspectRatio: "16:9",
      layout: "showcase",
    },
  },
  {
    slug: "my-portfolio",
    primaryCtaLabel: "Explore Portfolio",
    theme: {
      preset: "arctic-mono",
      surfaceTone: "obsidian",
      glowIntensity: "subtle",
    },
    appearance: {
      coverImageUrl: "/covers/my-portfolio.webp",
      coverAlt:
        "Cristian Arando multilingual Astro digital portfolio hero interface",
      coverTargetUrl: "https://cristianarando.dev/en/",
      eyebrow: "DIGITAL PLATFORM / ASTRO & I18N",
      coverFit: "cover",
      coverAspectRatio: "16:9",
      layout: "showcase",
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
    // Preserve block IDs, custom blocks, passwordHash, clicksCount, sortOrder, ogMode, and ogImageUrl.
    const nextBlocks: HubLinkItem[] = currentBlocks.map((block, index) => {
      if (index === 0 && (block.kind ?? "button") === "button") {
        return { ...block, label: patch.primaryCtaLabel, variant: "primary" };
      }
      if (block.id === "case-study" && (block.kind ?? "button") === "button") {
        return { ...block, variant: "outline" };
      }
      return block;
    });

    if (patch.appendImageBlocks) {
      const existingIds = new Set(nextBlocks.map((b) => b.id));
      for (const imgBlock of patch.appendImageBlocks) {
        if (!existingIds.has(imgBlock.id) && nextBlocks.length < 12) {
          nextBlocks.push(imgBlock);
          existingIds.add(imgBlock.id);
        }
      }
    }

    const nextAppearance = {
      ...patch.appearance,
    };

    plannedCount++;
    console.log(
      `- [${apply ? "UPDATE" : "PLAN"}] /${patch.slug} (id=${row.id}, clicks=${row.clicksCount}): cover=${nextAppearance.coverImageUrl}, preset=${patch.theme.preset}, blocks=${currentBlocks.length}->${nextBlocks.length}`,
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
