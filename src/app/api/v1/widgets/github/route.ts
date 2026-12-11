import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { GITHUB_TARGET_REGEX } from "@/lib/pro-widgets";

export interface GitHubWidgetStats {
  available: boolean;
  kind?: "repo" | "user";
  fullName?: string;
  stars?: number;
  forks?: number;
  repos?: number;
  followers?: number;
  language?: string | null;
  url?: string;
}

interface CacheEntry {
  expiresAt: number;
  value: GitHubWidgetStats;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;
const githubStatsCache = new Map<string, CacheEntry>();

export function clearGitHubWidgetCache() {
  githubStatsCache.clear();
}

export interface GitHubWidgetDeps {
  fetchImpl?: typeof fetch;
  now?: () => number;
}

export async function handleGitHubWidgetGet(
  request: NextRequest | Request,
  deps: GitHubWidgetDeps = {},
): Promise<Response> {
  const reqUrl = new URL(request.url);
  const rawTarget = reqUrl.searchParams.get("target")?.trim() || "";

  if (!rawTarget || !GITHUB_TARGET_REGEX.test(rawTarget)) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message:
            "Query param 'target' must be a valid GitHub user or owner/repo.",
        },
      },
      { status: 400 },
    );
  }

  const now = (deps.now ?? Date.now)();
  const cacheKey = rawTarget.toLowerCase();
  const cached = githubStatsCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return NextResponse.json(cached.value, {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  const parts = rawTarget.split("/");
  const isRepo = parts.length === 2;
  const endpoint = isRepo
    ? `https://api.github.com/repos/${encodeURIComponent(parts[0]!)}/${encodeURIComponent(parts[1]!)}`
    : `https://api.github.com/users/${encodeURIComponent(parts[0]!)}`;

  const fetchImpl = deps.fetchImpl ?? fetch;

  try {
    const upstream = await fetchImpl(endpoint, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "InsideLink-Widget/1.0",
      },
      signal: AbortSignal.timeout(3500),
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { available: false } satisfies GitHubWidgetStats,
        {
          status: 200,
          headers: {
            "Cache-Control": "public, max-age=120",
          },
        },
      );
    }

    const json = (await upstream.json()) as Record<string, unknown>;
    const payload: GitHubWidgetStats = isRepo
      ? {
          available: true,
          kind: "repo",
          fullName:
            typeof json.full_name === "string" ? json.full_name : rawTarget,
          stars:
            typeof json.stargazers_count === "number"
              ? json.stargazers_count
              : 0,
          forks: typeof json.forks_count === "number" ? json.forks_count : 0,
          language: typeof json.language === "string" ? json.language : null,
          url:
            typeof json.html_url === "string"
              ? json.html_url
              : `https://github.com/${rawTarget}`,
        }
      : {
          available: true,
          kind: "user",
          fullName: typeof json.login === "string" ? json.login : rawTarget,
          repos: typeof json.public_repos === "number" ? json.public_repos : 0,
          followers: typeof json.followers === "number" ? json.followers : 0,
          url:
            typeof json.html_url === "string"
              ? json.html_url
              : `https://github.com/${parts[0]}`,
        };

    if (githubStatsCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = githubStatsCache.keys().next().value;
      if (oldestKey) githubStatsCache.delete(oldestKey);
    }
    githubStatsCache.set(cacheKey, {
      expiresAt: now + CACHE_TTL_MS,
      value: payload,
    });

    return NextResponse.json(payload, {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch {
    return NextResponse.json({ available: false } satisfies GitHubWidgetStats, {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=60",
      },
    });
  }
}

export async function GET(request: NextRequest): Promise<Response> {
  return handleGitHubWidgetGet(request);
}
