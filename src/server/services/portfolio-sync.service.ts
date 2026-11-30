import { lookup as dnsLookup } from "node:dns/promises";
import { eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { env } from "@/lib/env";
import {
  normalizeHubAppearance,
  safeParseHubAppearance,
  type HubAppearance,
} from "@/lib/hub-appearance";
import { buildProjectShowcaseBlocks } from "@/lib/hub-templates";
import {
  PortfolioManifestV1Schema,
  type PortfolioManifestItem,
  type PortfolioManifestV1,
} from "@/lib/portfolio-manifest";
import {
  LinkCategorySchema,
  type HubLinkItem,
  HubLinkItemSchema,
} from "@/lib/validations/link.schema";
import { categories, links, type Link } from "../db/schema";
import { createLinkService, type AppDatabase } from "./link.service";
import {
  assertSafeMetadataUrl,
  MetadataServiceError,
  type LookupAddressFn,
} from "./metadata.service";

const MAX_MANIFEST_BYTES = 256 * 1024;
const MANIFEST_TIMEOUT_MS = 4000;
const MAX_REDIRECT_HOPS = 2;

export type SyncItemStatus = "new" | "unchanged" | "conflict";

export interface SyncFieldDiff {
  field: string;
  currentValue: string | null;
  incomingValue: string | null;
}

export interface PortfolioSyncPreviewItem {
  id: string;
  slug: string;
  title: string;
  linkType: "HUB" | "DIRECT";
  category: string;
  status: SyncItemStatus;
  diffs: SyncFieldDiff[];
  incomingPayload: {
    title: string;
    description: string | null;
    destinationUrl: string | null;
    hubLinks: HubLinkItem[] | null;
    hubAppearance: HubAppearance | null;
    category: string;
    tags: string[];
    icon: string;
    isPublic: boolean;
  };
}

export interface PortfolioSyncResult {
  applied: boolean;
  source: string;
  manifestVersion: "1.0" | "1.1";
  totalItems: number;
  newCount: number;
  unchangedCount: number;
  conflictCount: number;
  appliedCreatedCount: number;
  appliedUpdatedCount: number;
  items: PortfolioSyncPreviewItem[];
}

export class PortfolioSyncError extends Error {
  readonly code: "VALIDATION_ERROR" | "SSRF_BLOCKED" | "FETCH_FAILED";
  readonly status: number;
  readonly details?: Record<string, string[]>;

  constructor(
    code: "VALIDATION_ERROR" | "SSRF_BLOCKED" | "FETCH_FAILED",
    message: string,
    status: number,
    details?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "PortfolioSyncError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export interface FetchManifestDeps {
  fetchFn?: typeof fetch;
  lookupFn?: LookupAddressFn;
  allowedHosts?: string[];
}

const SyncPreviewRequestSchema = z.object({
  manifestUrl: z.string().trim().url().optional(),
  manifest: z.record(z.unknown()).optional(),
  apply: z.boolean().default(false),
  approvedSlugs: z.array(z.string().trim().min(1)).max(200).optional(),
});

const HubLinksArraySchema = z.array(HubLinkItemSchema);

function getDefaultAllowedHosts(): string[] {
  const hosts = new Set<string>([
    "cristianarando.dev",
    "www.cristianarando.dev",
  ]);
  try {
    const portfolioHost = new URL(env.NEXT_PUBLIC_PORTFOLIO_URL).hostname
      .trim()
      .toLowerCase();
    if (portfolioHost) hosts.add(portfolioHost);
  } catch {
    // Keep defaults
  }
  return Array.from(hosts);
}

async function validateManifestUrl(
  rawUrl: string,
  allowedHosts: Set<string>,
  lookupFn: LookupAddressFn,
): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new PortfolioSyncError(
      "VALIDATION_ERROR",
      "Manifest URL must be valid",
      400,
    );
  }

  if (parsed.protocol !== "https:") {
    throw new PortfolioSyncError(
      "SSRF_BLOCKED",
      "Manifest URL must use HTTPS",
      400,
    );
  }

  if (parsed.username || parsed.password) {
    throw new PortfolioSyncError(
      "VALIDATION_ERROR",
      "Manifest URL must not contain credentials",
      400,
    );
  }

  const hostLower = parsed.hostname.trim().toLowerCase().replace(/\.+$/, "");
  if (!allowedHosts.has(hostLower)) {
    throw new PortfolioSyncError(
      "SSRF_BLOCKED",
      `Manifest host "${hostLower}" is not in the allowlisted portfolio origins`,
      400,
    );
  }

  try {
    return await assertSafeMetadataUrl(rawUrl, lookupFn);
  } catch (err) {
    if (err instanceof MetadataServiceError) {
      throw new PortfolioSyncError(err.code, err.message, err.status);
    }
    throw new PortfolioSyncError(
      "FETCH_FAILED",
      "Manifest URL validation failed",
      400,
    );
  }
}

