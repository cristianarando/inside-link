import type { MetadataRoute } from "next";
import {
  DEFAULT_OG_PATH,
  HOME_OG_PATH,
  PROTECTED_OG_PATH,
  PUBLISHED_OG_PREFIX,
} from "@/lib/seo-assets";
import { getCanonicalBaseUrl } from "@/server/og/presentation";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getCanonicalBaseUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          `${HOME_OG_PATH}$`,
          `${DEFAULT_OG_PATH}$`,
          `${PROTECTED_OG_PATH}$`,
          `${PUBLISHED_OG_PREFIX}*/image.png$`,
        ],
        disallow: ["/admin", "/admin/", "/login", "/api/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
