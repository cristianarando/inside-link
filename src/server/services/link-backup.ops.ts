import { asc, desc, eq, inArray } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { z } from "zod";
import {
  normalizeHubAppearance,
  safeParseHubAppearance,
} from "@/lib/hub-appearance";
import type {
  BackupConflictStrategy,
  BackupSlugPreviewItem,
  ImportLinksBackupResult,
  LinksBackupPayload,
} from "@/lib/types/link-dto";
import { CreateLinkSchema } from "@/lib/validations/link.schema";
import { classifySlug } from "@/lib/validations/slug.schema";
import { hashPin } from "../crypto/pin";
import { categories, links, type Link, type NewLink } from "../db/schema";
import {
  asRecord,
  LinkServiceError,
  zodDetails,
  type AppDatabase,
} from "./link-errors";
import {
  assertNoSelfRedirectLoop,
  toLinkBackupItem,
  validateOgMode,
} from "./link-mappers";
import { invalidatePublicMetricsCache } from "./public-visibility";

const ImportBackupPayloadSchema = z.object({
  links: z
    .array(z.record(z.unknown()))
    .min(1, "Backup must contain at least one link")
    .max(500, "Backup import is capped at 500 links per request"),
  conflictStrategy: z.enum(["skip", "update"]).default("skip"),
  dryRun: z.boolean().default(false),
});

function detectOverwrittenFields(
  existing: Link,
  incoming: z.infer<typeof CreateLinkSchema>,
  incomingPin: string | undefined,
): string[] {
  const changed: string[] = [];
  if (existing.type !== incoming.type) changed.push("type");
  if ((existing.destinationUrl ?? null) !== (incoming.destinationUrl ?? null))
    changed.push("destinationUrl");
  if (existing.redirectStatus !== incoming.redirectStatus)
    changed.push("redirectStatus");
  if (existing.forwardQueryParams !== incoming.forwardQueryParams)
    changed.push("forwardQueryParams");
  if (
    (existing.hubLinksJson ?? null) !==
    (incoming.type === "HUB" && incoming.hubLinks
      ? JSON.stringify(incoming.hubLinks)
      : null)
  ) {
    changed.push("hubLinks");
  }
  if (existing.title !== incoming.title.trim()) changed.push("title");
  if ((existing.description ?? null) !== (incoming.description?.trim() || null))
    changed.push("description");
  if ((existing.ogImageUrl ?? null) !== (incoming.ogImageUrl ?? null))
    changed.push("ogImageUrl");
  const existingOgMode = existing.ogMode ?? "auto";
  const incomingOgMode =
    incoming.ogMode ?? (incoming.ogImageUrl ? "custom" : "auto");
  if (existingOgMode !== incomingOgMode) changed.push("ogMode");
  if (existing.category !== incoming.category) changed.push("category");
  if (
    existing.tagsJson !== JSON.stringify(Array.from(new Set(incoming.tags)))
  ) {
    changed.push("tags");
  }
  if (existing.icon !== incoming.icon) changed.push("icon");
  if (existing.isActive !== incoming.isActive) changed.push("isActive");
  if (existing.isPublic !== incoming.isPublic) changed.push("isPublic");
  if (existing.isPinned !== incoming.isPinned) changed.push("isPinned");
  if (
    incoming.sortOrder !== undefined &&
    existing.sortOrder !== incoming.sortOrder
  ) {
    changed.push("sortOrder");
  }
  if (Boolean(existing.isNoindex) !== Boolean(incoming.isNoindex)) {
    changed.push("isNoindex");
  }
  if (Boolean(existing.isAgeRestricted) !== Boolean(incoming.isAgeRestricted)) {
    changed.push("isAgeRestricted");
  }
  if (
    (existing.startsAt?.toISOString() ?? null) !==
    (incoming.startsAt?.toISOString() ?? null)
  ) {
    changed.push("startsAt");
  }
  if (
    (existing.expiresAt?.toISOString() ?? null) !==
    (incoming.expiresAt?.toISOString() ?? null)
  ) {
    changed.push("expiresAt");
  }
  if (
    (existing.expiredRedirectUrl ?? null) !==
    (incoming.expiredRedirectUrl ?? null)
  ) {
    changed.push("expiredRedirectUrl");
  }
  if ((existing.maxClicks ?? null) !== (incoming.maxClicks ?? null))
    changed.push("maxClicks");
  if (
    existing.isCloaked !== (incoming.type === "DIRECT" && incoming.isCloaked)
  ) {
    changed.push("isCloaked");
  }
  if (
    (existing.themeJson ?? null) !==
    (incoming.theme ? JSON.stringify(incoming.theme) : null)
  ) {
    changed.push("theme");
  }
  const existingAppearanceJson = (() => {
    const parsed = safeParseHubAppearance(existing.hubAppearanceJson);
    return parsed ? JSON.stringify(parsed) : null;
  })();
  const incomingAppearance =
    incoming.type === "HUB"
      ? normalizeHubAppearance(incoming.hubAppearance)
      : null;
  const incomingAppearanceJson = incomingAppearance
    ? JSON.stringify(incomingAppearance)
    : null;
  if (existingAppearanceJson !== incomingAppearanceJson) {
    changed.push("hubAppearance");
  }
  if (
    (existing.routingRulesJson ?? null) !==
    (incoming.type === "DIRECT" &&
    incoming.routingRules &&
    incoming.routingRules.length > 0
      ? JSON.stringify(incoming.routingRules)
      : null)
  ) {
    changed.push("routingRules");
  }
  if (incomingPin) changed.push("pin");
  return changed;
}

