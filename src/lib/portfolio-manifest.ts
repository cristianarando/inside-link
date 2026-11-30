import { z } from "zod";
import { CategorySlugSchema } from "./categories";
import { SafeEditorialImageUrlSchema } from "./hub-appearance";
import { SafeUrlSchema } from "./validations/link.schema";
import { SlugSchema } from "./validations/slug.schema";

const OptionalSafeUrlSchema = z.preprocess(
  (val) => (typeof val === "string" && val.trim() === "" ? null : val),
  SafeUrlSchema.optional().nullable(),
);

const OptionalEditorialImageUrlSchema = z.preprocess(
  (val) => (typeof val === "string" && val.trim() === "" ? null : val),
  SafeEditorialImageUrlSchema.optional().nullable(),
);

export const PortfolioManifestItemSchema = z.object({
  id: z.string().trim().min(1).max(64),
  slug: SlugSchema,
  locale: z.string().trim().min(2).max(10).default("en"),
  kind: z
    .enum(["project", "writing", "research", "resource", "professional"])
    .default("project"),
  linkType: z.enum(["HUB", "DIRECT"]).default("HUB"),
  title: z.string().trim().min(1).max(150),
  description: z.string().trim().max(500).optional().nullable(),
  canonicalUrl: SafeUrlSchema,
  repoUrl: OptionalSafeUrlSchema,
  demoUrl: OptionalSafeUrlSchema,
  focusNote: z.string().trim().max(160).optional().nullable(),
  eyebrow: z.preprocess(
    (val) => (typeof val === "string" && val.trim() === "" ? null : val),
    z.string().trim().max(80).optional().nullable(),
  ),
  coverImageUrl: OptionalEditorialImageUrlSchema,
  coverAlt: z.preprocess(
    (val) => (typeof val === "string" && val.trim() === "" ? null : val),
    z.string().trim().max(180).optional().nullable(),
  ),
  category: CategorySlugSchema.default("project"),
  tags: z
    .array(
      z
        .string()
        .trim()
        .min(1)
        .max(30)
        .transform((t) => t.toLowerCase()),
    )
    .max(10)
    .default([]),
  icon: z.string().trim().min(1).max(32).default("folder-git-2"),
  isPublic: z.boolean().default(true),
});

export const PortfolioManifestV1Schema = z.object({
  version: z.enum(["1.0", "1.1"]),
  generatedAt: z.string().trim().min(1).max(64),
  canonicalOrigin: SafeUrlSchema,
  items: z
    .array(PortfolioManifestItemSchema)
    .min(1, "Manifest must contain at least one item")
    .max(200, "Manifest cannot contain more than 200 items"),
});

export type PortfolioManifestItem = z.infer<typeof PortfolioManifestItemSchema>;
export type PortfolioManifestV1 = z.infer<typeof PortfolioManifestV1Schema>;
