import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildProjectShowcaseBlocks,
  cloneHubBlocksWithFreshIds,
} from "@/lib/hub-templates";
import { evaluateSmartRouting, type RoutingRule } from "@/lib/smart-routing";
import * as schema from "@/server/db/schema";
import {
  createLinkService,
  LinkServiceError,
} from "@/server/services/link.service";

const CV_RULES: RoutingRule[] = [
  {
    id: "cv-en",
    label: "English",
    destinationUrl: "https://cristianarando.dev/cv/cv_en.pdf",
    languages: ["en"],
  },
  {
    id: "cv-es",
    label: "Spanish",
    destinationUrl: "https://cristianarando.dev/cv/cv_es.pdf",
    languages: ["es"],
  },
  {
    id: "cv-de",
    label: "German",
    destinationUrl: "https://cristianarando.dev/cv/cv_de.pdf",
    languages: ["de"],
  },
  {
    id: "cv-ru",
    label: "Russian",
    destinationUrl: "https://cristianarando.dev/cv/cv_ru.pdf",
    languages: ["ru"],
  },
  {
    id: "cv-ja",
    label: "Japanese",
    destinationUrl: "https://cristianarando.dev/cv/cv_ja.pdf",
    languages: ["ja"],
  },
];

describe("RFC 9110 Accept-Language Routing, Templates & Loop Guard", () => {
  it("routes /resume across en, es, de, ru, ja, regional tags, q-weights, and unsupported fallback without country override", () => {
    expect(
      evaluateSmartRouting(CV_RULES, {
        acceptLanguage: "es-BO",
        country: "US",
      }),
    ).toBe("https://cristianarando.dev/cv/cv_es.pdf");

    expect(
      evaluateSmartRouting(CV_RULES, {
        acceptLanguage: "de-CH, en;q=0.8",
        country: "ES",
      }),
    ).toBe("https://cristianarando.dev/cv/cv_de.pdf");

    expect(evaluateSmartRouting(CV_RULES, { acceptLanguage: "ru-RU" })).toBe(
      "https://cristianarando.dev/cv/cv_ru.pdf",
    );

    expect(
      evaluateSmartRouting(CV_RULES, { acceptLanguage: "ja-JP, en;q=0.5" }),
    ).toBe("https://cristianarando.dev/cv/cv_ja.pdf");

    // Unsupported primary tag skips to next highest q-weight (`es`)
    expect(
      evaluateSmartRouting(CV_RULES, {
        acceptLanguage: "fr-FR, es;q=0.9, en;q=0.8",
      }),
    ).toBe("https://cristianarando.dev/cv/cv_es.pdf");

    // Higher-q `en` beats lower-q `es` regardless of rule array order
    expect(
      evaluateSmartRouting([...CV_RULES].reverse(), {
        acceptLanguage: "en-US, es;q=0.9",
      }),
    ).toBe("https://cristianarando.dev/cv/cv_en.pdf");

    // Zero quality (`q=0`) excludes `es` cleanly
    expect(
      evaluateSmartRouting(CV_RULES, {
        acceptLanguage: "es;q=0, de;q=0.7",
      }),
    ).toBe("https://cristianarando.dev/cv/cv_de.pdf");

    // Completely unsupported header falls back to `null` (caller uses destinationUrl `cv_en.pdf`)
    expect(
      evaluateSmartRouting(CV_RULES, {
        acceptLanguage: "pt-BR, it;q=0.6",
        country: "ES",
      }),
    ).toBeNull();

    // Malformed / wildcard headers safely yield null
    expect(
      evaluateSmartRouting(CV_RULES, {
        acceptLanguage: "*;q=0.5, invalid_tag",
      }),
    ).toBeNull();
  });

  it("promotes Case Study to primary CTA when demoUrl is missing and mints fresh block IDs on duplication", () => {
    const withDemo = buildProjectShowcaseBlocks({
      demoUrl: "https://citas.cristianarando.dev/",
      caseStudyUrl:
        "https://cristianarando.dev/en/projects/reservation-microsystem/",
      repoUrl: "https://github.com/cristianarando/reservation-microsystem",
    });
    expect(withDemo[0]?.id).toBe("demo");
    expect(withDemo[0]?.variant).toBe("primary");
    expect(withDemo[1]?.id).toBe("case-study");
    expect(withDemo[1]?.variant).toBe("secondary");

    const noDemo = buildProjectShowcaseBlocks({
      demoUrl: null,
      caseStudyUrl: "https://cristianarando.dev/en/projects/crowdsafe-physics/",
      repoUrl: "https://github.com/cristianarando/crowdsafe-physics",
    });
    expect(noDemo[0]?.id).toBe("case-study");
    expect(noDemo[0]?.variant).toBe("primary");
    expect(noDemo[1]?.kind).toBe("github-repo");

    const cloned = cloneHubBlocksWithFreshIds(noDemo);
    expect(cloned).toHaveLength(noDemo.length);
    expect(cloned[0]?.id).not.toBe(noDemo[0]?.id);
    expect(cloned[1]?.id).not.toBe(noDemo[1]?.id);
  });

  it("rejects self-referencing redirect loops in LinkService", async () => {
    const client = createClient({ url: ":memory:" });
    await client.execute("PRAGMA foreign_keys = ON;");
    const db = drizzle(client, { schema });
    await migrate(db, {
      migrationsFolder: path.resolve(process.cwd(), "src/server/db/migrations"),
    });
    const service = createLinkService(db);

    try {
      await expect(
        service.createLink({
          slug: "loop-test",
          title: "Loop Test",
          type: "DIRECT",
          destinationUrl: "https://links.cristianarando.dev/loop-test",
        }),
      ).rejects.toMatchObject<Partial<LinkServiceError>>({
        code: "VALIDATION_ERROR",
      });
    } finally {
      client.close();
    }
  });
});
