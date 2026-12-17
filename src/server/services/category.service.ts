import { asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { CategorySlugSchema, SEEDED_CATEGORIES } from "@/lib/categories";
import type { CategoryDTO, PublicCategoryDTO } from "@/lib/types/link-dto";
import { categories, links, type Category } from "../db/schema";
import type { AppDatabase } from "./link.service";
import {
  invalidatePublicMetricsCache,
  publicDirectoryLinkConditionsSql,
} from "./public-visibility";

export type CategoryServiceErrorCode =
  | "NOT_FOUND"
  | "CATEGORY_ALREADY_EXISTS"
  | "CATEGORY_IN_USE"
  | "SYSTEM_CATEGORY_PROTECTED"
  | "VALIDATION_ERROR";

export class CategoryServiceError extends Error {
  readonly code: CategoryServiceErrorCode;
  readonly details?: Record<string, string[]>;

  constructor(
    code: CategoryServiceErrorCode,
    message: string,
    details?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "CategoryServiceError";
    this.code = code;
    this.details = details;
  }
}

export function httpStatusForCategoryError(
  code: CategoryServiceErrorCode,
): number {
  switch (code) {
    case "NOT_FOUND":
      return 404;
    case "CATEGORY_ALREADY_EXISTS":
    case "CATEGORY_IN_USE":
    case "SYSTEM_CATEGORY_PROTECTED":
      return 409;
    case "VALIDATION_ERROR":
      return 400;
  }
}

const CategoryDescriptionSchema = z.preprocess(
  (val) => (typeof val === "string" && val.trim() === "" ? null : val),
  z
    .string()
    .trim()
    .max(160, "Description must be 160 characters or fewer")
    .nullable()
    .optional(),
);

export const CreateCategorySchema = z.object({
  slug: CategorySlugSchema,
  label: z
    .string()
    .trim()
    .min(1, "Category label is required")
    .max(48, "Category label must be 48 characters or fewer"),
  description: CategoryDescriptionSchema,
  icon: z.string().trim().min(1).max(32).default("folder-git-2"),
  sortOrder: z.number().int().min(-100_000).max(100_000).optional(),
  isVisible: z.boolean().default(true),
});

export const UpdateCategorySchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, "Category label is required")
    .max(48, "Category label must be 48 characters or fewer")
    .optional(),
  description: CategoryDescriptionSchema,
  icon: z.string().trim().min(1).max(32).optional(),
  sortOrder: z.number().int().min(-100_000).max(100_000).optional(),
  isVisible: z.boolean().optional(),
});

export const ReorderCategoriesSchema = z.object({
  orderedSlugs: z
    .array(CategorySlugSchema)
    .min(1, "Provide at least one category slug")
    .max(100, "Too many categories in reorder request"),
});

export const DeleteCategoryOptionsSchema = z.object({
  reassignTo: z
    .string()
    .trim()
    .transform((v) => v.toLowerCase())
    .optional(),
});

function zodDetails(error: z.ZodError): Record<string, string[]> {
  const flat = error.flatten();
  const details: Record<string, string[]> = {};
  for (const [key, messages] of Object.entries(flat.fieldErrors)) {
    if (Array.isArray(messages) && messages.length > 0) details[key] = messages;
  }
  if (flat.formErrors.length > 0) details["_form"] = flat.formErrors;
  return details;
}

function asRecord(input: unknown): Record<string, unknown> {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new CategoryServiceError(
      "VALIDATION_ERROR",
      "Request body must be a JSON object",
    );
  }
  return input as Record<string, unknown>;
}

