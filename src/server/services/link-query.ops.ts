import {
  and,
  asc,
  desc,
  eq,
  inArray,
  isNull,
  sql,
  type SQL,
} from "drizzle-orm";
import { z } from "zod";
import { decodeLinkCursor, encodeLinkCursor } from "@/lib/cursor";
import type {
  BulkActionResult,
  LinkDTO,
  LinkStatusFilter,
  LinkVisibilityFilter,
} from "@/lib/types/link-dto";
import { LinkCategorySchema } from "@/lib/validations/link.schema";
import { categories, links, type NewLink } from "../db/schema";
import {
  asRecord,
  LinkServiceError,
  zodDetails,
  type AppDatabase,
} from "./link-errors";
import {
  assertCategoryInCatalog,
  expiredSql,
  notExpiredSql,
  searchSql,
  toLinkDTO,
} from "./link-mappers";

export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 50;
const MAX_SEARCH_LENGTH = 100;

const LinkStatusFilterSchema = z.enum([
  "all",
  "active",
  "inactive",
  "expired",
  "pinned",
]);

const LinkVisibilityFilterSchema = z.enum(["all", "public", "unlisted"]);

export const BulkLinkActionSchema = z
  .object({
    ids: z
      .array(z.string().trim().min(1))
      .min(1, "At least one link ID is required")
      .max(100, "Cannot process more than 100 links at once"),
    action: z.enum([
      "activate",
      "pause",
      "makePublic",
      "makePrivate",
      "setCategory",
      "delete",
    ]),
    category: LinkCategorySchema.optional(),
  })
  .superRefine((val, ctx) => {
    if (val.action === "setCategory" && !val.category) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["category"],
        message: "Category is required when action is setCategory",
      });
    }
  });

export interface ListLinksParams {
  cursor?: string | null;
  limit?: number | string | null;
  q?: string | null;
  category?: string | null;
  status?: string | null;
  type?: string | null;
  visibility?: string | null;
  tag?: string | null;
  now?: Date;
}

/** Runs bulk status, visibility, category reassignment, or deletion on selected links. */
export async function bulkActionLinksOp(
  db: AppDatabase,
  rawInput: unknown,
): Promise<BulkActionResult> {
  const record = asRecord(rawInput);
  const parsed = BulkLinkActionSchema.safeParse(record);
  if (!parsed.success) {
    throw new LinkServiceError(
      "VALIDATION_ERROR",
      "Invalid bulk action payload",
      zodDetails(parsed.error),
    );
  }

  const { action, category } = parsed.data;
  const uniqueIds = Array.from(new Set(parsed.data.ids));
  const now = new Date();

  if (action === "delete") {
    const res = await db.delete(links).where(inArray(links.id, uniqueIds));
    return {
      action,
      requestedCount: uniqueIds.length,
      affectedCount: res.rowsAffected ?? 0,
    };
  }

  const updates: Partial<NewLink> = { updatedAt: now };
  if (action === "activate") updates.isActive = true;
  else if (action === "pause") updates.isActive = false;
  else if (action === "makePublic") updates.isPublic = true;
  else if (action === "makePrivate") updates.isPublic = false;
  else if (action === "setCategory" && category) {
    updates.category = await assertCategoryInCatalog(db, category);
  }

  const res = await db
    .update(links)
    .set(updates)
    .where(inArray(links.id, uniqueIds));

  return {
    action,
    requestedCount: uniqueIds.length,
    affectedCount: res.rowsAffected ?? 0,
  };
}

