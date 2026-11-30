import type { NextRequest } from "next/server";
import { assertAdminApiSession } from "@/server/auth/session";
import { categoryService } from "@/server/services";
import { handleCategoryError, type CategoryApiDeps } from "../route";

export async function handleUpdateCategoryPatch(
  request: NextRequest | Request,
  slug: string,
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
    const updated = await service.updateCategory(slug, body);
    return Response.json({ data: updated }, { status: 200 });
  } catch (err) {
    return handleCategoryError(err);
  }
}

export async function handleDeleteCategory(
  request: NextRequest | Request,
  slug: string,
  deps: CategoryApiDeps = {},
): Promise<Response> {
  const checkAuth = deps.checkAuth ?? assertAdminApiSession;
  const auth = await checkAuth(request.headers);
  if (!auth.authorized) return auth.response;

  const url = new URL(request.url);
  const options: { reassignTo?: string } = {};
  const queryReassign = url.searchParams.get("reassignTo");
  if (queryReassign) {
    options.reassignTo = queryReassign;
  } else {
    try {
      const text = await request.text();
      if (text.trim()) {
        const parsed = JSON.parse(text) as Record<string, unknown>;
        if (typeof parsed?.reassignTo === "string") {
          options.reassignTo = parsed.reassignTo;
        }
      }
    } catch {
      return Response.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid JSON body in delete request.",
          },
        },
        { status: 400 },
      );
    }
  }

  const service = deps.service ?? categoryService;
  try {
    const result = await service.deleteCategory(slug, options);
    return Response.json({ data: result }, { status: 200 });
  } catch (err) {
    return handleCategoryError(err);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug } = await context.params;
  return handleUpdateCategoryPatch(request, slug);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug } = await context.params;
  return handleDeleteCategory(request, slug);
}
