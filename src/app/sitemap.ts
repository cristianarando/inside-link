import type { MetadataRoute } from "next";
import { getCanonicalBaseUrl } from "@/server/og/presentation";
import { linkService } from "@/server/services";

// A visibility change must be reflected on the next request, not at the next deployment.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getCanonicalBaseUrl().replace(/\/+$/, "");
  const rootEntry: MetadataRoute.Sitemap[number] = {
    url: baseUrl,
    changeFrequency: "weekly",
    priority: 1,
  };

  try {
    const hubLinks = await linkService.listSitemapHubLinks();
    const hubEntries: MetadataRoute.Sitemap = hubLinks.map((item) => ({
      url: `${baseUrl}/${encodeURIComponent(item.slug)}`,
      lastModified: item.updatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    return [rootEntry, ...hubEntries];
  } catch {
    return [rootEntry];
  }
}
