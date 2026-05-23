import { PRIORITY, type Priority } from "../constants";

/** Normalise an arbitrary value to a valid Priority, defaulting to MEDIUM. */
export function coercePriorityValue(value: unknown): Priority {
  const v = String(value ?? "").toUpperCase();
  return (PRIORITY as readonly string[]).includes(v) ? (v as Priority) : "MEDIUM";
}
