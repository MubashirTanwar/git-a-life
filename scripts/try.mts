// Usage: pnpm tsx --conditions=react-server scripts/try.mts <login> [--save]
import { writeFileSync } from "node:fs";
import { fetchUser } from "@/lib/github/fetch";
import { computeStats } from "@/lib/stats/compute";
import { twinVector } from "@/lib/stats/twin";

const login = process.argv[2];
if (!login) throw new Error("login required");
const t0 = Date.now();
const raw = await fetchUser(login, 2026, (p) => console.log("phase", p, Date.now() - t0, "ms"));
if (process.argv.includes("--save")) writeFileSync(`tests/fixtures/${login.toLowerCase()}.json`, JSON.stringify(raw));
const s = computeStats(raw, 2026, new Date("2026-12-03T12:00:00Z"));
const { days, ...rest } = s;
console.log(JSON.stringify({ ...rest, days: `[${days.length} days]`, hours: { ...s.hours, hist: s.hours.hist.join(",") } }, null, 1));
console.log("twin", JSON.stringify(twinVector(s)));
console.log("took", Date.now() - t0, "ms");
