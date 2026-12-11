import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { createAgeGateCookieHeader } from "@/server/crypto/pin-token";
import { db } from "@/server/db";
import { links } from "@/server/db/schema";
import type { AppDatabase } from "@/server/services";

export async function handleAgeConfirmPost(
  request: Request,
  slug: string,
  deps: { db: AppDatabase; now?: Date } = { db },
): Promise<Response> {
  const normalizedSlug = slug.trim().toLowerCase();
  const rows = await deps.db
    .select()
    .from(links)
    .where(eq(links.slug, normalizedSlug))
    .limit(1);
  const row = rows[0];

  if (!row) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Short link not found" } },
      { status: 404 },
    );
  }

  const now = deps.now ?? new Date();
  if (
    !row.isActive ||
    (row.expiresAt && row.expiresAt.getTime() <= now.getTime()) ||
    (row.maxClicks !== null && row.clicksCount >= row.maxClicks)
  ) {
    return NextResponse.json(
      {
        error: {
          code: "LINK_INACTIVE_OR_EXPIRED",
          message: "This link is no longer active",
        },
      },
      { status: 410 },
    );
  }

  if (row.startsAt && row.startsAt.getTime() > now.getTime()) {
    return NextResponse.json(
      {
        error: {
          code: "LINK_SCHEDULED",
          message: "This link is scheduled and has not launched yet",
        },
      },
      { status: 403 },
    );
  }

  const cookieHeader = createAgeGateCookieHeader(row.id, now);
  const wantsJson =
    request.headers.get("accept")?.includes("application/json") ||
    request.headers.get("content-type")?.includes("application/json");

  if (wantsJson) {
    return NextResponse.json(
      {
        data: {
          unlocked: true,
          slug: row.slug,
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "private, no-store",
          "Set-Cookie": cookieHeader,
        },
      },
    );
  }

  return new Response(null, {
    status: 303,
    headers: {
      Location: `/${encodeURIComponent(row.slug)}`,
      "Cache-Control": "private, no-store",
      "Set-Cookie": cookieHeader,
    },
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug } = await context.params;
  return handleAgeConfirmPost(request, slug);
}