async function readBoundedText(
  response: Response,
  maxBytes: number,
): Promise<string> {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let total = 0;
  let text = "";

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new PortfolioSyncError(
          "VALIDATION_ERROR",
          `Manifest response exceeds ${maxBytes} bytes limit`,
          413,
        );
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return text;
  } finally {
    reader.releaseLock();
  }
}

export async function fetchSafePortfolioManifest(
  manifestUrl: string,
  deps: FetchManifestDeps = {},
): Promise<PortfolioManifestV1> {
  const fetchFn = deps.fetchFn ?? fetch;
  const lookupFn = deps.lookupFn ?? dnsLookup;
  const allowedHosts = new Set(
    (deps.allowedHosts ?? getDefaultAllowedHosts()).map((h) =>
      h.trim().toLowerCase(),
    ),
  );

  let currentUrl = manifestUrl;
  for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop++) {
    await validateManifestUrl(currentUrl, allowedHosts, lookupFn);

    let res: Response;
    try {
      res = await fetchFn(currentUrl, {
        method: "GET",
        redirect: "manual",
        signal: AbortSignal.timeout(MANIFEST_TIMEOUT_MS),
        headers: {
          Accept: "application/json",
          "User-Agent": "InsideLink-Manifest-Sync/2.0",
        },
      });
    } catch {
      throw new PortfolioSyncError(
        "FETCH_FAILED",
        "Failed to fetch portfolio manifest within timeout",
        502,
      );
    }

    if (res.status >= 300 && res.status < 400) {
      await res.body?.cancel();
      const location = res.headers.get("location");
      if (!location || hop >= MAX_REDIRECT_HOPS) {
        throw new PortfolioSyncError(
          "SSRF_BLOCKED",
          "Too many or invalid redirects while fetching manifest",
          400,
        );
      }
      currentUrl = new URL(location, currentUrl).toString();
      continue;
    }

    if (!res.ok) {
      await res.body?.cancel();
      throw new PortfolioSyncError(
        "FETCH_FAILED",
        `Manifest host returned HTTP ${res.status}`,
        502,
      );
    }

    const rawText = await readBoundedText(res, MAX_MANIFEST_BYTES);
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      throw new PortfolioSyncError(
        "VALIDATION_ERROR",
        "Manifest response is not valid JSON",
        400,
      );
    }

    const schemaResult = PortfolioManifestV1Schema.safeParse(parsedJson);
    if (!schemaResult.success) {
      throw new PortfolioSyncError(
        "VALIDATION_ERROR",
        "Manifest payload does not match v1.0 schema",
        400,
        {
          manifest: schemaResult.error.issues.map(
            (i) => `${i.path.join(".") || "manifest"}: ${i.message}`,
          ),
        },
      );
    }

    return schemaResult.data;
  }

  throw new PortfolioSyncError("FETCH_FAILED", "Manifest fetch aborted", 502);
}

