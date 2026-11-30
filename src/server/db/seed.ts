import fs from "node:fs";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { ulid } from "ulidx";
import { SEEDED_CATEGORIES } from "@/lib/categories";
import * as schema from "./schema";
import { buildShowcaseSeedLinks } from "./seed-fixtures";

if (fs.existsSync(".env")) {
  process.loadEnvFile?.(".env");
}

async function runSeed() {
  if (
    process.env.NODE_ENV === "production" &&
    !process.argv.includes("--force")
  ) {
    console.error(
      "ERROR: Refusing to seed database in production without --force flag.",
    );
    process.exit(1);
  }

  const url = process.env.TURSO_DATABASE_URL || "file:local.db";
  const authToken = process.env.TURSO_AUTH_TOKEN || undefined;

  if (
    (url.startsWith("libsql://") || url.startsWith("https://")) &&
    !process.argv.includes("--allow-remote-wipe")
  ) {
    console.error(
      `ERROR: Refusing to wipe/seed remote database (${url}) without --allow-remote-wipe flag.`,
    );
    process.exit(1);
  }

  console.log(`Connecting to database at ${url}...`);
  const client = createClient({ url, authToken });
  await client.execute("PRAGMA foreign_keys = ON;");
  const db = drizzle(client, { schema });

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  console.log("Cleaning existing demo data...");
  await client.execute("DELETE FROM pin_attempts;");
  await client.execute("DELETE FROM click_events;");
  await client.execute("DELETE FROM links;");
  await client.execute("DELETE FROM site_settings;");

  console.log("Ensuring default category catalog...");
  for (const cat of SEEDED_CATEGORIES) {
    await db
      .insert(schema.categories)
      .values({
        slug: cat.slug,
        label: cat.label,
        description: cat.description,
        icon: cat.icon,
        sortOrder: cat.sortOrder,
        isVisible: cat.isVisible,
        isSystem: cat.isSystem,
        createdAt: new Date(now),
        updatedAt: new Date(now),
      })
      .onConflictDoNothing({ target: schema.categories.slug });
  }

  console.log("Seeding default Bento site settings...");
  await db.insert(schema.siteSettings).values({
    id: "default",
    displayName: "Cristian Arando",
    headline: "Software & Systems Engineer",
    bio: "Building maintainable software systems through architecture, modularity and thoughtful engineering. Explore my projects, technical writing, research and resources.",
    avatarUrl: "/brand/author-avatar.png",
    statusText: "Building · Learning · Researching",
    statusColor: "emerald",
    statusHref: "https://cristianarando.dev",
    themePreset: "obsidian-emerald",
    customAccentHex: null,
    surfaceTone: "obsidian",
    glowIntensity: "subtle",
    cardStyle: "glass",
    directoryLayout: "bento",
    showProjectThumbnails: true,
    socialLinksJson: JSON.stringify([
      {
        id: "github",
        platform: "github",
        label: "GitHub",
        url: "https://github.com/cristianarando",
        icon: "github",
      },
      {
        id: "linkedin",
        platform: "linkedin",
        label: "LinkedIn",
        url: "https://linkedin.com/in/cristianarando",
        icon: "linkedin",
      },
    ]),
    updatedAt: new Date(now),
  });

  console.log("Inserting visual HUB showcase seed links...");
  const seedLinks = buildShowcaseSeedLinks(now, dayMs);

  await db.insert(schema.links).values(seedLinks);
  console.log(`Inserted ${seedLinks.length} links successfully.`);

  console.log(
    "Generating 140 click events distributed across the last 30 days...",
  );
  const locations = [
    { country: "BO", city: "La Paz" },
    { country: "BO", city: "Santa Cruz" },
    { country: "BO", city: "Cochabamba" },
    { country: "ES", city: "Madrid" },
    { country: "ES", city: "Barcelona" },
    { country: "US", city: "San Francisco" },
    { country: "AR", city: "Buenos Aires" },
    { country: "MX", city: "Mexico City" },
    { country: "PE", city: "Lima" },
    { country: "CL", city: "Santiago" },
  ] as const;
  const devices = ["desktop", "mobile", "mobile", "tablet"] as const;
  const osList = ["Windows", "macOS", "Android", "iOS", "Linux"] as const;
  const browsers = ["Chrome", "Safari", "Firefox", "Edge"] as const;
  const referrers = [
    "linkedin.com",
    "github.com",
    "t.co",
    "Direct",
    "Direct",
    "wa.me",
  ];

  const seedEvents: schema.NewClickEvent[] = [];
  const activeVisitedLinks = seedLinks.filter((l) => (l.clicksCount ?? 0) > 0);

  for (let i = 0; i < 140; i++) {
    const link = activeVisitedLinks[i % activeVisitedLinks.length]!;
    const offsetMs = Math.floor(Math.random() * 30 * dayMs);
    const eventTime = new Date(now - offsetMs);
    const loc =
      locations[Math.floor(Math.random() * locations.length)] ?? locations[0];

    seedEvents.push({
      id: ulid(),
      linkId: link.id,
      country: loc.country,
      city: loc.city,
      device: devices[Math.floor(Math.random() * devices.length)] || "desktop",
      os: osList[Math.floor(Math.random() * osList.length)] || "Windows",
      browser:
        browsers[Math.floor(Math.random() * browsers.length)] || "Chrome",
      referrer:
        referrers[Math.floor(Math.random() * referrers.length)] || "Direct",
      queryParamRef: i % 4 === 0 ? "cv_profile" : null,
      clickedAt: eventTime,
    });
  }

  for (let i = 0; i < seedEvents.length; i += 50) {
    const chunk = seedEvents.slice(i, i + 50);
    await db.insert(schema.clickEvents).values(chunk);
  }

  console.log(`Inserted ${seedEvents.length} click events successfully.`);
  console.log("Database seed completed cleanly.");
}

runSeed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  });