function buildWritableBackupFields(
  item: z.infer<typeof CreateLinkSchema>,
  now: Date,
): Omit<NewLink, "id" | "slug" | "sortOrder" | "clicksCount" | "createdAt"> {
  const ogMode = item.ogMode ?? (item.ogImageUrl ? "custom" : "auto");
  const normalizedAppearance =
    item.type === "HUB" ? normalizeHubAppearance(item.hubAppearance) : null;
  return {
    type: item.type,
    destinationUrl:
      item.type === "DIRECT" ? (item.destinationUrl ?? null) : null,
    redirectStatus: item.redirectStatus,
    forwardQueryParams: item.forwardQueryParams,
    hubLinksJson:
      item.type === "HUB" && item.hubLinks
        ? JSON.stringify(item.hubLinks)
        : null,
    title: item.title.trim(),
    description: item.description?.trim() || null,
    ogImageUrl: item.ogImageUrl ?? null,
    ogMode,
    category: item.category,
    tagsJson: JSON.stringify(Array.from(new Set(item.tags))),
    icon: item.icon,
    isActive: item.isActive,
    isPublic: item.isPublic,
    isPinned: item.isPinned,
    isNoindex: item.isNoindex,
    isAgeRestricted: item.isAgeRestricted,
    startsAt: item.startsAt ?? null,
    expiresAt: item.expiresAt ?? null,
    expiredRedirectUrl: item.expiredRedirectUrl ?? null,
    maxClicks: item.maxClicks ?? null,
    isCloaked: item.type === "DIRECT" ? item.isCloaked : false,
    themeJson: item.theme ? JSON.stringify(item.theme) : null,
    hubAppearanceJson: normalizedAppearance
      ? JSON.stringify(normalizedAppearance)
      : null,
    routingRulesJson:
      item.type === "DIRECT" &&
      item.routingRules &&
      item.routingRules.length > 0
        ? JSON.stringify(item.routingRules)
        : null,
    updatedAt: now,
  };
}

/** Exports all links in editorial order without exposing password hashes or analytics. */
export async function exportLinksBackupOp(
  db: AppDatabase,
): Promise<LinksBackupPayload> {
  const rows = await db
    .select()
    .from(links)
    .orderBy(asc(links.sortOrder), desc(links.id));

  const items = rows.map(toLinkBackupItem);
  return {
    version: "2.0",
    exportedAt: new Date().toISOString(),
    count: items.length,
    links: items,
  };
}

