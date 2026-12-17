import type { NextRequest } from "next/server";
import { assertAdminApiSession } from "@/server/auth/session";
import { categoryService } from "@/server/services";
import {
  CategoryServiceError,
  httpStatusForCategoryError,
  type CategoryService,
} from "@/server/services/category.service";

export interface CategoryApiDeps {
  service?: CategoryService;
  checkAuth?: typeof assertAdminApiSession;
}

export function handleCategoryError(err: unknown): Response {
  if (err instanceof CategoryServiceError) {
    return Response.json(
      {
        error: {
          code: err.code,
          message: err.message,
          details: err.details,
        },
      },
      { status: httpStatusForCategoryError(err.code) },
    );
  }

  return Response.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error while processing category.",
      },
    },
    { status: 500 },
  );
}

export async function handleListCategoriesGet(
  request: NextRequest | Request,
  deps: CategoryApiDeps = {},
): Promise<Response> {
  const checkAuth = deps.checkAuth ?? assertAdminApiSession;
  const auth = await checkAuth(request.headers);
  if (!auth.authorized) return auth.response;

  const service = deps.service ?? categoryService;
  try {
    const items = await service.listCategories();
    return Response.json(
      { data: items },
      { status: 200, headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    return handleCategoryError(err);
  }
}

export async function handleCreateCategoryPost(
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
    const created = await service.createCategory(body);
    return Response.json({ data: created }, { status: 201 });
  } catch (err) {
    return handleCategoryError(err);
  }
}

export async function GET(request: NextRequest): Promise<Response> {
  return handleListCategoriesGet(request);
}

export async function POST(request: NextRequest): Promise<Response> {
  return handleCreateCategoryPost(request);
}
