import { db } from "../db";
import { createAnalyticsService } from "./analytics.service";
import { createCategoryService } from "./category.service";
import { createLinkService } from "./link.service";
import { createPortfolioSyncService } from "./portfolio-sync.service";
import { createResolutionService } from "./resolution.service";
import { createSettingsService } from "./settings.service";

export const categoryService = createCategoryService(db);
export const linkService = createLinkService(db);
export const portfolioSyncService = createPortfolioSyncService(db);
export const resolutionService = createResolutionService(db);
export const analyticsService = createAnalyticsService(db);
export const settingsService = createSettingsService(db);

export * from "./category.service";
export * from "./link.service";
export * from "./portfolio-sync.service";
export * from "./resolution.service";
export * from "./analytics.service";
export * from "./metadata.service";
export * from "./settings.service";
export * from "./github-repo.service";
