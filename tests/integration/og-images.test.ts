import { createClient } from "@libsql/client";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { expect, it } from "vitest";
import * as schema from "@/server/db/schema";
import { buildOgPresentation, ogRevision } from "@/server/og/presentation";
import { handleOgGet } from "@/server/og/response";
import { createLinkService } from "@/server/services/link.service";
import { renderOpenGraphHtml } from "@/server/services/og-render.service";
import { createResolutionService } from "@/server/services/resolution.service";

it("generates a PNG without tracking and stops serving it when the link gains a PIN", async () => {
  const client = createClient({ url: ":memory:" });
  try {
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder: "src/server/db/migrations" });
    const service = createLinkService(db);
    const link = await service.createLink({
      slug: "og-card-test",
      title: "Private draft <&>",
      description: "A custom link card",
      isPublic: true,
      destinationUrl: "https://example.com/destination",
    });

    const revision = ogRevision(buildOgPresentation(link));
    expect(renderOpenGraphHtml(link, true)).toContain(
      `/api/v1/og/published/${link.id}/${revision}/image.png`,
    );
    const request = new Request("https://example.com");
    const response = await handleOgGet(request, link.id, revision, service);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("vercel-cdn-cache-control")).toBe("no-store");
    expect(response.headers.get("cdn-cache-control")).toBe("no-store");
    const png = Buffer.from(await response.arrayBuffer());
    expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
    expect((await service.getLinkById(link.id))?.clicksCount).toBe(0);

    await createResolutionService(db).recordClickEvent({ linkId: link.id });
    const conditional = new Request(request, {
      headers: { "If-None-Match": response.headers.get("etag")! },
    });
    expect(
      (await handleOgGet(conditional, link.id, revision, service)).status,
    ).toBe(304);

    const protectedLink = await service.updateLink(link.id, {
      pin: "1234",
      ogImageUrl: "https://example.com/private.png",
    });
    const html = renderOpenGraphHtml(protectedLink, true);
    expect(html).toContain("/api/v1/og/protected/image.png");
    expect(html).not.toMatch(
      /Private draft|private\.png|example\.com\/destination/,
    );
    expect(
      (await handleOgGet(conditional, link.id, revision, service)).status,
    ).toBe(404);
  } finally {
    client.close();
  }
});

it("rejects an issued URL and conditional requests after a publication-state change", async () => {
  const client = createClient({ url: ":memory:" });
  try {
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder: "src/server/db/migrations" });
    const service = createLinkService(db);
    const link = await service.createLink({
      slug: "publication-test",
      title: "Editorial draft marker",
      destinationUrl: "https://example.com/editors-only",
      category: "project",
      isPublic: true,
      ogImageUrl: "https://example.com/artwork.png",
    });
    const revision = ogRevision(buildOgPresentation(link));
    const request = new Request("https://example.com", {
      headers: { "If-None-Match": `W/"${revision}"` },
    });
    expect(
      (await handleOgGet(request, link.id, revision, service)).status,
    ).toBe(304);
    const transitions = [
      [{ isPublic: false }, { isPublic: true }],
      [{ isNoindex: true }, { isNoindex: false }],
      [{ isActive: false }, { isActive: true }],
      [{ startsAt: new Date(Date.now() + 86_400_000) }, { startsAt: null }],
      [{ expiresAt: new Date(0) }, { expiresAt: null }],
      [
        { maxClicks: 1, clicksCount: 1 },
        { maxClicks: null, clicksCount: 0 },
      ],
    ] as const;
    for (const [restrict, reset] of transitions) {
      await db
        .update(schema.links)
        .set(restrict)
        .where(eq(schema.links.id, link.id));
      const denied = await handleOgGet(request, link.id, revision, service);
      expect(denied.status).toBe(404);
      expect(denied.headers.get("cache-control")).toBe("private, no-store");
      expect(denied.headers.get("etag")).toBeNull();
      expect(await denied.text()).toBe("");
      const html = renderOpenGraphHtml(
        (await service.getLinkById(link.id))!,
        true,
      );
      expect(html).toContain("/api/v1/og/default/image.png");
      expect(html).not.toMatch(
        /Editorial draft marker|editors-only|artwork\.png/,
      );
      await db
        .update(schema.links)
        .set(reset)
        .where(eq(schema.links.id, link.id));
    }
    await db
      .update(schema.categories)
      .set({ isVisible: false })
      .where(eq(schema.categories.slug, "project"));
    expect(
      (await handleOgGet(request, link.id, revision, service)).status,
    ).toBe(404);
    expect(renderOpenGraphHtml(link, false)).not.toMatch(
      /Editorial draft marker|editors-only|artwork\.png/,
    );
  } finally {
    client.close();
  }
});
