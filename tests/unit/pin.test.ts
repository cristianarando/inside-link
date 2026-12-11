import { describe, it, expect } from "vitest";
import { hashPin, verifyPin } from "@/server/crypto/pin";
import {
  createPinUnlockCookieHeader,
  hasValidPinUnlockCookie,
} from "@/server/crypto/pin-token";

describe("PIN Hashing and Verification", () => {
  it("hashes a PIN and verifies it accurately", () => {
    const pin = "1234";
    const hash = hashPin(pin);
    expect(hash.startsWith("v1:")).toBe(true);

    expect(verifyPin("1234", hash)).toBe(true);
    expect(verifyPin("4321", hash)).toBe(false);
    expect(verifyPin("", hash)).toBe(false);
  });

  it("binds PIN unlock cookies to full SHA-256 hash digest so PIN changes invalidate prior tokens", () => {
    const now = new Date("2026-12-01T10:00:00.000Z");
    const initialHash = hashPin("1234");
    const rotatedHash = hashPin("1234"); // Different salt -> distinct passwordHash, same PIN

    const setCookie = createPinUnlockCookieHeader("lnk_01", initialHash, now);
    const cookiePair = setCookie.split(";")[0] ?? "";
    const headers = new Headers({ cookie: cookiePair });

    expect(hasValidPinUnlockCookie(headers, "lnk_01", initialHash, now)).toBe(
      true,
    );
    expect(hasValidPinUnlockCookie(headers, "lnk_01", rotatedHash, now)).toBe(
      false,
    );
  });
});
