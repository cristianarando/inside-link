import type { NextRequest } from "next/server";
import { assertAdminApiSession } from "@/server/auth/session";
import { categoryService } from "@/server/services";
import { handleCategoryError, type CategoryApiDeps } from "../route";

export async function handleReorderCategoriesPost(
  request: NextRequest | Request,
  deps: CategoryApiDeps = {},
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

  const service = deps.service ?? categoryService;
  try {
    const items = await service.reorderCategories(body);
    return Response.json({ data: items }, { status: 200 });
  } catch (err) {
    return handleCategoryError(err);
  }
}

export async function POST(request: NextRequest): Promise<Response> {
  return handleReorderCategoriesPost(request);
}
