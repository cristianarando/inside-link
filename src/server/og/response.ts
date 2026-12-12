import { allowsRichPreview } from "@/lib/publication-policy";
import type { LinkService } from "@/server/services/link.service";
import type { SettingsService } from "@/server/services/settings.service";
import { renderOgImage, type OgAuthorInfo } from "./card";
import {
  buildOgPresentation,
  ogRevision,
  type OgPresentation,
} from "./presentation";

export const PUBLIC_OG_CACHE_HEADERS = {
  "Cache-Control":
    "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
  "CDN-Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
  "Vercel-CDN-Cache-Control":
    "public, s-maxage=3600, stale-while-revalidate=86400",
} as const;

const noStore = {
  "Cache-Control": "private, no-store",
  "Vercel-CDN-Cache-Control": "no-store",
  "CDN-Cache-Control": "no-store",
};

export async function respondWithOg(
  card: OgPresentation,
  headers: HeadersInit = noStore,
  author?: OgAuthorInfo,
) {
  try {
    const png = await renderOgImage(card, headers, author).arrayBuffer();
    return new Response(png, {
      headers: {
        ...headers,
        "Content-Type": "image/png",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    console.error("InsideLink OG rendering failed");
    return new Response(null, { status: 503, headers: noStore });
  }
}

export async function handleOgGet(
  request: Request,
  id: string,
  revision: string,
  service: Pick<LinkService, "getLinkForPublication">,
  settingsSvc?: Pick<SettingsService, "getSiteSettings">,
): Promise<Response> {
  const notFound = () => new Response(null, { status: 404, headers: noStore });
  if (!/^[0-9A-HJKMNP-TV-Z]{26}$/i.test(id) || !/^[a-f0-9]{32}$/.test(revision))
    return notFound();

  try {
    const publication = await service.getLinkForPublication(id);
    if (
      !publication ||
      !allowsRichPreview(publication.link, publication.categoryVisible)
    )
      return notFound();
    const card = buildOgPresentation(publication.link);
    if (ogRevision(card) !== revision) return notFound();
    const etag = `W/"${revision}"`;
    const headers = {
      ...noStore,
      ETag: etag,
      "X-Content-Type-Options": "nosniff",
    };
    const validators = request.headers
      .get("if-none-match")
      ?.split(",")
      .map((value) => value.trim().replace(/^W\//, ""));
    if (validators?.includes(etag.slice(2)) || validators?.includes("*")) {
      return new Response(null, { status: 304, headers });
    }
    const siteSettings = settingsSvc
      ? await settingsSvc.getSiteSettings().catch(() => null)
      : null;
    return await respondWithOg(
      card,
      headers,
      siteSettings
        ? {
            displayName: siteSettings.displayName,
            headline: siteSettings.headline,
          }
        : undefined,
    );
  } catch {
    console.error("InsideLink OG lookup failed");
  }
  return new Response(null, { status: 503, headers: noStore });
}
