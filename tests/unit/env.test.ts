import { describe, it, expect, vi, afterEach } from "vitest";

describe("Environment Validation", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("loads and validates required environment variables successfully", async () => {
    const { env } = await import("@/lib/env");
    expect(env.TURSO_DATABASE_URL).toBeDefined();
    expect(env.BETTER_AUTH_SECRET.length).toBeGreaterThanOrEqual(32);
    expect(env.NEXT_PUBLIC_CANONICAL_URL).toBe(
      "https://links.cristianarando.dev",
    );
  });

  it("supports alternate origins and trims trailing slashes", async () => {
    vi.stubEnv("NEXT_PUBLIC_CANONICAL_URL", "http://localhost:3421/");
    const { getCanonicalUrl, getCanonicalHost } = await import("@/lib/env");
    expect(getCanonicalUrl()).toBe("http://localhost:3421");
    expect(getCanonicalHost()).toBe("localhost:3421");
  });

  it("rejects malformed canonical URLs", async () => {
    vi.stubEnv("NEXT_PUBLIC_CANONICAL_URL", "not-a-url");
    await expect(import("@/lib/env")).rejects.toThrow(
      "Invalid client environment",
    );
  });
});