/** Slot-preserving editorial reorder backed by an atomic 1-RTT `db.batch`. */
export async function reorderLinksOp(
  db: AppDatabase,
  orderedIds: readonly string[],
): Promise<LinkDTO[]> {
  const cleanIds = orderedIds.map((id) => id.trim()).filter(Boolean);
  if (cleanIds.length === 0) {
    throw new LinkServiceError(
      "VALIDATION_ERROR",
      "Provide at least one link ID to reorder",
      { orderedIds: ["At least one link ID is required"] },
    );
  }

  const uniqueIds = new Set(cleanIds);
  if (uniqueIds.size !== cleanIds.length) {
    throw new LinkServiceError(
      "VALIDATION_ERROR",
      "Duplicate link IDs in reorder payload",
      { orderedIds: ["Each link ID may appear at most once"] },
    );
  }

  const allRows = await db
    .select()
    .from(links)
    .orderBy(asc(links.sortOrder), desc(links.id));

  const rowById = new Map(allRows.map((r) => [r.id, r]));
  for (const id of cleanIds) {
    if (!rowById.has(id)) {
      throw new LinkServiceError("NOT_FOUND", `Link "${id}" not found`);
    }
  }

  const targetIndices: number[] = [];
  for (let i = 0; i < allRows.length; i++) {
    if (uniqueIds.has(allRows[i]!.id)) {
      targetIndices.push(i);
    }
  }
  const finalRows = [...allRows];
  for (let k = 0; k < targetIndices.length; k++) {
    finalRows[targetIndices[k]!] = rowById.get(cleanIds[k]!)!;
  }

  const now = new Date();
  const reorderQueries = finalRows.map((row, idx) =>
    db
      .update(links)
      .set({ sortOrder: (idx + 1) * 10, updatedAt: now })
      .where(eq(links.id, row.id)),
  );
  if (reorderQueries.length > 0) {
    await db.batch([reorderQueries[0]!, ...reorderQueries.slice(1)]);
  }

  const refreshed = await db
    .select()
    .from(links)
    .where(inArray(links.id, cleanIds))
    .orderBy(asc(links.sortOrder), desc(links.id));
  return refreshed.map((r) => toLinkDTO(r, now));
}

// A sitemap may contain 50,000 URLs. Reserve one entry for the home page.
const SITEMAP_HUB_LIMIT = 49_999;

/** SQL counterpart of isPubliclyDiscoverable, restricted to canonical HUB pages. */
export async function listSitemapHubLinksOp(
  db: AppDatabase,
  now: Date = new Date(),
): Promise<Array<{ slug: string; updatedAt: Date }>> {
  const nowMs = now.getTime();
  return db
    .select({
      slug: links.slug,
      updatedAt: links.updatedAt,
    })
    .from(links)
    .where(
      and(
        eq(links.type, "HUB"),
        eq(links.isPublic, true),
        eq(links.isActive, true),
        eq(links.isNoindex, false),
        eq(links.isCloaked, false),
        isNull(links.passwordHash),
        notExpiredSql(nowMs),
        sql`(${links.startsAt} IS NULL OR ${links.startsAt} <= ${nowMs})`,
        sql`EXISTS (SELECT 1 FROM ${categories} c WHERE c.slug = ${links.category} AND c.is_visible = 1)`,
      ),
    )
    .orderBy(asc(links.sortOrder), desc(links.id))
    .limit(SITEMAP_HUB_LIMIT);
}

