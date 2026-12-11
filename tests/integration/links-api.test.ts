import { describe, it, expect, beforeEach } from "vitest";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import * as schema from "@/server/db/schema";
import { createLinkService } from "@/server/services/link.service";
import {
  handleCreateLinkPost,
  handleListLinksGet,
  type AdminApiDeps,
} from "@/app/api/v1/links/route";
import { handleCheckSlugGet } from "@/app/api/v1/links/check-slug/route";
import {
  handleDeleteLinkDelete,
  handleGetLinkByIdGet,
  handleUpdateLinkPatch,
} from "@/app/api/v1/links/[id]/route";

async function setup() {
  const client = createClient({ url: ":memory:" });
  await client.execute("PRAGMA foreign_keys = ON;");
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: "./src/server/db/migrations" });
  const service = createLinkService(db);

  const authorizedDeps: AdminApiDeps = {
    service,
    checkAuth: async () => ({
      authorized: true as const,
      session: {
        user: {
          id: "usr_owner",
          name: "Cristian Arando",
          email: "cristian@example.com",
          emailVerified: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        session: {
          id: "sess_owner",
          userId: "usr_owner",
          token: "tok_owner",
          expiresAt: new Date(Date.now() + 3600_000),
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      },
    }),
  };

  return { client, db, service, authorizedDeps };
}

describe("Admin Links API Route Handlers (/api/v1/links/*)", () => {
  let ctx: Awaited<ReturnType<typeof setup>>;

  beforeEach(async () => {
    ctx = await setup();
  });

  it("rejects all unauthenticated requests with 401 Unauthorized", async () => {
    const unauthDeps: AdminApiDeps = { service: ctx.service };

    const getRes = await handleListLinksGet(
      new Request("https://cristianarando.dev/api/v1/links"),
      unauthDeps,
    );
    expect(getRes.status).toBe(401);

    const postRes = await handleCreateLinkPost(
      new Request("https://cristianarando.dev/api/v1/links", {
        method: "POST",
        body: JSON.stringify({
          title: "Test",
          destinationUrl: "https://example.com",
        }),
      }),
      unauthDeps,
    );
    expect(postRes.status).toBe(401);

    const checkRes = await handleCheckSlugGet(
      new Request(
        "https://cristianarando.dev/api/v1/links/check-slug?slug=github",
      ),
      unauthDeps,
    );
    expect(checkRes.status).toBe(401);

    const getOneUnauthRes = await handleGetLinkByIdGet(
      new Request(
        "https://cristianarando.dev/api/v1/links/01J00000000000000000000000",
      ),
      "01J00000000000000000000000",
      unauthDeps,
    );
    expect(getOneUnauthRes.status).toBe(401);

    const patchRes = await handleUpdateLinkPatch(
      new Request(
        "https://cristianarando.dev/api/v1/links/01J00000000000000000000000",
        {
          method: "PATCH",
          body: JSON.stringify({ isActive: false }),
        },
      ),
      "01J00000000000000000000000",
      unauthDeps,
    );
    expect(patchRes.status).toBe(401);

    const delRes = await handleDeleteLinkDelete(
      new Request(
        "https://cristianarando.dev/api/v1/links/01J00000000000000000000000",
        {
          method: "DELETE",
        },
      ),
      "01J00000000000000000000000",
      unauthDeps,
    );
    expect(delRes.status).toBe(401);
  });

  it("completes the full owner workflow: POST -> check-slug -> GET paginated -> PATCH -> DELETE", async () => {
    // 1. POST create link
    const createRes = await handleCreateLinkPost(
      new Request("https://cristianarando.dev/api/v1/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: "Travel Guide Project",
          title: "Travel Guide",
          type: "DIRECT",
          destinationUrl: "https://github.com/cristianarando/travel-guide",
          category: "project",
          tags: ["travel", "nextjs"],
        }),
      }),
      ctx.authorizedDeps,
    );
    expect(createRes.status).toBe(201);
    const created = await createRes.json();
    expect(created.slug).toBe("travel-guide-project");

    // 2. Attempt creating with reserved route -> 422 SLUG_RESERVED
    const reservedRes = await handleCreateLinkPost(
      new Request("https://links.cristianarando.dev/api/v1/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: "admin",
          title: "Admin",
          destinationUrl: "https://example.com",
        }),
      }),
      ctx.authorizedDeps,
    );
    expect(reservedRes.status).toBe(422);
    const reservedBody = await reservedRes.json();
    expect(reservedBody.error.code).toBe("SLUG_RESERVED");

    // 3. Attempt creating duplicate slug -> 409 SLUG_ALREADY_EXISTS
    const dupRes = await handleCreateLinkPost(
      new Request("https://cristianarando.dev/api/v1/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: "travel-guide-project",
          title: "Duplicate",
          destinationUrl: "https://example.com",
        }),
      }),
      ctx.authorizedDeps,
    );
    expect(dupRes.status).toBe(409);

    // 4. check-slug: taken, excluded self, and auto-generated
    const takenCheck = await handleCheckSlugGet(
      new Request(
        "https://cristianarando.dev/api/v1/links/check-slug?slug=travel-guide-project",
      ),
      ctx.authorizedDeps,
    );
    expect(takenCheck.status).toBe(200);
    expect(await takenCheck.json()).toMatchObject({
      available: false,
      reason: "TAKEN",
    });

    const selfCheck = await handleCheckSlugGet(
      new Request(
        `https://cristianarando.dev/api/v1/links/check-slug?slug=travel-guide-project&excludeId=${created.id}`,
      ),
      ctx.authorizedDeps,
    );
    expect(await selfCheck.json()).toMatchObject({ available: true });

    const randomSlugRes = await handleCheckSlugGet(
      new Request(
        "https://cristianarando.dev/api/v1/links/check-slug?action=generate",
      ),
      ctx.authorizedDeps,
    );
    const randomBody = await randomSlugRes.json();
    expect(randomBody.available).toBe(true);
    expect(randomBody.normalizedSlug).toMatch(/^[a-z0-9]{6}$/);

    // 5. GET paginated with search query
    const listRes = await handleListLinksGet(
      new Request("https://cristianarando.dev/api/v1/links?q=travel&limit=12"),
      ctx.authorizedDeps,
    );
    expect(listRes.status).toBe(200);
    const listBody = await listRes.json();
    expect(listBody.items).toHaveLength(1);
    expect(listBody.items[0].id).toBe(created.id);

    // 5b. GET single link by id (200 + 404 for unknown id)
    const getOneRes = await handleGetLinkByIdGet(
      new Request(`https://cristianarando.dev/api/v1/links/${created.id}`),
      created.id,
      ctx.authorizedDeps,
    );
    expect(getOneRes.status).toBe(200);
    expect((await getOneRes.json()).id).toBe(created.id);

    const getMissingRes = await handleGetLinkByIdGet(
      new Request(
        "https://cristianarando.dev/api/v1/links/01J00000000000000000000000",
      ),
      "01J00000000000000000000000",
      ctx.authorizedDeps,
    );
    expect(getMissingRes.status).toBe(404);

    // 6. PATCH pin to top and update title
    const patchRes = await handleUpdateLinkPatch(
      new Request(`https://cristianarando.dev/api/v1/links/${created.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isPinned: true,
          isActive: false,
          title: "Travel Guide v2",
        }),
      }),
      created.id,
      ctx.authorizedDeps,
    );
    expect(patchRes.status).toBe(200);
    const patched = await patchRes.json();
    expect(patched.isPinned).toBe(true);
    expect(patched.isActive).toBe(false);
    expect(patched.title).toBe("Travel Guide v2");

    // 7. DELETE link
    const delRes = await handleDeleteLinkDelete(
      new Request(`https://cristianarando.dev/api/v1/links/${created.id}`, {
        method: "DELETE",
      }),
      created.id,
      ctx.authorizedDeps,
    );
    expect(delRes.status).toBe(200);

    // 8. Second DELETE returns 404
    const delAgain = await handleDeleteLinkDelete(
      new Request(`https://cristianarando.dev/api/v1/links/${created.id}`, {
        method: "DELETE",
      }),
      created.id,
      ctx.authorizedDeps,
    );
    expect(delAgain.status).toBe(404);
  });

  it("filters admin links by type, visibility, tag, and tag search query", async () => {
    await ctx.service.createLink({
      slug: "public-hub-music",
      title: "Music Showcase",
      type: "HUB",
      category: "personal",
      isPublic: true,
      tags: ["spotify", "indie"],
      hubLinks: [
        {
          id: "sp",
          kind: "spotify",
          label: "Track",
          url: "https://open.spotify.com/track/15KjgKM4Vq02gBUud4fbXW",
          icon: "spotify",
          variant: "secondary",
        },
      ],
    });

    await ctx.service.createLink({
      slug: "unlisted-direct-docs",
      title: "Hidden Docs",
      type: "DIRECT",
      destinationUrl: "https://example.com/docs",
      category: "resource",
      isPublic: false,
      tags: ["docs", "indie-rock"],
    });

    const hubOnlyRes = await handleListLinksGet(
      new Request("https://cristianarando.dev/api/v1/links?type=HUB"),
      ctx.authorizedDeps,
    );
    expect(hubOnlyRes.status).toBe(200);
    const hubOnlyBody = await hubOnlyRes.json();
    expect(hubOnlyBody.items.map((i: { slug: string }) => i.slug)).toEqual([
      "public-hub-music",
    ]);

    const unlistedRes = await handleListLinksGet(
      new Request(
        "https://cristianarando.dev/api/v1/links?visibility=unlisted",
      ),
      ctx.authorizedDeps,
    );
    expect(unlistedRes.status).toBe(200);
    const unlistedBody = await unlistedRes.json();
    expect(unlistedBody.items.map((i: { slug: string }) => i.slug)).toEqual([
      "unlisted-direct-docs",
    ]);

    const exactTagRes = await handleListLinksGet(
      new Request("https://cristianarando.dev/api/v1/links?tag=indie"),
      ctx.authorizedDeps,
    );
    expect(exactTagRes.status).toBe(200);
    const exactTagBody = await exactTagRes.json();
    expect(exactTagBody.items.map((i: { slug: string }) => i.slug)).toEqual([
      "public-hub-music",
    ]);

    const qTagRes = await handleListLinksGet(
      new Request("https://cristianarando.dev/api/v1/links?q=spotify"),
      ctx.authorizedDeps,
    );
    expect(qTagRes.status).toBe(200);
    const qTagBody = await qTagRes.json();
    expect(qTagBody.items.map((i: { slug: string }) => i.slug)).toEqual([
      "public-hub-music",
    ]);
  });
});
