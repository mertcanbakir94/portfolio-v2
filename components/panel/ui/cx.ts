export type ClassValue = string | false | null | undefined;

/** Join class names, skipping falsy entries. */
export function cx(...values: ClassValue[]): string {
  return values.filter(Boolean).join(" ");
}
