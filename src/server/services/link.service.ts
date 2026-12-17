import { randomInt } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { monotonicFactory } from "ulidx";

import {
  normalizeHubAppearance,
  safeParseHubAppearance,
} from "@/lib/hub-appearance";
import type { RoutingRule } from "@/lib/smart-routing";
import type {
  LinkDTO,
  LinkHealthStatus,
  PaginatedResult,
  PublicLinkDTO,
  SlugAvailability,
} from "@/lib/types/link-dto";
import {
  BaseLinkSchema,
  CreateLinkSchema,
} from "@/lib/validations/link.schema";
import { classifySlug } from "@/lib/validations/slug.schema";
import { hashPin } from "../crypto/pin";
import {
  categories,
  clickEvents,
  links,
  type Link,
  type NewLink,
} from "../db/schema";
import { exportLinksBackupOp, importLinksBackupOp } from "./link-backup.ops";
import {
  asRecord,
  isUniqueSlugViolation,
  LinkServiceError,
  zodDetails,
  type AppDatabase,
} from "./link-errors";
import {
  assertCategoryInCatalog,
  assertNoSelfRedirectLoop,
  HubLinksSchema,
  RoutingRulesArraySchema,
  safeJsonArray,
  toLinkDTO,
  toPublicLinkDTO,
  validateOgMode,
} from "./link-mappers";
import {
  bulkActionLinksOp,
  listSitemapHubLinksOp,
  queryLinksPageOp,
  reorderLinksOp,
  type ListLinksParams,
} from "./link-query.ops";
import { invalidatePublicMetricsCache } from "./public-visibility";

export {
  httpStatusForLinkError,
  LinkServiceError,
  type AppDatabase,
  type LinkServiceErrorCode,
} from "./link-errors";
export {
  isLinkExpired,
  isLinkScheduled,
  toLinkDTO,
  toPublicLinkDTO,
} from "./link-mappers";
export {
  BulkLinkActionSchema,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  type ListLinksParams,
} from "./link-query.ops";

const RANDOM_SLUG_ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";
const RANDOM_SLUG_MAX_ATTEMPTS = 10;

/** Monotonic ULID generator: guarantees strict lexicographic ordering within the same millisecond. */
const nextId = monotonicFactory();

export interface LinkFlagsPatch {
  isActive?: boolean;
  isPinned?: boolean;
  isPublic?: boolean;
}

export interface LinkHealthPatch {
  status: LinkHealthStatus;
  statusCode: number | null;
  latencyMs: number;
  checkedAt?: Date | string;
}

