import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge Tailwind class names, resolving conflicts. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** "YYYY-MM-DD" for a given date (defaults to today), used for daily KPI periods. */
export function isoDay(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function formatRelative(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const diff = Date.now() - d.getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString();
}

/** Strip Markdown/URLs and trim to a short, single-paragraph summary. */
export function summarize(text: string, max = 220): string {
  const cleaned = text
    .replace(/\(https?:\/\/[^)]+\)/g, "") // markdown link targets
    .replace(/\[([^\]]+)\]/g, "$1") // keep link text, drop brackets
    .replace(/https?:\/\/\S+/g, "") // bare URLs
    .replace(/[#*_`>]/g, "") // markdown tokens
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.length > max ? cleaned.slice(0, max).trimEnd() + "…" : cleaned;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}
