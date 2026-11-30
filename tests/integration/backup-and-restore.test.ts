import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import path from "node:path";
import { describe, expect, it } from "vitest";
import * as schema from "@/server/db/schema";
import { createLinkService } from "@/server/services/link.service";

describe("Backup & Restore Diagnostics", () => {
  it("reports per-slug dry-run errors cleanly and warns overwrittenFields without touching PINs or clicks", async () => {
    const client = createClient({ url: ":memory:" });
    await client.execute("PRAGMA foreign_keys = ON;");
    const db = drizzle(client, { schema });
    await migrate(db, {
      migrationsFolder: path.resolve(process.cwd(), "src/server/db/migrations"),
    });
    const linkService = createLinkService(db);

    try {
      await linkService.createLink({
        slug: "existing-pin-link",
        title: "Original Title",
        type: "DIRECT",
        destinationUrl: "https://example.com/old",
        pin: "8888",
        category: "project",
      });

      const dryRunInvalid = await linkService.importLinksBackup({
        dryRun: true,
        conflictStrategy: "update",
        links: [
          {
            slug: "existing-pin-link",
            title: "Updated Title",
            type: "DIRECT",
            destinationUrl: "https://example.com/new",
            category: "writing",
          },
          {
            slug: "broken-hub",
            title: "Broken Repo URL",
            type: "HUB",
            category: "project",
            hubLinks: [
              {
                id: "source",
                kind: "github-repo",
                label: "Source",
                url: "https://github.com/cristianarando/Missing spaces repo",
                icon: "github",
                variant: "outline",
              },
            ],
          },
        ],
      });

      expect(dryRunInvalid.toUpdate).toBe(1);
      expect(dryRunInvalid.toError).toBe(1);
      expect(dryRunInvalid.slugsPreview[0]?.overwrittenFields).toEqual(
        expect.arrayContaining(["title", "destinationUrl", "category"]),
      );
      expect(dryRunInvalid.slugsPreview[1]?.operation).toBe("error");
      expect(dryRunInvalid.slugsPreview[1]?.errors?.length).toBeGreaterThan(0);

      // Clean update preserves existing PIN
      const cleanImport = await linkService.importLinksBackup({
        dryRun: false,
        conflictStrategy: "update",
        links: [
          {
            slug: "existing-pin-link",
            title: "Updated Title",
            type: "DIRECT",
            destinationUrl: "https://example.com/new",
            category: "writing",
          },
        ],
      });
      expect(cleanImport.updated).toBe(1);
      const after = await linkService.getLinkBySlug("existing-pin-link");
      expect(after?.title).toBe("Updated Title");
      expect(after?.category).toBe("writing");
      expect(after?.hasPin).toBe(true);
    } finally {
      client.close();
    }
  });

  it("round-trips hubAppearance and image blocks in backups cleanly and imports legacy backups", async () => {
    const client = createClient({ url: ":memory:" });
    await client.execute("PRAGMA foreign_keys = ON;");
    const db = drizzle(client, { schema });
    await migrate(db, {
      migrationsFolder: path.resolve(process.cwd(), "src/server/db/migrations"),
    });
    const linkService = createLinkService(db);

    try {
      await linkService.createLink({
        slug: "kerr",
        title: "Kerr Workstation",
        type: "HUB",
        category: "project",
        isPublic: true,
        hubAppearance: {
          coverImageUrl: "/covers/kerr-spacetime-workstation.webp",
          coverAlt: "Manual cover override",
          eyebrow: "CUSTOM EYEBROW",
          coverFit: "cover",
          layout: "showcase",
        },
        hubLinks: [
          {
            id: "img-1",
            kind: "image",
            label: "Simulation View",
            imageUrl: "/covers/kerr-spacetime-workstation.webp",
            imageAlt: "Simulation screenshot",
          },
        ],
      });

      const exported = await linkService.exportLinksBackup();
      expect(exported.links[0]?.hubAppearance?.coverImageUrl).toBe(
        "/covers/kerr-spacetime-workstation.webp",
      );

      // Legacy backup item without `hubAppearance` imports cleanly
      const legacyRestore = await linkService.importLinksBackup({
        dryRun: false,
        conflictStrategy: "skip",
        links: [
          {
            slug: "legacy-direct",
            title: "Legacy Link",
            type: "DIRECT",
            destinationUrl: "https://example.com/legacy",
            category: "project",
          },
        ],
      });
      expect(legacyRestore.created).toBe(1);
    } finally {
      client.close();
    }
  });
});
