import type { NextRequest } from "next/server";
import { assertAdminApiSession } from "@/server/auth/session";
import {
  portfolioSyncService,
  PortfolioSyncError,
  type PortfolioSyncService,
} from "@/server/services";

export interface SyncPreviewApiDeps {
  service?: PortfolioSyncService;
  checkAuth?: typeof assertAdminApiSession;
}

export async function handlePortfolioSyncPost(
  request: NextRequest | Request,
  deps: SyncPreviewApiDeps = {},
): Promise<Response> {
  const checkAuth = deps.checkAuth ?? assertAdminApiSession;
  const auth = await checkAuth(request.headers);
  if (!auth.authorized) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Request body is not valid JSON.",
        },
      },
      { status: 400 },
    );
  }

  const service = deps.service ?? portfolioSyncService;
  try {
    const result = await service.previewOrApplySync(body);
    return Response.json({ data: result }, { status: 200 });
  } catch (err) {
    if (err instanceof PortfolioSyncError) {
      return Response.json(
        {
          error: {
            code: err.code,
            message: err.message,
            details: err.details,
          },
        },
        { status: err.status },
      );
    }

    return Response.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "Internal server error during portfolio sync.",
        },
      },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest): Promise<Response> {
  return handlePortfolioSyncPost(request);
}
