/**
 * Link Data Transfer Object (DTO) contracts.
 * Pure client-safe TypeScript interfaces. Never expose `password_hash` or sensitive DB fields.
 */
import type {
  HubAppearance,
  HubCoverFit,
  HubHeroArtworkId,
  HubLayoutPresetId,
} from "../hub-appearance";
import type { ProWidgetsConfig } from "../pro-widgets";
import type { RoutingRule } from "../smart-routing";
import type {
  AmbientParticleMode,
  BackgroundStyle,
  CardStyle,
  DirectoryLayout,
  FontPairId,
  GlowIntensity,
  HeroStyle,
  LinkThemeOverride,
  ResolvedThemeTokens,
  SocialChipsStyle,
  StatusColor,
  SurfaceTone,
  ThemePresetId,
  TitleEffect,
} from "../themes";
import type { HubLinkItem } from "../validations/link.schema";

export type OgMode = "auto" | "custom" | "minimal";

export type LinkType = "DIRECT" | "HUB";
export type LinkCategory = string;

export interface CategoryDTO {
  slug: string;
  label: string;
  description: string | null;
  icon: string;
  sortOrder: number;
  isVisible: boolean;
  isSystem: boolean;
  totalLinksCount: number;
  publicLinksCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublicCategoryDTO {
  slug: string;
  label: string;
  description: string | null;
  icon: string;
  sortOrder: number;
  count: number;
}
export type LinkStatusFilter =
  | "all"
  | "active"
  | "inactive"
  | "expired"
  | "pinned";

export type LinkVisibilityFilter = "all" | "public" | "unlisted";
export type AdminViewMode = "grouped" | "grid" | "list";

export type LinkHealthStatus = "healthy" | "redirect" | "broken" | "timeout";

/** Complete link representation for the `/admin` dashboard. */
export interface LinkDTO {
  id: string;
  slug: string;
  shortUrl: string;
  type: LinkType;
  destinationUrl: string | null;
  redirectStatus: number;
  forwardQueryParams: boolean;
  hubLinks: HubLinkItem[] | null;
  title: string;
  description: string | null;
  ogImageUrl: string | null;
  ogMode: OgMode;
  category: LinkCategory;
  tags: string[];
  icon: string;
  isActive: boolean;
  isPublic: boolean;
  isPinned: boolean;
  sortOrder: number;
  isNoindex: boolean;
  hasPin: boolean;
  isAgeRestricted: boolean;
  isScheduled: boolean;
  startsAt: string | null;
  isExpired: boolean;
  expiresAt: string | null;
  expiredRedirectUrl: string | null;
  maxClicks: number | null;
  clicksCount: number;
  isCloaked: boolean;
  theme: LinkThemeOverride | null;
  hubAppearance: HubAppearance | null;
  routingRules: RoutingRule[];
  healthStatus: LinkHealthStatus | null;
  healthStatusCode: number | null;
  healthLatencyMs: number | null;
  healthCheckedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Reduced link representation for the public `/` directory (omits internal ULIDs, private destinations, caps, and metrics). */
export interface PublicLinkDTO {
  slug: string;
  shortUrl: string;
  type: LinkType;
  title: string;
  description: string | null;
  category: LinkCategory;
  tags: string[];
  icon: string;
  isPinned: boolean;
  sortOrder: number;
  hasPin: boolean;
  isAgeRestricted: boolean;
  isNoindex?: boolean;
  isCloaked?: boolean;
  isScheduled: boolean;
  startsAt: string | null;
  theme: LinkThemeOverride | null;
  coverImageUrl?: string | null;
  coverAlt?: string | null;
  coverFit?: HubCoverFit | null;
  heroArtwork?: HubHeroArtworkId | null;
  eyebrow?: string | null;
  layoutPreset?: HubLayoutPresetId | null;
}

export interface SocialLinkItem {
  id: string;
  platform: string;
  label: string;
  url: string;
  icon?: string;
}

export interface SiteSettingsDTO {
  id: "default";
  displayName: string;
  headline: string;
  bio: string;
  avatarUrl: string;
  statusText: string | null;
  statusColor: StatusColor;
  statusHref: string | null;
  themePreset: ThemePresetId | "custom";
  customAccentHex: string | null;
  surfaceTone: SurfaceTone;
  glowIntensity: GlowIntensity;
  cardStyle: CardStyle;
  directoryLayout: DirectoryLayout;
  showProjectThumbnails: boolean;
  backgroundStyle: BackgroundStyle;
  backgroundImageUrl: string | null;
  backgroundScrimOpacity: number;
  backgroundBlur: number;
  fontPair: FontPairId;
  ambientParticles: AmbientParticleMode;
  titleEffect: TitleEffect;
  heroStyle: HeroStyle;
  heroBannerUrl: string | null;
  socialChipsStyle: SocialChipsStyle;
  scrollAutoActivate: boolean;
  stickyMobileBar: boolean;
  vcardEnabled: boolean;
  proWidgets: ProWidgetsConfig;
  socialLinks: SocialLinkItem[];
  resolvedTheme: ResolvedThemeTokens;
  updatedAt: string;
}

export type BulkLinkAction =
  | "activate"
  | "pause"
  | "makePublic"
  | "makePrivate"
  | "setCategory"
  | "delete";

export interface BulkActionResult {
  action: BulkLinkAction;
  requestedCount: number;
  affectedCount: number;
}

export interface LinkBackupItem {
  slug: string;
  type: LinkType;
  destinationUrl: string | null;
  redirectStatus: number;
  forwardQueryParams: boolean;
  hubLinks: HubLinkItem[] | null;
  title: string;
  description: string | null;
  ogImageUrl: string | null;
  ogMode: OgMode;
  category: LinkCategory;
  tags: string[];
  icon: string;
  isActive: boolean;
  isPublic: boolean;
  isPinned: boolean;
  sortOrder?: number;
  isNoindex?: boolean;
  hasPin?: boolean;
  isAgeRestricted?: boolean;
  startsAt: string | null;
  expiresAt: string | null;
  expiredRedirectUrl: string | null;
  maxClicks: number | null;
  isCloaked: boolean;
  theme: LinkThemeOverride | null;
  hubAppearance?: HubAppearance | null;
  routingRules: RoutingRule[];
  createdAt?: string;
  updatedAt?: string;
}

export interface LinksBackupPayload {
  version: "2.0";
  exportedAt: string;
  count: number;
  links: LinkBackupItem[];
}

export type BackupConflictStrategy = "skip" | "update";

export interface BackupSlugPreviewItem {
  slug: string;
  title: string;
  category?: string;
  operation: "create" | "update" | "skip" | "error";
  errors?: string[];
  overwrittenFields?: string[];
}

export interface ImportLinksBackupResult {
  dryRun: boolean;
  totalIncoming: number;
  toCreate: number;
  toUpdate: number;
  toSkip: number;
  toError: number;
  created: number;
  updated: number;
  skipped: number;
  slugsPreview: BackupSlugPreviewItem[];
}

export interface PaginatedResult<T> {
  items: T[];
  nextCursor: string | null;
  hasNextPage: boolean;
}

export interface SlugAvailability {
  available: boolean;
  normalizedSlug: string;
  reason?: "RESERVED" | "INVALID" | "TAKEN";
  message?: string;
}
