import type { NextRequest } from "next/server";
import { z } from "zod";
import { assertAdminApiSession } from "@/server/auth/session";
import { linkService } from "@/server/services";
import { handleLinkError, type AdminApiDeps } from "../route";

const ReorderLinksBodySchema = z.object({
  orderedIds: z
    .array(z.string().trim().min(1))
    .min(1, "At least one link ID is required")
    .max(200, "Cannot reorder more than 200 links at once"),
});

export async function handleReorderLinksPost(
  request: NextRequest | Request,
  deps: AdminApiDeps = {},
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

  const parsed = ReorderLinksBodySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid reorder payload.",
          details: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 },
    );
  }

  const service = deps.service ?? linkService;
  try {
    const updated = await service.reorderLinks(parsed.data.orderedIds);
    return Response.json({ data: updated }, { status: 200 });
  } catch (err) {
    return handleLinkError(err);
  }
}

export async function POST(request: NextRequest): Promise<Response> {
  return handleReorderLinksPost(request);
}