export function createLinkService(db: AppDatabase) {
  async function findRowById(id: string): Promise<Link | null> {
    const rows = await db.select().from(links).where(eq(links.id, id)).limit(1);
    return rows[0] ?? null;
  }

  async function findRowBySlug(slug: string): Promise<Link | null> {
    const rows = await db
      .select()
      .from(links)
      .where(eq(links.slug, slug))
      .limit(1);
    return rows[0] ?? null;
  }

  function assertValidSlug(raw: string): string {
    const result = classifySlug(raw);
    if (!result.ok) {
      throw new LinkServiceError(
        result.reason === "RESERVED" ? "SLUG_RESERVED" : "VALIDATION_ERROR",
        result.message,
        { slug: [result.message] },
      );
    }
    return result.normalized;
  }

  async function assertSlugFree(
    slug: string,
    excludeId?: string,
  ): Promise<void> {
    const existing = await findRowBySlug(slug);
    if (existing && existing.id !== excludeId) {
      throw new LinkServiceError(
        "SLUG_ALREADY_EXISTS",
        `Slug "${slug}" is already in use`,
        {
          slug: [`Slug "${slug}" is already in use`],
        },
      );
    }
  }

  async function checkSlugAvailability(
    rawSlug: string,
    excludeId?: string,
  ): Promise<SlugAvailability> {
    const result = classifySlug(rawSlug);
    if (!result.ok) {
      return {
        available: false,
        normalizedSlug: result.normalized,
        reason: result.reason,
        message: result.message,
      };
    }

    const existing = await findRowBySlug(result.normalized);
    if (existing && existing.id !== excludeId) {
      return {
        available: false,
        normalizedSlug: result.normalized,
        reason: "TAKEN",
        message: `Slug "${result.normalized}" is already in use`,
      };
    }

    return { available: true, normalizedSlug: result.normalized };
  }

  async function generateUniqueRandomSlug(length = 6): Promise<string> {
    const size = Math.min(Math.max(Math.trunc(length), 4), 32);
    for (let attempt = 0; attempt < RANDOM_SLUG_MAX_ATTEMPTS; attempt++) {
      let candidate = "";
      for (let i = 0; i < size; i++) {
        candidate += RANDOM_SLUG_ALPHABET.charAt(
          randomInt(RANDOM_SLUG_ALPHABET.length),
        );
      }
      if (!classifySlug(candidate).ok) continue;
      if (!(await findRowBySlug(candidate))) return candidate;
    }
    throw new LinkServiceError(
      "SLUG_GENERATION_FAILED",
      "Failed to generate a unique random slug after multiple attempts",
    );
  }

  async function getLinkById(id: string): Promise<LinkDTO | null> {
    const row = await findRowById(id);
    return row ? toLinkDTO(row) : null;
  }

  async function getLinkForPublication(id: string, now = new Date()) {
    const [row] = await db
      .select({ link: links, categoryVisible: categories.isVisible })
      .from(links)
      .leftJoin(categories, eq(categories.slug, links.category))
      .where(eq(links.id, id))
      .limit(1);
    return row
      ? {
          link: toLinkDTO(row.link, now),
          categoryVisible: row.categoryVisible === true,
        }
      : null;
  }

  async function getLinkBySlug(slug: string): Promise<LinkDTO | null> {
    const row = await findRowBySlug(slug);
    return row ? toLinkDTO(row) : null;
  }

  async function createLink(rawInput: unknown): Promise<LinkDTO> {
    const input = asRecord(rawInput);
    const rawSlug = typeof input.slug === "string" ? input.slug.trim() : "";

    let slug: string | null = null;
    if (rawSlug.length > 0) {
      slug = assertValidSlug(rawSlug);
      await assertSlugFree(slug);
    }

    const parsed = CreateLinkSchema.safeParse({
      ...input,
      slug:
        slug ??
        (input.slug == null || input.slug === "" ? undefined : input.slug),
    });
    if (!parsed.success) {
      throw new LinkServiceError(
        "VALIDATION_ERROR",
        "Invalid link data",
        zodDetails(parsed.error),
      );
    }
    const data = parsed.data;
    const category = await assertCategoryInCatalog(db, data.category);
    const ogMode = data.ogMode ?? (data.ogImageUrl ? "custom" : "auto");
    validateOgMode(ogMode, data.ogImageUrl ?? null);
    const finalSlug = slug ?? (await generateUniqueRandomSlug());
    const normalizedAppearance =
      data.type === "HUB" ? normalizeHubAppearance(data.hubAppearance) : null;
    assertNoSelfRedirectLoop(finalSlug, {
      ...data,
      hubAppearance: normalizedAppearance,
    });
    let resolvedSortOrder = data.sortOrder;
    if (resolvedSortOrder === undefined) {
      const [maxRow] = await db
        .select({
          maxSortOrder: sql<number>`COALESCE(MAX(${links.sortOrder}), 0)`,
        })
        .from(links);
      resolvedSortOrder = Number(maxRow?.maxSortOrder ?? 0) + 10;
    }

    const now = new Date();
    const id = nextId();

    const values: NewLink = {
      id,
      slug: finalSlug,
      type: data.type,
      destinationUrl:
        data.type === "DIRECT" ? (data.destinationUrl ?? null) : null,
      redirectStatus: data.redirectStatus,
      forwardQueryParams: data.forwardQueryParams,
      hubLinksJson:
        data.type === "HUB" && data.hubLinks
          ? JSON.stringify(data.hubLinks)
          : null,
      title: data.title.trim(),
      description: data.description?.trim() || null,
      ogImageUrl: data.ogImageUrl ?? null,
      ogMode,
      category,
      tagsJson: JSON.stringify(Array.from(new Set(data.tags))),
      icon: data.icon,
      isActive: data.isActive,
      isPublic: data.isPublic,
      isPinned: data.isPinned,
      sortOrder: resolvedSortOrder,
      isNoindex: data.isNoindex,
      passwordHash: data.pin ? hashPin(data.pin) : null,
      isAgeRestricted: data.isAgeRestricted,
      startsAt: data.startsAt ?? null,
      expiresAt: data.expiresAt ?? null,
      expiredRedirectUrl: data.expiredRedirectUrl ?? null,
      maxClicks: data.maxClicks ?? null,
      clicksCount: 0,
      isCloaked: data.type === "DIRECT" ? data.isCloaked : false,
      themeJson: data.theme ? JSON.stringify(data.theme) : null,
      hubAppearanceJson: normalizedAppearance
        ? JSON.stringify(normalizedAppearance)
        : null,
      routingRulesJson:
        data.type === "DIRECT" &&
        data.routingRules &&
        data.routingRules.length > 0
          ? JSON.stringify(data.routingRules)
          : null,
      createdAt: now,
      updatedAt: now,
    };

    try {
      await db.insert(links).values(values);
    } catch (err) {
      if (isUniqueSlugViolation(err)) {
        throw new LinkServiceError(
          "SLUG_ALREADY_EXISTS",
          `Slug "${finalSlug}" is already in use`,
          { slug: [`Slug "${finalSlug}" is already in use`] },
        );
      }
      throw err;
    }

    invalidatePublicMetricsCache(db);

    const created = await findRowById(id);
    if (!created)
      throw new Error("Invariant violated: newly created link does not exist");
    return toLinkDTO(created);
  }

  async function updateLink(id: string, rawPatch: unknown): Promise<LinkDTO> {
    const existing = await findRowById(id);
    if (!existing) throw new LinkServiceError("NOT_FOUND", "Link not found");

    const patch = asRecord(rawPatch);
    let newSlug: string | undefined;
    if (patch.slug !== undefined) {
      if (typeof patch.slug !== "string" || patch.slug.trim().length === 0) {
        throw new LinkServiceError("VALIDATION_ERROR", "Slug cannot be empty", {
          slug: ["Slug cannot be empty"],
        });
      }
      newSlug = assertValidSlug(patch.slug);
      if (newSlug !== existing.slug) await assertSlugFree(newSlug, id);
    }

    const parsed = BaseLinkSchema.partial().safeParse({
      ...patch,
      slug: undefined,
    });
    if (!parsed.success) {
      throw new LinkServiceError(
        "VALIDATION_ERROR",
        "Invalid link data",
        zodDetails(parsed.error),
      );
    }
    const data = parsed.data;

    const finalType = data.type ?? existing.type;
    const finalDestination =
      data.destinationUrl !== undefined
        ? data.destinationUrl
        : existing.destinationUrl;
    const finalHubLinks =
      data.hubLinks !== undefined
        ? data.hubLinks
        : safeJsonArray(existing.hubLinksJson, HubLinksSchema);
    const finalStartsAt =
      data.startsAt !== undefined ? data.startsAt : existing.startsAt;
    const finalExpiresAt =
      data.expiresAt !== undefined ? data.expiresAt : existing.expiresAt;

    if (finalType === "DIRECT" && !finalDestination) {
      throw new LinkServiceError(
        "VALIDATION_ERROR",
        "Destination URL is required for DIRECT links",
        { destinationUrl: ["Destination URL is required for DIRECT links"] },
      );
    }
    if (finalType === "HUB" && (!finalHubLinks || finalHubLinks.length === 0)) {
      throw new LinkServiceError(
        "VALIDATION_ERROR",
        "HUB mode requires at least one sub-link",
        { hubLinks: ["HUB mode requires at least one sub-link"] },
      );
    }
    if (
      finalStartsAt &&
      finalExpiresAt &&
      finalStartsAt.getTime() >= finalExpiresAt.getTime()
    ) {
      throw new LinkServiceError(
        "VALIDATION_ERROR",
        "Expiration date must be after scheduled launch date",
        { expiresAt: ["Expiration date must be after scheduled launch date"] },
      );
    }

    const effectiveSlug = newSlug ?? existing.slug;
    const finalExpiredRedirectUrl =
      data.expiredRedirectUrl !== undefined
        ? data.expiredRedirectUrl
        : existing.expiredRedirectUrl;
    const finalRoutingRules =
      data.routingRules !== undefined
        ? data.routingRules
        : safeJsonArray<RoutingRule>(
            existing.routingRulesJson,
            RoutingRulesArraySchema,
          );
    const finalHubAppearance =
      finalType === "HUB"
        ? data.hubAppearance !== undefined
          ? normalizeHubAppearance(data.hubAppearance)
          : safeParseHubAppearance(existing.hubAppearanceJson)
        : null;
    assertNoSelfRedirectLoop(effectiveSlug, {
      type: finalType,
      destinationUrl: finalDestination,
      expiredRedirectUrl: finalExpiredRedirectUrl,
      routingRules: finalRoutingRules,
      hubAppearance: finalHubAppearance,
    });

    if (data.category !== undefined) {
      await assertCategoryInCatalog(db, data.category);
    }

    const updates: Partial<NewLink> = { updatedAt: new Date() };
    if (newSlug !== undefined) updates.slug = newSlug;
    if (data.type !== undefined) updates.type = data.type;
    if (data.redirectStatus !== undefined)
      updates.redirectStatus = data.redirectStatus;
    if (data.forwardQueryParams !== undefined)
      updates.forwardQueryParams = data.forwardQueryParams;
    if (data.title !== undefined) updates.title = data.title.trim();
    if (data.description !== undefined)
      updates.description = data.description?.trim() || null;
    if (data.ogMode !== undefined || data.ogImageUrl !== undefined) {
      const imageUrl =
        data.ogImageUrl !== undefined ? data.ogImageUrl : existing.ogImageUrl;
      const inferredMode = imageUrl ? "custom" : "auto";
      const mode =
        data.ogMode ??
        (data.ogImageUrl !== undefined ? inferredMode : existing.ogMode);
      validateOgMode(mode, imageUrl);
      if (data.ogImageUrl !== undefined) updates.ogImageUrl = imageUrl;
      updates.ogMode = mode;
    }
    if (data.category !== undefined) updates.category = data.category;
    if (data.tags !== undefined)
      updates.tagsJson = JSON.stringify(Array.from(new Set(data.tags)));
    if (data.icon !== undefined) updates.icon = data.icon;
    if (data.isActive !== undefined) updates.isActive = data.isActive;
    if (data.isPublic !== undefined) updates.isPublic = data.isPublic;
    if (data.isPinned !== undefined) updates.isPinned = data.isPinned;
    if (data.sortOrder !== undefined) updates.sortOrder = data.sortOrder;
    if (data.isNoindex !== undefined) updates.isNoindex = data.isNoindex;
    if (data.startsAt !== undefined) updates.startsAt = data.startsAt;
    if (data.expiresAt !== undefined) updates.expiresAt = data.expiresAt;
    if (data.expiredRedirectUrl !== undefined)
      updates.expiredRedirectUrl = data.expiredRedirectUrl;
    if (data.maxClicks !== undefined) updates.maxClicks = data.maxClicks;
    if (data.theme !== undefined) {
      updates.themeJson = data.theme ? JSON.stringify(data.theme) : null;
    }
    if (data.pin !== undefined)
      updates.passwordHash = data.pin ? hashPin(data.pin) : null;
    if (data.isAgeRestricted !== undefined)
      updates.isAgeRestricted = data.isAgeRestricted;

    if (finalType === "DIRECT") {
      updates.destinationUrl = finalDestination ?? null;
      updates.hubLinksJson = null;
      updates.hubAppearanceJson = null;
      if (data.isCloaked !== undefined) updates.isCloaked = data.isCloaked;
      if (data.routingRules !== undefined) {
        updates.routingRulesJson =
          data.routingRules && data.routingRules.length > 0
            ? JSON.stringify(data.routingRules)
            : null;
      }
    } else {
      updates.destinationUrl = null;
      updates.hubLinksJson = JSON.stringify(finalHubLinks);
      updates.hubAppearanceJson = finalHubAppearance
        ? JSON.stringify(finalHubAppearance)
        : null;
      updates.isCloaked = false;
      updates.routingRulesJson = null;
    }

    try {
      await db.update(links).set(updates).where(eq(links.id, id));
    } catch (err) {
      if (isUniqueSlugViolation(err)) {
        throw new LinkServiceError(
          "SLUG_ALREADY_EXISTS",
          `Slug "${newSlug}" is already in use`,
          { slug: [`Slug "${newSlug}" is already in use`] },
        );
      }
      throw err;
    }

    invalidatePublicMetricsCache(db);

    const updated = await findRowById(id);
    if (!updated) throw new LinkServiceError("NOT_FOUND", "Link not found");
    return toLinkDTO(updated);
  }

  async function toggleLinkFlags(
    id: string,
    flags: LinkFlagsPatch,
  ): Promise<LinkDTO> {
    const patch: LinkFlagsPatch = {};
    if (typeof flags.isActive === "boolean") patch.isActive = flags.isActive;
    if (typeof flags.isPinned === "boolean") patch.isPinned = flags.isPinned;
    if (typeof flags.isPublic === "boolean") patch.isPublic = flags.isPublic;
    return updateLink(id, patch);
  }

  async function updateLinkHealth(
    id: string,
    health: LinkHealthPatch,
  ): Promise<LinkDTO> {
    const existing = await findRowById(id);
    if (!existing) throw new LinkServiceError("NOT_FOUND", "Link not found");

    const checkedAt =
      health.checkedAt instanceof Date
        ? health.checkedAt
        : health.checkedAt
          ? new Date(health.checkedAt)
          : new Date();

    await db
      .update(links)
      .set({
        healthStatus: health.status,
        healthStatusCode: health.statusCode,
        healthLatencyMs: Math.max(0, Math.trunc(health.latencyMs)),
        healthCheckedAt: checkedAt,
      })
      .where(eq(links.id, id));

    const updated = await findRowById(id);
    if (!updated) throw new LinkServiceError("NOT_FOUND", "Link not found");
    return toLinkDTO(updated);
  }

  async function resetLinkClicks(id: string): Promise<LinkDTO> {
    const existing = await findRowById(id);
    if (!existing) throw new LinkServiceError("NOT_FOUND", "Link not found");

    await db.batch([
      db.delete(clickEvents).where(eq(clickEvents.linkId, id)),
      db.update(links).set({ clicksCount: 0 }).where(eq(links.id, id)),
    ]);
    invalidatePublicMetricsCache(db);

    const updated = await findRowById(id);
    if (!updated) throw new LinkServiceError("NOT_FOUND", "Link not found");
    return toLinkDTO(updated);
  }

  async function deleteLink(id: string): Promise<void> {
    const result = await db.delete(links).where(eq(links.id, id));
    if (result.rowsAffected === 0)
      throw new LinkServiceError("NOT_FOUND", "Link not found");
    invalidatePublicMetricsCache(db);
  }

  async function listLinksPaginated(
    params: ListLinksParams = {},
  ): Promise<PaginatedResult<LinkDTO>> {
    const page = await queryLinksPageOp(db, params, "admin");
    return {
      items: page.rows.map((row) => toLinkDTO(row, page.now)),
      nextCursor: page.nextCursor,
      hasNextPage: page.hasNextPage,
    };
  }

  async function listPublicLinksPaginated(
    params: Omit<ListLinksParams, "status"> = {},
  ): Promise<PaginatedResult<PublicLinkDTO>> {
    const page = await queryLinksPageOp(db, params, "public");
    return {
      items: page.rows.map((row) => toPublicLinkDTO(row, page.now)),
      nextCursor: page.nextCursor,
      hasNextPage: page.hasNextPage,
    };
  }

  return {
    findRowById,
    findRowBySlug,
    getLinkById,
    getLinkForPublication,
    getLinkBySlug,
    checkSlugAvailability,
    generateUniqueRandomSlug,
    createLink,
    updateLink,
    toggleLinkFlags,
    updateLinkHealth,
    resetLinkClicks,
    bulkActionLinks: (rawInput: unknown) => bulkActionLinksOp(db, rawInput),
    exportLinksBackup: () => exportLinksBackupOp(db),
    importLinksBackup: (rawInput: unknown) =>
      importLinksBackupOp(db, rawInput, nextId),
    reorderLinks: (orderedIds: readonly string[]) =>
      reorderLinksOp(db, orderedIds),
    listSitemapHubLinks: (now?: Date) => listSitemapHubLinksOp(db, now),
    deleteLink,
    listLinksPaginated,
    listPublicLinksPaginated,
    listPublicLinks: listPublicLinksPaginated,
  };
}

export type LinkService = ReturnType<typeof createLinkService>;
