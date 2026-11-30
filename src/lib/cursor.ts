export interface LinkCursor {
  v: 2;
  s: number;
  id: string;
}

const ULID_REGEX = /^[0-9A-HJ-KM-NP-TV-Z]{26}$/i;

export function encodeLinkCursor(cursor: {
  v?: 2;
  s: number;
  id: string;
}): string {
  const json = JSON.stringify({
    v: 2,
    s: Math.trunc(cursor.s),
    id: cursor.id.toUpperCase(),
  });
  return Buffer.from(json, "utf-8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function decodeLinkCursor(
  cursorStr: string | null | undefined,
): LinkCursor | null {
  if (!cursorStr || typeof cursorStr !== "string") {
    return null;
  }

  try {
    // Restore standard Base64 padding from Base64URL
    let base64 = cursorStr.replace(/-/g, "+").replace(/_/g, "/");
    while (base64.length % 4) {
      base64 += "=";
    }

    const decoded = Buffer.from(base64, "base64").toString("utf-8");
    const parsed = JSON.parse(decoded) as Record<string, unknown>;

    if (
      typeof parsed === "object" &&
      parsed !== null &&
      parsed["v"] === 2 &&
      typeof parsed["s"] === "number" &&
      Number.isInteger(parsed["s"]) &&
      Math.abs(parsed["s"]) <= 10_000_000 &&
      typeof parsed["id"] === "string" &&
      ULID_REGEX.test(parsed["id"])
    ) {
      return {
        v: 2,
        s: parsed["s"],
        id: parsed["id"].toUpperCase(),
      };
    }

    return null;
  } catch {
    return null;
  }
}
