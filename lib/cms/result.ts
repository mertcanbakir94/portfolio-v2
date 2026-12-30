/* ============================================================
   The envelope every panel server action returns.
   ============================================================ */
import { z } from "zod";

export type ActionErrorCode = "unauthorized" | "validation" | "notFound" | "conflict" | "rateLimited" | "tooLarge" | "unsupported" | "server";

export interface ActionFailure {
  ok: false;
  code: ActionErrorCode;
  /** Field path ("title.en", "sections.3.lead.tr") → message key, for validation errors. */
  fieldErrors?: Record<string, string>;
}

export interface ActionSuccess<T> {
  ok: true;
  data: T;
}

export type ActionResult<T = null> = ActionSuccess<T> | ActionFailure;

export function ok<T>(data: T): ActionSuccess<T> {
  return { ok: true, data };
}

export function fail(code: ActionErrorCode, fieldErrors?: Record<string, string>): ActionFailure {
  return fieldErrors ? { ok: false, code, fieldErrors } : { ok: false, code };
}

/** Flatten a Zod error into "path.to.field" → message key (first issue per field wins). */
export function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const entries: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.join(".");
    if (!(path in entries)) entries[path] = issue.message;
  }
  return entries;
}

/** A failure a service raises on purpose; actions turn it into an ActionFailure. */
export class CmsError extends Error {
  constructor(
    public readonly code: ActionErrorCode,
    message?: string,
    public readonly fieldErrors?: Record<string, string>,
  ) {
    super(message ?? code);
    this.name = "CmsError";
  }
}

/** Parse untrusted input or throw a validation CmsError. */
export function parseInput<S extends z.ZodType>(schema: S, input: unknown): z.infer<S> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new CmsError("validation", "Invalid input", fieldErrorsOf(parsed.error));
  return parsed.data;
}

/** Run a service call and translate what it throws into the action envelope. Unknown errors are logged, not leaked. */
export async function toResult<T>(run: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return ok(await run());
  } catch (error: unknown) {
    if (error instanceof CmsError) return fail(error.code, error.fieldErrors);
    console.error("[panel] action failed", error);
    return fail("server");
  }
}
