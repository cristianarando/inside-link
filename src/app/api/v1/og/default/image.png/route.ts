import { buildOgPresentation } from "@/server/og/presentation";
import { PUBLIC_OG_CACHE_HEADERS, respondWithOg } from "@/server/og/response";

export const runtime = "nodejs";

export function GET() {
  return respondWithOg(buildOgPresentation(), PUBLIC_OG_CACHE_HEADERS);
}