/** Keyset pagination query over `(sort_order ASC, id DESC)` shared by `/admin` and `/`. */
export async function queryLinksPageOp(
  db: AppDatabase,
  params: ListLinksParams,
  scope: "admin" | "public",
) {
  const now = params.now ?? new Date();
  const nowMs = now.getTime();

  let limit = DEFAULT_PAGE_SIZE;
  if (
    params.limit !== undefined &&
    params.limit !== null &&
    params.limit !== ""
  ) {
    const parsedLimit = Number(params.limit);
    if (!Number.isFinite(parsedLimit)) {
      throw new LinkServiceError(
        "VALIDATION_ERROR",
        "The limit parameter must be numeric",
        {
          limit: ["Must be a number between 1 and 50"],
        },
      );
    }
    limit = Math.min(Math.max(Math.trunc(parsedLimit), 1), MAX_PAGE_SIZE);
  }

  const conditions: SQL[] = [];

  if (params.cursor) {
    const cursor = decodeLinkCursor(params.cursor);
    if (!cursor) {
      throw new LinkServiceError(
        "VALIDATION_ERROR",
        "Invalid pagination cursor",
        {
          cursor: ["Invalid or corrupted cursor"],
        },
      );
    }
    conditions.push(
      sql`(${links.sortOrder} > ${cursor.s} OR (${links.sortOrder} = ${cursor.s} AND ${links.id} < ${cursor.id}))`,
    );
  }

  if (params.category) {
    const category = LinkCategorySchema.safeParse(params.category);
    if (!category.success) {
      throw new LinkServiceError("VALIDATION_ERROR", "Invalid category", {
        category: ["Unrecognized category"],
      });
    }
    conditions.push(eq(links.category, category.data));
  }

  const term = params.q?.trim().slice(0, MAX_SEARCH_LENGTH);
  if (term) conditions.push(searchSql(term));

  if (params.type && params.type.trim().toLowerCase() !== "all") {
    const upperType = params.type.trim().toUpperCase();
    if (upperType !== "DIRECT" && upperType !== "HUB") {
      throw new LinkServiceError(
        "VALIDATION_ERROR",
        "Invalid link type filter",
        {
          type: ["Allowed values: all, DIRECT, HUB"],
        },
      );
    }
    conditions.push(eq(links.type, upperType));
  }

  const cleanTag = params.tag?.trim().toLowerCase().slice(0, 30);
  if (cleanTag) {
    const escapedTag = JSON.stringify(cleanTag).replace(
      /[\\%_]/g,
      (ch) => `\\${ch}`,
    );
    const tagPattern = `%${escapedTag}%`;
    conditions.push(sql`${links.tagsJson} LIKE ${tagPattern} ESCAPE '\\'`);
  }

  if (scope === "public") {
    conditions.push(
      eq(links.isPublic, true),
      eq(links.isActive, true),
      notExpiredSql(nowMs),
      sql`EXISTS (SELECT 1 FROM ${categories} c WHERE c.slug = ${links.category} AND c.is_visible = 1)`,
    );
  } else {
    const statusResult = LinkStatusFilterSchema.safeParse(
      params.status || "all",
    );
    if (!statusResult.success) {
      throw new LinkServiceError("VALIDATION_ERROR", "Invalid status filter", {
        status: ["Allowed values: all, active, inactive, expired, pinned"],
      });
    }
    const status: LinkStatusFilter = statusResult.data;
    if (status === "active")
      conditions.push(eq(links.isActive, true), notExpiredSql(nowMs));
    if (status === "inactive") conditions.push(eq(links.isActive, false));
    if (status === "expired") conditions.push(expiredSql(nowMs));
    if (status === "pinned") conditions.push(eq(links.isPinned, true));

    const visResult = LinkVisibilityFilterSchema.safeParse(
      (params.visibility || "all").toLowerCase(),
    );
    if (!visResult.success) {
      throw new LinkServiceError(
        "VALIDATION_ERROR",
        "Invalid visibility filter",
        {
          visibility: ["Allowed values: all, public, unlisted"],
        },
      );
    }
    const visibility: LinkVisibilityFilter = visResult.data;
    if (visibility === "public") conditions.push(eq(links.isPublic, true));
    if (visibility === "unlisted") conditions.push(eq(links.isPublic, false));
  }

  const rows = await db
    .select()
    .from(links)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(links.sortOrder), desc(links.id))
    .limit(limit + 1);

  const hasNextPage = rows.length > limit;
  const pageRows = hasNextPage ? rows.slice(0, limit) : rows;
  const last = pageRows[pageRows.length - 1];
  const nextCursor =
    hasNextPage && last
      ? encodeLinkCursor({ v: 2, s: last.sortOrder, id: last.id })
      : null;

  return { rows: pageRows, nextCursor, hasNextPage, now };
}
