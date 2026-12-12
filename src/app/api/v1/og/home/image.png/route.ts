import { buildHomeOgPresentation } from "@/server/og/presentation";
import { PUBLIC_OG_CACHE_HEADERS, respondWithOg } from "@/server/og/response";
import { buildDefaultSiteSettings, settingsService } from "@/server/services";

export const runtime = "nodejs";

export async function GET() {
  const settings = await settingsService
    .getSiteSettings()
    .catch(() => buildDefaultSiteSettings());

  return respondWithOg(
    buildHomeOgPresentation(settings),
    PUBLIC_OG_CACHE_HEADERS,
    {
      displayName: settings.displayName,
      headline: settings.headline,
    },
  );
}