function toCategoryDTO(
  row: Category,
  counts?: { total: number; publicCount: number },
): CategoryDTO {
  return {
    slug: row.slug,
    label: row.label,
    description: row.description ?? null,
    icon: row.icon,
    sortOrder: row.sortOrder,
    isVisible: row.isVisible,
    isSystem: row.isSystem,
    totalLinksCount: counts?.total ?? 0,
    publicLinksCount: counts?.publicCount ?? 0,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function createCategoryService(db: AppDatabase) {
  async function findBySlug(slug: string): Promise<Category | null> {
    const normalized = slug.trim().toLowerCase();
    if (!normalized) return null;
    const rows = await db
      .select()
      .from(categories)
      .where(eq(categories.slug, normalized))
      .limit(1);
    return rows[0] ?? null;
  }

  async function ensureDefaultCategories(): Promise<void> {
    const now = new Date();
    for (const seed of SEEDED_CATEGORIES) {
      await db
        .insert(categories)
        .values({
          slug: seed.slug,
          label: seed.label,
          description: seed.description,
          icon: seed.icon,
          sortOrder: seed.sortOrder,
          isVisible: seed.isVisible,
          isSystem: seed.isSystem,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing({ target: categories.slug });
    }
  }

  async function assertCategoryExists(slug: string): Promise<Category> {
    const normalized = slug.trim().toLowerCase();
    const row = await findBySlug(normalized);
    if (!row) {
      throw new CategoryServiceError(
        "VALIDATION_ERROR",
        `Unknown category "${normalized}"`,
        {
          category: [`Category "${normalized}" does not exist in catalog`],
        },
      );
    }
    return row;
  }

  async function getCategoryCountsMap(
    now: Date = new Date(),
  ): Promise<Map<string, { total: number; publicCount: number }>> {
    const nowMs = now.getTime();
    const countRows = await db
      .select({
        category: links.category,
        total: sql<number>`COUNT(*)`,
        publicCount: sql<number>`COALESCE(SUM(CASE WHEN ${publicDirectoryLinkConditionsSql(nowMs)} THEN 1 ELSE 0 END), 0)`,
      })
      .from(links)
      .groupBy(links.category);

    const map = new Map<string, { total: number; publicCount: number }>();
    for (const row of countRows) {
      map.set(row.category, {
        total: Number(row.total ?? 0),
        publicCount: Number(row.publicCount ?? 0),
      });
    }
    return map;
  }

  async function listCategories(
    now: Date = new Date(),
  ): Promise<CategoryDTO[]> {
    const [rows, countsMap] = await Promise.all([
      db
        .select()
        .from(categories)
        .orderBy(asc(categories.sortOrder), asc(categories.slug)),
      getCategoryCountsMap(now),
    ]);

    return rows.map((row) => toCategoryDTO(row, countsMap.get(row.slug)));
  }

  async function listPublicCategories(
    now: Date = new Date(),
  ): Promise<PublicCategoryDTO[]> {
    const [rows, countsMap] = await Promise.all([
      db
        .select()
        .from(categories)
        .where(eq(categories.isVisible, true))
        .orderBy(asc(categories.sortOrder), asc(categories.slug)),
      getCategoryCountsMap(now),
    ]);

    const visibleWithContent: PublicCategoryDTO[] = [];
    for (const row of rows) {
      const publicCount = countsMap.get(row.slug)?.publicCount ?? 0;
      if (publicCount > 0) {
        visibleWithContent.push({
          slug: row.slug,
          label: row.label,
          description: row.description ?? null,
          icon: row.icon,
          sortOrder: row.sortOrder,
          count: publicCount,
        });
      }
    }
    return visibleWithContent;
  }

  async function createCategory(rawInput: unknown): Promise<CategoryDTO> {
    const input = asRecord(rawInput);
    const parsed = CreateCategorySchema.safeParse(input);
    if (!parsed.success) {
      throw new CategoryServiceError(
        "VALIDATION_ERROR",
        "Invalid category data",
        zodDetails(parsed.error),
      );
    }

    const data = parsed.data;
    const existing = await findBySlug(data.slug);
    if (existing) {
      throw new CategoryServiceError(
        "CATEGORY_ALREADY_EXISTS",
        `Category "${data.slug}" already exists`,
        {
          slug: [`Category "${data.slug}" already exists`],
        },
      );
    }

    let sortOrder = data.sortOrder;
    if (sortOrder === undefined) {
      const maxRows = await db
        .select({
          maxOrder: sql<number>`COALESCE(MAX(${categories.sortOrder}), 0)`,
        })
        .from(categories);
      sortOrder = Number(maxRows[0]?.maxOrder ?? 0) + 10;
    }

    const now = new Date();
    await db.insert(categories).values({
      slug: data.slug,
      label: data.label.trim(),
      description: data.description?.trim() || null,
      icon: data.icon.trim() || "folder-git-2",
      sortOrder,
      isVisible: data.isVisible,
      isSystem: false,
      createdAt: now,
      updatedAt: now,
    });

    const created = await findBySlug(data.slug);
    if (!created) {
      throw new Error("Invariant violated: created category not found");
    }
    return toCategoryDTO(created, { total: 0, publicCount: 0 });
  }

  async function updateCategory(
    slug: string,
    rawPatch: unknown,
  ): Promise<CategoryDTO> {
    const normalized = slug.trim().toLowerCase();
    const existing = await findBySlug(normalized);
    if (!existing) {
      throw new CategoryServiceError(
        "NOT_FOUND",
        `Category "${normalized}" not found`,
      );
    }

    const patch = asRecord(rawPatch);
    const parsed = UpdateCategorySchema.safeParse(patch);
    if (!parsed.success) {
      throw new CategoryServiceError(
        "VALIDATION_ERROR",
        "Invalid category update payload",
        zodDetails(parsed.error),
      );
    }

    const data = parsed.data;
    const updates: Partial<typeof categories.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (data.label !== undefined) updates.label = data.label.trim();
    if (data.description !== undefined) {
      updates.description = data.description?.trim() || null;
    }
    if (data.icon !== undefined) {
      updates.icon = data.icon.trim() || "folder-git-2";
    }
    if (data.sortOrder !== undefined) updates.sortOrder = data.sortOrder;
    if (data.isVisible !== undefined) updates.isVisible = data.isVisible;

    await db
      .update(categories)
      .set(updates)
      .where(eq(categories.slug, normalized));
    invalidatePublicMetricsCache(db);

    const updated = await findBySlug(normalized);
    if (!updated) {
      throw new CategoryServiceError("NOT_FOUND", "Category not found");
    }
    const countsMap = await getCategoryCountsMap();
    return toCategoryDTO(updated, countsMap.get(normalized));
  }

  async function reorderCategories(rawInput: unknown): Promise<CategoryDTO[]> {
    const input = asRecord(rawInput);
    const parsed = ReorderCategoriesSchema.safeParse(input);
    if (!parsed.success) {
      throw new CategoryServiceError(
        "VALIDATION_ERROR",
        "Invalid category reorder payload",
        zodDetails(parsed.error),
      );
    }

    const { orderedSlugs } = parsed.data;
    const unique = new Set(orderedSlugs);
    if (unique.size !== orderedSlugs.length) {
      throw new CategoryServiceError(
        "VALIDATION_ERROR",
        "Duplicate category slugs in reorder payload",
        {
          orderedSlugs: ["Each category slug may appear at most once"],
        },
      );
    }

    const allRows = await db
      .select()
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.slug));
    const existingSet = new Set(allRows.map((r) => r.slug));

    for (const s of orderedSlugs) {
      if (!existingSet.has(s)) {
        throw new CategoryServiceError(
          "NOT_FOUND",
          `Category "${s}" does not exist`,
        );
      }
    }

    const remainingSlugs = allRows
      .map((r) => r.slug)
      .filter((s) => !unique.has(s));
    const finalOrder = [...orderedSlugs, ...remainingSlugs];
    const now = new Date();
    const updateQueries = finalOrder.map((categorySlug, idx) =>
      db
        .update(categories)
        .set({ sortOrder: (idx + 1) * 10, updatedAt: now })
        .where(eq(categories.slug, categorySlug)),
    );
    if (updateQueries.length > 0) {
      await db.batch([updateQueries[0]!, ...updateQueries.slice(1)]);
    }

    return listCategories();
  }

  async function deleteCategory(
    slug: string,
    rawOptions: unknown = {},
  ): Promise<{
    deletedSlug: string;
    reassignedCount: number;
    reassignedTo: string | null;
  }> {
    const normalized = slug.trim().toLowerCase();
    const existing = await findBySlug(normalized);
    if (!existing) {
      throw new CategoryServiceError(
        "NOT_FOUND",
        `Category "${normalized}" not found`,
      );
    }

    if (existing.isSystem) {
      throw new CategoryServiceError(
        "SYSTEM_CATEGORY_PROTECTED",
        `Historical category "${normalized}" is protected and cannot be deleted. You can hide or rename it instead.`,
        {
          slug: ["System categories cannot be deleted"],
        },
      );
    }

    const parsedOpts = DeleteCategoryOptionsSchema.safeParse(
      rawOptions && typeof rawOptions === "object" ? rawOptions : {},
    );
    if (!parsedOpts.success) {
      throw new CategoryServiceError(
        "VALIDATION_ERROR",
        "Invalid delete options",
        zodDetails(parsedOpts.error),
      );
    }

    const countRows = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(links)
      .where(eq(links.category, normalized));
    const inUseCount = Number(countRows[0]?.count ?? 0);

    const targetSlug = parsedOpts.data.reassignTo?.trim().toLowerCase() || null;

    if (inUseCount > 0) {
      if (!targetSlug) {
        throw new CategoryServiceError(
          "CATEGORY_IN_USE",
          `Category "${normalized}" is assigned to ${inUseCount} ${inUseCount === 1 ? "link" : "links"}. Specify a replacement category before deleting.`,
          {
            reassignTo: [
              `Reassignment required for ${inUseCount} existing ${inUseCount === 1 ? "link" : "links"}`,
            ],
            count: [String(inUseCount)],
          },
        );
      }

      if (targetSlug === normalized) {
        throw new CategoryServiceError(
          "VALIDATION_ERROR",
          "Replacement category cannot be the category being deleted",
          {
            reassignTo: ["Choose a different category for reassignment"],
          },
        );
      }

      const targetRow = await findBySlug(targetSlug);
      if (!targetRow) {
        throw new CategoryServiceError(
          "VALIDATION_ERROR",
          `Target category "${targetSlug}" does not exist`,
          {
            reassignTo: [`Target category "${targetSlug}" does not exist`],
          },
        );
      }

      const now = new Date();
      await db.batch([
        db
          .update(links)
          .set({ category: targetSlug, updatedAt: now })
          .where(eq(links.category, normalized)),
        db.delete(categories).where(eq(categories.slug, normalized)),
      ]);
      invalidatePublicMetricsCache(db);

      return {
        deletedSlug: normalized,
        reassignedCount: inUseCount,
        reassignedTo: targetSlug,
      };
    }

    await db.delete(categories).where(eq(categories.slug, normalized));
    invalidatePublicMetricsCache(db);
    return {
      deletedSlug: normalized,
      reassignedCount: 0,
      reassignedTo: null,
    };
  }

  return {
    findBySlug,
    ensureDefaultCategories,
    assertCategoryExists,
    listCategories,
    listPublicCategories,
    createCategory,
    updateCategory,
    reorderCategories,
    deleteCategory,
  };
}

export type CategoryService = ReturnType<typeof createCategoryService>;
