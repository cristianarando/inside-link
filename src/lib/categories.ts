import { z } from "zod";

export const HISTORICAL_CATEGORY_SLUGS = [
  "project",
  "social",
  "resource",
  "personal",
  "temporary",
] as const;

export const EXTENDED_CATEGORY_SLUGS = [
  "professional",
  "research",
  "security",
  "writing",
  "knowledge",
  "credentials",
] as const;

export const DEFAULT_CATEGORY_SLUGS = [
  ...HISTORICAL_CATEGORY_SLUGS,
  ...EXTENDED_CATEGORY_SLUGS,
] as const;

export type HistoricalCategorySlug = (typeof HISTORICAL_CATEGORY_SLUGS)[number];
export type ExtendedCategorySlug = (typeof EXTENDED_CATEGORY_SLUGS)[number];
export type DefaultCategorySlug = (typeof DEFAULT_CATEGORY_SLUGS)[number];

export interface SeedCategoryDefinition {
  slug: DefaultCategorySlug;
  label: string;
  description: string;
  icon: string;
  sortOrder: number;
  isVisible: boolean;
  isSystem: boolean;
}

export const SEEDED_CATEGORIES: readonly SeedCategoryDefinition[] = [
  {
    slug: "professional",
    label: "Professional",
    description: "Portfolio, curriculum vitae, and primary professional links.",
    icon: "briefcase",
    sortOrder: 10,
    isVisible: true,
    isSystem: false,
  },
  {
    slug: "project",
    label: "Projects",
    description:
      "Selected software systems, live applications, and open-source repositories.",
    icon: "folder-git-2",
    sortOrder: 20,
    isVisible: true,
    isSystem: true,
  },
  {
    slug: "knowledge",
    label: "Knowledge",
    description:
      "Reading paths, digital bookshelf, curated references, and mental models.",
    icon: "library",
    sortOrder: 30,
    isVisible: true,
    isSystem: false,
  },
  {
    slug: "writing",
    label: "Writing",
    description: "Technical essays, architectural deep dives, and RSS feeds.",
    icon: "pen-tool",
    sortOrder: 40,
    isVisible: true,
    isSystem: false,
  },
  {
    slug: "research",
    label: "Research",
    description:
      "Academic publications, applied investigations, and formal studies.",
    icon: "microscope",
    sortOrder: 50,
    isVisible: true,
    isSystem: false,
  },
  {
    slug: "security",
    label: "Security",
    description:
      "Authorized OWASP security assessments and application security notes.",
    icon: "shield-check",
    sortOrder: 60,
    isVisible: true,
    isSystem: false,
  },
  {
    slug: "credentials",
    label: "Credentials",
    description:
      "Academic degrees, engineering education, and verified certifications.",
    icon: "award",
    sortOrder: 70,
    isVisible: true,
    isSystem: false,
  },
  {
    slug: "resource",
    label: "Resources",
    description:
      "Developer tools, reference documentation, and technical guides.",
    icon: "book-open",
    sortOrder: 80,
    isVisible: true,
    isSystem: true,
  },
  {
    slug: "personal",
    label: "Personal",
    description: "Workspace hardware, engineering setup, and personal notes.",
    icon: "terminal",
    sortOrder: 90,
    isVisible: true,
    isSystem: true,
  },
  {
    slug: "social",
    label: "Social",
    description: "Verified engineering profiles and direct social channels.",
    icon: "users",
    sortOrder: 100,
    isVisible: true,
    isSystem: true,
  },
  {
    slug: "temporary",
    label: "Temporary",
    description: "Short-lived shares, scheduled drops, and expiring links.",
    icon: "clock",
    sortOrder: 110,
    isVisible: true,
    isSystem: true,
  },
] as const;

export const SEEDED_CATEGORY_MAP = Object.fromEntries(
  SEEDED_CATEGORIES.map((cat) => [cat.slug, cat]),
) as Record<DefaultCategorySlug, SeedCategoryDefinition>;

export const HISTORICAL_CATEGORY_SET = new Set<string>(
  HISTORICAL_CATEGORY_SLUGS,
);

export const RESERVED_CATEGORY_SLUGS = new Set<string>([
  "all",
  "admin",
  "api",
  "auth",
  "login",
  "logout",
  "signin",
  "signout",
  "settings",
  "analytics",
  "default",
  "unlock",
  "qr",
  "og",
  "health",
  "ping",
  "links",
  "hub",
  "null",
  "undefined",
]);

const CATEGORY_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function normalizeCategorySlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const CategorySlugSchema = z
  .string()
  .trim()
  .transform((val) => val.toLowerCase())
  .refine(
    (val) => val.length >= 2 && val.length <= 32,
    "Category slug must be between 2 and 32 characters",
  )
  .refine(
    (val) => CATEGORY_SLUG_REGEX.test(val),
    "Category slug must contain lowercase letters, digits, or single hyphens",
  )
  .refine(
    (val) => !RESERVED_CATEGORY_SLUGS.has(val),
    "This category slug is reserved",
  );

export function formatCategoryFallbackLabel(slug: string): string {
  const seeded = (
    SEEDED_CATEGORY_MAP as Record<string, SeedCategoryDefinition | undefined>
  )[slug];
  if (seeded) return seeded.label;
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
