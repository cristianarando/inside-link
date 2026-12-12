import { cache } from "react";
import type { SiteSettingsDTO } from "@/lib/types/link-dto";
import { buildDefaultSiteSettings, settingsService } from "./index";

export const getCachedSiteSettings = cache(
  async (): Promise<SiteSettingsDTO> => {
    try {
      return await settingsService.getSiteSettings();
    } catch {
      return buildDefaultSiteSettings();
    }
  },
);
