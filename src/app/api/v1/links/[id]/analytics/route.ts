import { NextResponse } from "next/server";
import { assertAdminApiSession } from "@/server/auth/session";
import {
  analyticsService,
  type AnalyticsRange,
  type AnalyticsService,
} from "@/server/services";

function parseRange(raw: string | null): AnalyticsRange {
  if (raw === "7d" || raw === "30d" || raw === "90d") return raw;
  return "30d";
}

export interface AnalyticsApiDeps {
  service?: AnalyticsService;
  checkAuth?: typeof assertAdminApiSession;
}

function isAnalyticsService(
  value: AnalyticsService | AnalyticsApiDeps,
): value is AnalyticsService {
  return typeof (value as AnalyticsService).getAnalyticsSummary === "function";
}

export async function handleGetLinkAnalytics(
  request: Request,
  id: string,
  serviceOrDeps: AnalyticsService | AnalyticsApiDeps = {},
): Promise<Response> {
  const deps: AnalyticsApiDeps = isAnalyticsService(serviceOrDeps)
    ? { service: serviceOrDeps }
    : serviceOrDeps;
  const checkAuth = deps.checkAuth ?? assertAdminApiSession;
  const guard = await checkAuth(request.headers);
  if (!guard.authorized) return guard.response;

  const service = deps.service ?? analyticsService;
  const url = new URL(request.url);
  const range = parseRange(url.searchParams.get("range"));

  const summary = await service.getAnalyticsSummary({
    linkId: id,
    range,
  });

  const headers = { "Cache-Control": "private, no-store" };

  if (!summary) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Link not found" } },
      { status: 404, headers },
    );
  }

  return NextResponse.json({ data: summary }, { status: 200, headers });
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params;
  return handleGetLinkAnalytics(request, id);
}
