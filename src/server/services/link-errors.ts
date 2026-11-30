import type { LibSQLDatabase } from "drizzle-orm/libsql";
import type { z } from "zod";
import type * as schema from "../db/schema";

export type AppDatabase = LibSQLDatabase<typeof schema>;

export type LinkServiceErrorCode =
  | "NOT_FOUND"
  | "SLUG_RESERVED"
  | "SLUG_ALREADY_EXISTS"
  | "VALIDATION_ERROR"
  | "SLUG_GENERATION_FAILED";

export class LinkServiceError extends Error {
  readonly code: LinkServiceErrorCode;
  readonly details?: Record<string, string[]>;

  constructor(
    code: LinkServiceErrorCode,
    message: string,
    details?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "LinkServiceError";
    this.code = code;
    this.details = details;
  }
}

/** Canonical mapping from domain error codes to HTTP status codes for Route Handlers. */
export function httpStatusForLinkError(code: LinkServiceErrorCode): number {
  switch (code) {
    case "NOT_FOUND":
      return 404;
    case "SLUG_RESERVED":
      return 422;
    case "SLUG_ALREADY_EXISTS":
      return 409;
    case "VALIDATION_ERROR":
      return 400;
    case "SLUG_GENERATION_FAILED":
      return 500;
  }
}

/** Flattens a Zod validation error into field-keyed string arrays. */
export function zodDetails(error: z.ZodError): Record<string, string[]> {
  const flat = error.flatten();
  const details: Record<string, string[]> = {};
  for (const [key, messages] of Object.entries(flat.fieldErrors)) {
    if (Array.isArray(messages) && messages.length > 0) details[key] = messages;
  }
  if (flat.formErrors.length > 0) details["_form"] = flat.formErrors;
  return details;
}

/** Ensures incoming request/service payloads are plain JSON objects. */
export function asRecord(input: unknown): Record<string, unknown> {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new LinkServiceError(
      "VALIDATION_ERROR",
      "Request body must be a JSON object",
    );
  }
  return input as Record<string, unknown>;
}

/** Walks causal error chain to identify SQLite UNIQUE slug constraint errors. */
export function isUniqueSlugViolation(err: unknown): boolean {
  let current: unknown = err;
  for (let depth = 0; current && depth < 5; depth++) {
    if (
      current instanceof Error &&
      /UNIQUE constraint failed: links\.slug/i.test(current.message)
    ) {
      return true;
    }
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}