function parseExistingHubBlocks(raw: string | null): HubLinkItem[] {
  if (!raw) return [];
  try {
    const parsed = HubLinksArraySchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

function buildIncomingForManifestItem(
  item: PortfolioManifestItem,
  existingRow: Link | undefined,
): PortfolioSyncPreviewItem["incomingPayload"] {
  const existingBlocks = existingRow
    ? parseExistingHubBlocks(existingRow.hubLinksJson)
    : [];

  if (item.linkType === "DIRECT") {
    return {
      title: item.title.trim(),
      description: item.description?.trim() || null,
      destinationUrl: item.canonicalUrl,
      hubLinks: null,
      hubAppearance: null,
      category: item.category,
      tags: Array.from(new Set(item.tags)),
      icon: item.icon || "globe",
      isPublic: item.isPublic,
    };
  }

  const generatedCoreBlocks = buildProjectShowcaseBlocks({
    demoUrl: item.demoUrl,
    caseStudyUrl: item.canonicalUrl,
    repoUrl: item.repoUrl,
    focusNote: item.focusNote,
    existingBlocks,
    preserveExistingIds: true,
  });

  // Preserve any custom/extra HUB blocks already maintained manually in InsideLink.
  const coreIds = new Set(generatedCoreBlocks.map((b) => b.id));
  const extraManualBlocks = existingBlocks.filter((b) => !coreIds.has(b.id));
  const mergedBlocks = [...generatedCoreBlocks, ...extraManualBlocks].slice(
    0,
    12,
  );

  // Preserve manual cover overrides if already set in InsideLink.
  const existingAppearance = existingRow
    ? safeParseHubAppearance(existingRow.hubAppearanceJson)
    : null;
  let nextAppearance: HubAppearance | null = existingAppearance;
  if (
    !existingAppearance?.coverImageUrl &&
    (item.coverImageUrl || item.eyebrow)
  ) {
    nextAppearance = normalizeHubAppearance({
      ...existingAppearance,
      coverImageUrl:
        item.coverImageUrl ?? existingAppearance?.coverImageUrl ?? null,
      coverAlt:
        item.coverAlt ??
        existingAppearance?.coverAlt ??
        (item.coverImageUrl ? `${item.title.trim()} project cover` : null),
      coverTargetUrl:
        existingAppearance?.coverTargetUrl ??
        (item.coverImageUrl ? item.demoUrl || item.canonicalUrl : null),
      eyebrow: existingAppearance?.eyebrow ?? item.eyebrow ?? null,
      layout: existingAppearance?.layout ?? "showcase",
    });
  }

  return {
    title: item.title.trim(),
    description: item.description?.trim() || null,
    destinationUrl: null,
    hubLinks: mergedBlocks,
    hubAppearance: nextAppearance,
    category: item.category,
    tags: Array.from(new Set(item.tags)),
    icon: item.icon || "folder-git-2",
    isPublic: item.isPublic,
  };
}

function computeDiffs(
  existing: Link,
  incoming: PortfolioSyncPreviewItem["incomingPayload"],
  incomingType: "HUB" | "DIRECT",
): SyncFieldDiff[] {
  const diffs: SyncFieldDiff[] = [];
  if (existing.type !== incomingType) {
    diffs.push({
      field: "type",
      currentValue: existing.type,
      incomingValue: incomingType,
    });
  }
  if (existing.title !== incoming.title) {
    diffs.push({
      field: "title",
      currentValue: existing.title,
      incomingValue: incoming.title,
    });
  }
  if ((existing.description ?? null) !== incoming.description) {
    diffs.push({
      field: "description",
      currentValue: existing.description ?? null,
      incomingValue: incoming.description,
    });
  }
  if ((existing.destinationUrl ?? null) !== incoming.destinationUrl) {
    diffs.push({
      field: "destinationUrl",
      currentValue: existing.destinationUrl ?? null,
      incomingValue: incoming.destinationUrl,
    });
  }
  const incomingHubJson = incoming.hubLinks
    ? JSON.stringify(incoming.hubLinks)
    : null;
  if ((existing.hubLinksJson ?? null) !== incomingHubJson) {
    diffs.push({
      field: "hubLinks",
      currentValue: `${parseExistingHubBlocks(existing.hubLinksJson).length} blocks`,
      incomingValue: `${incoming.hubLinks?.length ?? 0} blocks`,
    });
  }
  const existingAppearance = safeParseHubAppearance(existing.hubAppearanceJson);
  const existingAppearanceJson = existingAppearance
    ? JSON.stringify(existingAppearance)
    : null;
  const incomingAppearanceJson = incoming.hubAppearance
    ? JSON.stringify(incoming.hubAppearance)
    : null;
  if (existingAppearanceJson !== incomingAppearanceJson) {
    diffs.push({
      field: "hubAppearance",
      currentValue: existingAppearance?.coverImageUrl ?? null,
      incomingValue: incoming.hubAppearance?.coverImageUrl ?? null,
    });
  }
  if (existing.category !== incoming.category) {
    diffs.push({
      field: "category",
      currentValue: existing.category,
      incomingValue: incoming.category,
    });
  }
  if (existing.tagsJson !== JSON.stringify(incoming.tags)) {
    diffs.push({
      field: "tags",
      currentValue: existing.tagsJson,
      incomingValue: JSON.stringify(incoming.tags),
    });
  }
  if (existing.isPublic !== incoming.isPublic) {
    diffs.push({
      field: "isPublic",
      currentValue: String(existing.isPublic),
      incomingValue: String(incoming.isPublic),
    });
  }
  return diffs;
}

export function createPortfolioSyncService(
  db: AppDatabase,
  fetchDeps: FetchManifestDeps = {},
) {
  const linkService = createLinkService(db);

  async function previewOrApplySync(
    rawInput: unknown,
  ): Promise<PortfolioSyncResult> {
    if (
      typeof rawInput !== "object" ||
      rawInput === null ||
      Array.isArray(rawInput)
    ) {
      throw new PortfolioSyncError(
        "VALIDATION_ERROR",
        "Request body must be a JSON object",
        400,
      );
    }

    const parsedBody = SyncPreviewRequestSchema.safeParse(rawInput);
    if (!parsedBody.success) {
      throw new PortfolioSyncError(
        "VALIDATION_ERROR",
        "Invalid sync request payload",
        400,
      );
    }

    const {
      manifestUrl,
      manifest: inlineManifest,
      apply,
      approvedSlugs,
    } = parsedBody.data;

    let validatedManifest: PortfolioManifestV1;
    let sourceLabel = "inline-json";

    if (manifestUrl) {
      validatedManifest = await fetchSafePortfolioManifest(
        manifestUrl,
        fetchDeps,
      );
      sourceLabel = manifestUrl;
    } else if (inlineManifest) {
      const schemaRes = PortfolioManifestV1Schema.safeParse(inlineManifest);
      if (!schemaRes.success) {
        throw new PortfolioSyncError(
          "VALIDATION_ERROR",
          "Inline manifest does not match v1.0 schema",
          400,
          {
            manifest: schemaRes.error.issues.map(
              (i) => `${i.path.join(".") || "manifest"}: ${i.message}`,
            ),
          },
        );
      }
      validatedManifest = schemaRes.data;
    } else {
      throw new PortfolioSyncError(
        "VALIDATION_ERROR",
        "Provide either `manifestUrl` or an inline `manifest` object",
        400,
      );
    }

    const seenSlugs = new Set<string>();
    for (const item of validatedManifest.items) {
      if (seenSlugs.has(item.slug)) {
        throw new PortfolioSyncError(
          "VALIDATION_ERROR",
          `Manifest contains duplicate slug "${item.slug}"`,
          400,
        );
      }
      seenSlugs.add(item.slug);
    }

    const categoryRows = await db
      .select({ slug: categories.slug })
      .from(categories);
    const catalogSet = new Set(categoryRows.map((c) => c.slug));

    const targetSlugs = validatedManifest.items.map((i) => i.slug);
    const existingRows =
      targetSlugs.length > 0
        ? await db.select().from(links).where(inArray(links.slug, targetSlugs))
        : [];
    const existingBySlug = new Map(existingRows.map((r) => [r.slug, r]));

    const previewItems: PortfolioSyncPreviewItem[] = [];
    let newCount = 0;
    let unchangedCount = 0;
    let conflictCount = 0;

    for (const item of validatedManifest.items) {
      const normalizedCategory = LinkCategorySchema.safeParse(item.category);
      const safeCategory =
        normalizedCategory.success && catalogSet.has(normalizedCategory.data)
          ? normalizedCategory.data
          : "project";

      const safeItem = { ...item, category: safeCategory };
      const existingRow = existingBySlug.get(safeItem.slug);
      const incoming = buildIncomingForManifestItem(safeItem, existingRow);

      if (!existingRow) {
        newCount++;
        previewItems.push({
          id: safeItem.id,
          slug: safeItem.slug,
          title: incoming.title,
          linkType: safeItem.linkType,
          category: safeCategory,
          status: "new",
          diffs: [],
          incomingPayload: incoming,
        });
      } else {
        const diffs = computeDiffs(existingRow, incoming, safeItem.linkType);
        const status: SyncItemStatus =
          diffs.length === 0 ? "unchanged" : "conflict";
        if (status === "unchanged") unchangedCount++;
        else conflictCount++;

        previewItems.push({
          id: safeItem.id,
          slug: safeItem.slug,
          title: incoming.title,
          linkType: safeItem.linkType,
          category: safeCategory,
          status,
          diffs,
          incomingPayload: incoming,
        });
      }
    }

    let appliedCreatedCount = 0;
    let appliedUpdatedCount = 0;

    if (apply) {
      const approvedSet = new Set(
        (approvedSlugs ?? []).map((s) => s.trim().toLowerCase()),
      );

      for (const preview of previewItems) {
        if (!approvedSet.has(preview.slug) || preview.status === "unchanged") {
          continue;
        }

        const existingRow = existingBySlug.get(preview.slug);
        if (!existingRow) {
          await linkService.createLink({
            slug: preview.slug,
            type: preview.linkType,
            title: preview.incomingPayload.title,
            description: preview.incomingPayload.description,
            destinationUrl: preview.incomingPayload.destinationUrl,
            hubLinks: preview.incomingPayload.hubLinks,
            hubAppearance: preview.incomingPayload.hubAppearance,
            category: preview.incomingPayload.category,
            tags: preview.incomingPayload.tags,
            icon: preview.incomingPayload.icon,
            isPublic: preview.incomingPayload.isPublic,
            isActive: true,
            redirectStatus: 307,
            forwardQueryParams: false,
          });
          appliedCreatedCount++;
        } else {
          // Preserve id, passwordHash, clicksCount, click_events, isPinned, and sortOrder.
          await db
            .update(links)
            .set({
              type: preview.linkType,
              title: preview.incomingPayload.title,
              description: preview.incomingPayload.description,
              destinationUrl: preview.incomingPayload.destinationUrl,
              hubLinksJson: preview.incomingPayload.hubLinks
                ? JSON.stringify(preview.incomingPayload.hubLinks)
                : null,
              hubAppearanceJson: preview.incomingPayload.hubAppearance
                ? JSON.stringify(preview.incomingPayload.hubAppearance)
                : null,
              category: preview.incomingPayload.category,
              tagsJson: JSON.stringify(preview.incomingPayload.tags),
              icon: preview.incomingPayload.icon,
              isPublic: preview.incomingPayload.isPublic,
              updatedAt: new Date(),
            })
            .where(eq(links.id, existingRow.id));
          appliedUpdatedCount++;
        }
      }
    }

    return {
      applied: apply,
      source: sourceLabel,
      manifestVersion: validatedManifest.version,
      totalItems: previewItems.length,
      newCount,
      unchangedCount,
      conflictCount,
      appliedCreatedCount,
      appliedUpdatedCount,
      items: previewItems,
    };
  }

  return {
    previewOrApplySync,
  };
}

export type PortfolioSyncService = ReturnType<
  typeof createPortfolioSyncService
>;
