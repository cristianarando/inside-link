import type { HubLinkItem } from "./validations/link.schema";

export const HUB_TEMPLATE_IDS = [
  "project-showcase",
  "research-publication",
  "knowledge-collection",
  "professional-resources",
] as const;

export type HubTemplateId = (typeof HUB_TEMPLATE_IDS)[number];

export interface HubTemplateMetadata {
  id: HubTemplateId;
  label: string;
  description: string;
  defaultCategory: string;
}

export const HUB_TEMPLATES: readonly HubTemplateMetadata[] = [
  {
    id: "project-showcase",
    label: "Project Showcase",
    description:
      "Primary CTA (Live Demo or Case Study fallback), Case Study link, real GitHub repository card, and Engineering Focus callout.",
    defaultCategory: "project",
  },
  {
    id: "research-publication",
    label: "Research & Security",
    description:
      "Verified assessment or paper link, academic/institutional background link, and scope context callout.",
    defaultCategory: "research",
  },
  {
    id: "knowledge-collection",
    label: "Knowledge Collection",
    description:
      "Curated reading overview, primary learning path links, and study notes callout.",
    defaultCategory: "knowledge",
  },
  {
    id: "professional-resources",
    label: "Professional Resources",
    description:
      "Portfolio entry, CV/Resume download shortcut, credentials overview, and direct contact guidance.",
    defaultCategory: "professional",
  },
] as const;

export function makeHubBlockId(prefix = "hub"): string {
  const rand = Math.random().toString(36).slice(2, 6);
  return `${prefix}-${Date.now().toString(36).slice(-6)}-${rand}`.slice(0, 32);
}

/** Clones HUB blocks with freshly minted tracking IDs so duplicating a HUB never shares CTR history. */
export function cloneHubBlocksWithFreshIds(
  blocks: readonly HubLinkItem[] | null | undefined,
): HubLinkItem[] {
  if (!blocks || blocks.length === 0) return [];
  const used = new Set<string>();
  return blocks.map((block, index) => {
    let nextId = makeHubBlockId(block.kind === "code" ? "code" : "hub");
    while (used.has(nextId)) {
      nextId = `${makeHubBlockId("hub")}-${index}`.slice(0, 32);
    }
    used.add(nextId);
    return {
      ...block,
      id: nextId,
    };
  });
}

export interface ProjectShowcaseBuildOptions {
  demoUrl?: string | null;
  caseStudyUrl?: string | null;
  repoUrl?: string | null;
  focusNote?: string | null;
  existingBlocks?: readonly HubLinkItem[] | null;
  preserveExistingIds?: boolean;
}

/**
 * Builds valid Project Showcase HUB blocks without fabricating stars, forks, or metrics.
 * If no verified `demoUrl` is provided, the Case Study (or Source Code) becomes the primary CTA.
 */
export function buildProjectShowcaseBlocks(
  options: ProjectShowcaseBuildOptions = {},
): HubLinkItem[] {
  const existingMap = new Map(
    (options.existingBlocks ?? []).map((b) => [b.id, b]),
  );
  const pickId = (stableId: string, fallbackPrefix: string) =>
    options.preserveExistingIds !== false
      ? stableId
      : makeHubBlockId(fallbackPrefix);

  const blocks: HubLinkItem[] = [];
  const demoUrl = options.demoUrl?.trim() || "";
  const caseStudyUrl = options.caseStudyUrl?.trim() || "";
  const repoUrl = options.repoUrl?.trim() || "";
  const focusNote = options.focusNote?.trim() || "";

  if (demoUrl) {
    blocks.push({
      id: pickId("demo", "demo"),
      kind: "button",
      label: existingMap.get("demo")?.label || "Launch live demo",
      sublabel: existingMap.get("demo")?.sublabel ?? null,
      url: demoUrl,
      icon: "external-link",
      variant: "primary",
    });
  }

  if (caseStudyUrl) {
    blocks.push({
      id: pickId("case-study", "cs"),
      kind: "button",
      label: existingMap.get("case-study")?.label || "Engineering case study",
      sublabel: existingMap.get("case-study")?.sublabel ?? null,
      url: caseStudyUrl,
      icon: "file-text",
      variant: demoUrl ? "secondary" : "primary",
    });
  }

  if (repoUrl) {
    const isGitHubRepo = /^https?:\/\/(www\.)?github\.com\/[^/]+\/[^/]+/i.test(
      repoUrl,
    );
    blocks.push({
      id: pickId("source", "src"),
      kind: isGitHubRepo ? "github-repo" : "button",
      label: existingMap.get("source")?.label || "Source code",
      sublabel: existingMap.get("source")?.sublabel ?? null,
      url: repoUrl,
      icon: isGitHubRepo ? "github" : "folder-git-2",
      variant: demoUrl || caseStudyUrl ? "outline" : "primary",
    });
  }

  if (focusNote) {
    blocks.push({
      id: pickId("overview", "note"),
      kind: "callout",
      label: existingMap.get("overview")?.label || "Engineering focus",
      sublabel: focusNote,
      icon: "sparkles",
      variant: "secondary",
      calloutTone: "info",
    });
  }

  return blocks;
}

