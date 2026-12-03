import type { WrapStats } from "./types";

/**
 * Code Twin: nearest neighbour on how you work.
 *   hours     35%  local commit hours, 8 three-hour buckets
 *   stack     35%  language mix over a fixed vocabulary
 *   rhythm    15%  weekday shape
 *   habits    15%  AI share, weekend share, night share
 * If the best match is below MIN_MATCH, the card is skipped.
 */
export const MIN_MATCH = 0.85;

const LANGS = [
  "TypeScript", "JavaScript", "Python", "Rust", "Go", "Java", "Kotlin", "Swift", "C", "C++", "C#", "Ruby",
  "PHP", "Shell", "Dart", "Zig", "Elixir", "Haskell", "Lua", "Vue", "Svelte", "HTML", "CSS", "Jupyter Notebook",
];

export type TwinVec = { h: number[]; l: number[]; w: number[]; x: number[]; peak: number | null; top: string[] };

export function twinVector(s: WrapStats): TwinVec | null {
  if (s.mode === "ghost" || s.hours.sample < 30 || !s.languages.length) return null;
  const h = new Array(8).fill(0);
  s.hours.hist.forEach((c, i) => (h[Math.floor(i / 3)] += c));
  const l = new Array(LANGS.length + 1).fill(0);
  for (const g of s.languages) {
    const i = LANGS.indexOf(g.name);
    l[i >= 0 ? i : LANGS.length] += g.pct;
  }
  return {
    h: norm(h),
    l: norm(l),
    w: norm(s.weekdays),
    x: [s.ai.pct / 100, s.weekendPct / 100, s.hours.nightPct / 100],
    peak: s.hours.peak,
    top: s.languages.slice(0, 2).map((g) => g.name),
  };
}

/** Coarse bucket for prefiltering candidates in SQL: top language + day/night. */
export function twinKey(v: TwinVec): string {
  return `${v.top[0] ?? "?"}:${v.x[2] >= 0.35 ? "n" : "d"}`;
}

export function similarity(a: TwinVec, b: TwinVec): number {
  const hab = 1 - (Math.abs(a.x[0] - b.x[0]) + Math.abs(a.x[1] - b.x[1]) + Math.abs(a.x[2] - b.x[2])) / 3;
  return 0.35 * cos(a.h, b.h) + 0.35 * cos(a.l, b.l) + 0.15 * cos(a.w, b.w) + 0.15 * hab;
}

/** Human reasons, most specific first. */
export function twinReasons(a: TwinVec, b: TwinVec): string[] {
  const out: string[] = [];
  if (a.peak !== null && b.peak !== null && Math.abs(a.peak - b.peak) <= 1)
    out.push(a.peak === b.peak ? `Same ${String(a.peak).padStart(2, "0")}:00 peak hour` : `Peak hours one hour apart`);
  const shared = a.top.filter((t) => b.top.includes(t));
  if (shared.length === 2) out.push(`Same ${shared[0]} + ${shared[1]} stack`);
  else if (shared.length === 1) out.push(`Both mostly ${shared[0]}`);
  if (Math.abs(a.x[0] - b.x[0]) <= 0.08 && a.x[0] >= 0.1) out.push(`Both let AI co-write about ${Math.round(((a.x[0] + b.x[0]) / 2) * 100)}% of commits`);
  if (a.x[2] >= 0.35 && b.x[2] >= 0.35) out.push("Both night owls. Both should sleep.");
  if (a.x[1] >= 0.25 && b.x[1] >= 0.25) out.push("Both commit on weekends. Both should touch grass.");
  if (cos(a.w, b.w) >= 0.97) out.push("Same weekly rhythm, almost to the day");
  return out.slice(0, 3);
}

function norm(v: number[]) {
  const s = Math.hypot(...v);
  return s ? v.map((x) => x / s) : v;
}
function cos(a: number[], b: number[]) {
  let d = 0;
  for (let i = 0; i < a.length; i++) d += a[i] * (b[i] ?? 0);
  return Math.max(0, Math.min(1, d));
}