/** Validates and imports a JSON backup payload with optional dry-run previewing. */
export async function importLinksBackupOp(
  db: AppDatabase,
  rawInput: unknown,
  nextId: () => string,
): Promise<ImportLinksBackupResult> {
  const topRecord = asRecord(rawInput);

  // Support both direct `{ links: [...], conflictStrategy, dryRun }` and wrapped `{ data: { links: [...] } }`.
  const candidateLinks = Array.isArray(topRecord.links)
    ? topRecord.links
    : typeof topRecord.data === "object" &&
        topRecord.data !== null &&
        Array.isArray((topRecord.data as { links?: unknown }).links)
      ? (topRecord.data as { links: unknown[] }).links
      : topRecord.links;

  const parsedEnvelope = ImportBackupPayloadSchema.safeParse({
    links: candidateLinks,
    conflictStrategy: topRecord.conflictStrategy,
    dryRun: topRecord.dryRun,
  });

  if (!parsedEnvelope.success) {
    throw new LinkServiceError(
      "VALIDATION_ERROR",
      "Invalid backup import payload",
      zodDetails(parsedEnvelope.error),
    );
  }

  const {
    links: incomingRaw,
    conflictStrategy,
    dryRun,
  }: {
    links: Record<string, unknown>[];
    conflictStrategy: BackupConflictStrategy;
    dryRun: boolean;
  } = parsedEnvelope.data;

  const catalogRows = await db
    .select({ slug: categories.slug })
    .from(categories);
  const catalogSet = new Set(catalogRows.map((c) => c.slug));

  const validEntriesByIndex = new Map<
    number,
    { slug: string; pin?: string; data: z.infer<typeof CreateLinkSchema> }
  >();
  const perItemErrors = new Map<
    number,
    { slug: string; title: string; category?: string; errors: string[] }
  >();
  const seenIncomingSlugs = new Set<string>();
  const candidateSlugs: string[] = [];

  for (let index = 0; index < incomingRaw.length; index++) {
    const rawEntry = incomingRaw[index]!;
    const rawSlug =
      typeof rawEntry.slug === "string" ? rawEntry.slug.trim() : "";
    const fallbackTitle =
      typeof rawEntry.title === "string" && rawEntry.title.trim()
        ? rawEntry.title.trim()
        : rawSlug || `Item #${index + 1}`;
    const rawCat =
      typeof rawEntry.category === "string"
        ? rawEntry.category.trim().toLowerCase()
        : undefined;
    const itemErrs: string[] = [];

    let normalizedSlug = rawSlug.toLowerCase();
    if (!rawSlug) {
      itemErrs.push(`Item #${index + 1} is missing a slug.`);
    } else {
      const slugCheck = classifySlug(rawSlug);
      if (!slugCheck.ok) {
        itemErrs.push(slugCheck.message);
      } else {
        normalizedSlug = slugCheck.normalized;
        if (seenIncomingSlugs.has(normalizedSlug)) {
          itemErrs.push(
            `Duplicate slug "${normalizedSlug}" inside backup payload.`,
          );
        } else {
          seenIncomingSlugs.add(normalizedSlug);
        }
      }
    }

    const rawPin = typeof rawEntry.pin === "string" ? rawEntry.pin : undefined;
    const itemParsed = CreateLinkSchema.safeParse({
      ...rawEntry,
      slug: normalizedSlug || undefined,
      // Never import raw password hashes unless explicitly provided as `pin`.
      pin: rawPin,
    });

    if (!itemParsed.success) {
      const details = zodDetails(itemParsed.error);
      for (const msgs of Object.values(details)) {
        itemErrs.push(...msgs);
      }
    } else {
      if (!catalogSet.has(itemParsed.data.category)) {
        itemErrs.push(
          `category: Unknown category "${itemParsed.data.category}".`,
        );
      }
      try {
        const ogMode =
          itemParsed.data.ogMode ??
          (itemParsed.data.ogImageUrl ? "custom" : "auto");
        validateOgMode(ogMode, itemParsed.data.ogImageUrl ?? null);
        if (normalizedSlug) {
          assertNoSelfRedirectLoop(normalizedSlug, itemParsed.data);
        }
      } catch (err) {
        if (err instanceof LinkServiceError) {
          itemErrs.push(err.message);
        }
      }
    }

    if (itemErrs.length > 0 || !itemParsed.success || !normalizedSlug) {
      perItemErrors.set(index, {
        slug: normalizedSlug || `(item-${index + 1})`,
        title: fallbackTitle,
        category: rawCat,
        errors: itemErrs.length > 0 ? itemErrs : ["Invalid backup item."],
      });
    } else {
      const ogMode =
        itemParsed.data.ogMode ??
        (itemParsed.data.ogImageUrl ? "custom" : "auto");
      validEntriesByIndex.set(index, {
        slug: normalizedSlug,
        pin: rawPin,
        data: { ...itemParsed.data, ogMode },
      });
      candidateSlugs.push(normalizedSlug);
    }
  }

  const existingRows =
    candidateSlugs.length > 0
      ? await db.select().from(links).where(inArray(links.slug, candidateSlugs))
      : [];
  const existingBySlug = new Map(existingRows.map((r) => [r.slug, r]));

  let toCreate = 0;
  let toUpdate = 0;
  let toSkip = 0;
  const toError = perItemErrors.size;
  const slugsPreview: BackupSlugPreviewItem[] = [];

  for (let index = 0; index < incomingRaw.length; index++) {
    const errItem = perItemErrors.get(index);
    if (errItem) {
      slugsPreview.push({
        slug: errItem.slug,
        title: errItem.title,
        category: errItem.category,
        operation: "error",
        errors: errItem.errors,
      });
      continue;
    }

    const entry = validEntriesByIndex.get(index)!;
    const existingRow = existingBySlug.get(entry.slug);
    if (!existingRow) {
      toCreate++;
      slugsPreview.push({
        slug: entry.slug,
        title: entry.data.title,
        category: entry.data.category,
        operation: "create",
      });
    } else if (conflictStrategy === "update") {
      toUpdate++;
      slugsPreview.push({
        slug: entry.slug,
        title: entry.data.title,
        category: entry.data.category,
        operation: "update",
        overwrittenFields: detectOverwrittenFields(
          existingRow,
          entry.data,
          entry.pin,
        ),
      });
    } else {
      toSkip++;
      slugsPreview.push({
        slug: entry.slug,
        title: entry.data.title,
        category: entry.data.category,
        operation: "skip",
      });
    }
  }

  if (dryRun) {
    return {
      dryRun: true,
      totalIncoming: incomingRaw.length,
      toCreate,
      toUpdate,
      toSkip,
      toError,
      created: 0,
      updated: 0,
      skipped: 0,
      slugsPreview,
    };
  }

  if (toError > 0) {
    const firstErr = Array.from(perItemErrors.values())[0]!;
    throw new LinkServiceError(
      "VALIDATION_ERROR",
      `Backup contains ${toError} invalid ${toError === 1 ? "entry" : "entries"} (e.g. "${firstErr.slug}": ${firstErr.errors[0]})`,
      {
        links: Array.from(perItemErrors.values()).flatMap((e) =>
          e.errors.map((m) => `${e.slug}: ${m}`),
        ),
      },
    );
  }

  let created = 0;
  let updated = 0;
  let skipped = 0;
  const now = new Date();

  type BackupWriteQuery = BatchItem<"sqlite">;
  const writeQueries: BackupWriteQuery[] = [];

  for (let index = 0; index < incomingRaw.length; index++) {
    const entry = validEntriesByIndex.get(index);
    if (!entry) continue;
    const existingRow = existingBySlug.get(entry.slug);
    const item = entry.data;
    const baseFields = buildWritableBackupFields(item, now);

    if (!existingRow) {
      const values: NewLink = {
        id: nextId(),
        slug: entry.slug,
        ...baseFields,
        sortOrder: item.sortOrder ?? 0,
        passwordHash: item.pin ? hashPin(item.pin) : null,
        clicksCount: 0,
        createdAt: now,
      };
      writeQueries.push(db.insert(links).values(values));
      created++;
    } else if (conflictStrategy === "update") {
      // Preserve id, clicks_count, click_events, and password_hash unless explicit pin given.
      const updates: Partial<NewLink> = { ...baseFields };
      if (item.sortOrder !== undefined) updates.sortOrder = item.sortOrder;
      if (item.pin) updates.passwordHash = hashPin(item.pin);
      writeQueries.push(
        db.update(links).set(updates).where(eq(links.id, existingRow.id)),
      );
      updated++;
    } else {
      skipped++;
    }
  }

  if (writeQueries.length > 0) {
    await db.batch([writeQueries[0]!, ...writeQueries.slice(1)]);
    invalidatePublicMetricsCache(db);
  }

  return {
    dryRun: false,
    totalIncoming: incomingRaw.length,
    toCreate,
    toUpdate,
    toSkip,
    toError: 0,
    created,
    updated,
    skipped,
    slugsPreview,
  };
}