export interface BuildTemplateOptions {
  primaryUrl?: string;
  secondaryUrl?: string;
  repoUrl?: string;
  hasLiveDemo?: boolean;
  focusNote?: string;
}

export function buildHubBlocksFromTemplate(
  templateId: HubTemplateId,
  options: BuildTemplateOptions = {},
): HubLinkItem[] {
  const basePortfolio = "https://cristianarando.dev/en";

  switch (templateId) {
    case "project-showcase": {
      const hasDemo =
        options.hasLiveDemo ?? Boolean(options.primaryUrl?.trim());
      return buildProjectShowcaseBlocks({
        demoUrl: hasDemo
          ? options.primaryUrl?.trim() || `${basePortfolio}/projects/`
          : null,
        caseStudyUrl:
          options.secondaryUrl?.trim() || `${basePortfolio}/projects/`,
        repoUrl:
          options.repoUrl?.trim() ||
          "https://github.com/cristianarando/inside-link",
        focusNote:
          options.focusNote?.trim() ||
          "Architecture overview, core stack, and current implementation scope.",
        preserveExistingIds: false,
      });
    }

    case "research-publication":
      return [
        {
          id: makeHubBlockId("res"),
          kind: "button",
          label: "Read research report",
          url:
            options.primaryUrl?.trim() ||
            `${basePortfolio}/blog/my-final-project/`,
          icon: "microscope",
          variant: "primary",
        },
        {
          id: makeHubBlockId("edu"),
          kind: "button",
          label: "Academic background & citations",
          url: options.secondaryUrl?.trim() || `${basePortfolio}/#education`,
          icon: "graduation-cap",
          variant: "secondary",
        },
        {
          id: makeHubBlockId("ctx"),
          kind: "callout",
          label: "Methodology & scope note",
          sublabel:
            options.focusNote?.trim() ||
            "Authorized academic investigation; findings reflect the documented evaluation scope.",
          icon: "shield-check",
          variant: "secondary",
          calloutTone: "info",
        },
      ];

    case "knowledge-collection":
      return [
        {
          id: makeHubBlockId("kno"),
          kind: "button",
          label: "Curated reading paths",
          url: options.primaryUrl?.trim() || `${basePortfolio}/series/`,
          icon: "library",
          variant: "primary",
        },
        {
          id: makeHubBlockId("bks"),
          kind: "button",
          label: "Digital bookshelf & notes",
          url: options.secondaryUrl?.trim() || `${basePortfolio}/bookshelf/`,
          icon: "book-open",
          variant: "secondary",
        },
        {
          id: makeHubBlockId("knote"),
          kind: "callout",
          label: "About this collection",
          sublabel:
            options.focusNote?.trim() ||
            "Guided sequence covering systems architecture, engineering fundamentals, and philosophy.",
          icon: "sparkles",
          variant: "secondary",
          calloutTone: "tip",
        },
      ];

    case "professional-resources":
      return [
        {
          id: makeHubBlockId("pro"),
          kind: "button",
          label: "Visit official portfolio",
          url: options.primaryUrl?.trim() || `${basePortfolio}/`,
          icon: "briefcase",
          variant: "primary",
        },
        {
          id: makeHubBlockId("cv"),
          kind: "button",
          label: "Download Curriculum Vitae (PDF)",
          url: "https://links.cristianarando.dev/resume",
          icon: "file-text",
          variant: "secondary",
        },
        {
          id: makeHubBlockId("cred"),
          kind: "button",
          label: "Education & verified credentials",
          url: options.secondaryUrl?.trim() || `${basePortfolio}/#education`,
          icon: "award",
          variant: "outline",
        },
      ];
  }
}
