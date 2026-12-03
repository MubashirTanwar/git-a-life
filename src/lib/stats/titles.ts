import type { TitleId, WrapStats } from "./types";

type S = Omit<WrapStats, "titles">;

/** Collectible titles: a 2-letter "element" code, a colour and a rule. Order = display priority when rarity is unknown. */
export const TITLES: { id: TitleId; code: string; name: string; color: string; rule: string; test: (s: S) => boolean }[] = [
  { id: "claude", code: "Cl", name: "Of course Claude did it", color: "#B7A8FF", rule: "Claude is your top AI co-author (10+ commits)", test: (s) => s.ai.agents[0]?.name === "Claude" && s.ai.agents[0].count >= 10 },
  { id: "outage", code: "Cf", name: "Outage survivor", color: "#FF6A1F", rule: "Committed on Feb 20 (Cloudflare outage day)", test: (s) => (s.days[50] ?? 0) > 0 },
  { id: "unbroken", code: "Ub", name: "Unbroken", color: "#2BD96B", rule: "100-day streak", test: (s) => s.longestStreak.len >= 100 },
  { id: "vampire", code: "Vp", name: "Vampire", color: "#3D3BFF", rule: "25%+ of commits between midnight and 5 AM", test: (s) => s.hours.sample >= 30 && s.hours.vampirePct >= 25 },
  { id: "earlybird", code: "Eb", name: "Early bird", color: "#D7FF3A", rule: "25%+ of commits between 5 and 9 AM", test: (s) => s.hours.sample >= 30 && s.hours.earlyPct >= 25 },
  { id: "weekend", code: "Ww", name: "Weekend warrior", color: "#FF5FA2", rule: "30%+ of contributions on weekends", test: (s) => s.weekendPct >= 30 && s.total >= 100 },
  { id: "grass", code: "Tg", name: "Touches grass", color: "#2BD96B", rule: "Under 5% weekends, 200+ contributions", test: (s) => s.weekendPct < 5 && s.total >= 200 },
  { id: "friday", code: "Fd", name: "Friday deployer", color: "#FF6A1F", rule: "5+ commits on Fridays after 3 PM", test: (s) => s.fridayLate >= 5 },
  { id: "vibe", code: "Vc", name: "Vibe coder", color: "#FF5FA2", rule: "30%+ of commits co-authored by AI", test: (s) => s.ai.sample >= 20 && s.ai.pct >= 30 },
  { id: "artisanal", code: "Ar", name: "Artisanal", color: "#F7F7F2", rule: "0% AI co-authors, 100+ commits sampled", test: (s) => s.ai.sample >= 100 && s.ai.pct === 0 },
  { id: "fixer", code: "Fx", name: "Fixer upper", color: "#D7FF3A", rule: "“fix” in 25%+ of commit messages", test: (s) => s.messages.sample >= 30 && s.messages.fix / s.messages.sample >= 0.25 },
  { id: "wip", code: "Wp", name: "WIP lord", color: "#FF6A1F", rule: "20+ “wip” commits", test: (s) => s.messages.wip >= 20 },
  { id: "timetravel", code: "Tt", name: "Time traveller", color: "#7FB4FF", rule: "5+ reverts", test: (s) => s.messages.revert >= 5 },
  { id: "novelist", code: "Nv", name: "Novelist", color: "#B7A8FF", rule: "Average commit message over 72 characters", test: (s) => s.messages.sample >= 30 && s.messages.avgLen >= 72 },
  { id: "minimalist", code: "Mn", name: "Minimalist", color: "#F7F7F2", rule: "Average commit message under 10 characters", test: (s) => s.messages.sample >= 30 && s.messages.avgLen <= 10 },
  { id: "rocket", code: "Rk", name: "Rocket scientist", color: "#FF5FA2", rule: "🚀 in 10+ commits", test: (s) => s.messages.rockets >= 10 },
  { id: "polyglot", code: "Pg", name: "Polyglot", color: "#2BD96B", rule: "6+ languages", test: (s) => s.langCount >= 6 },
  { id: "rustacean", code: "Rs", name: "Rustacean", color: "#DEA584", rule: "Rust in your top two", test: (s) => s.languages.slice(0, 2).some((l) => l.name === "Rust") },
  { id: "graveyard", code: "Gy", name: "Graveyard keeper", color: "#9A9AA3", rule: "5+ repos created with 3 or fewer commits", test: (s) => s.repos.abandoned >= 5 },
  { id: "lgtm", code: "Lg", name: "LGTM machine", color: "#2BD96B", rule: "Twice as many reviews as PRs, 20+ reviews", test: (s) => s.prs.reviews >= 20 && s.prs.reviews >= 2 * s.prs.opened },
  { id: "mergetrain", code: "Mt", name: "Merge train", color: "#D7FF3A", rule: "50+ PRs merged at a 90%+ rate", test: (s) => s.prs.merged >= 50 && s.prs.mergeRate >= 90 },
  { id: "bughunter", code: "Bh", name: "Bug hunter", color: "#FF6A1F", rule: "25+ issues opened", test: (s) => s.prs.issuesOpened >= 25 },
  { id: "stars", code: "St", name: "Star collector", color: "#D7FF3A", rule: "100+ stars earned this year", test: (s) => (s.stars.earned ?? 0) >= 100 },
  { id: "newyear", code: "Ny", name: "New Year’s committer", color: "#FF5FA2", rule: "Committed on January 1", test: (s) => s.holidays.includes("01-01") },
  { id: "valentine", code: "Va", name: "Committed on Valentine’s", color: "#FF5FA2", rule: "Committed on February 14", test: (s) => s.holidays.includes("02-14") },
  { id: "darkmatter", code: "Dm", name: "Dark matter", color: "#3D3BFF", rule: "Most of your contributions are private", test: (s) => s.mode === "darkmatter" },
  { id: "ghost", code: "Gh", name: "Ghost", color: "#F7F7F2", rule: "Under 50 contributions", test: (s) => s.mode === "ghost" },
];

export const TITLE_BY_ID = Object.fromEntries(TITLES.map((t) => [t.id, t])) as Record<TitleId, (typeof TITLES)[number]>;

export function earnedTitles(s: S): TitleId[] {
  return TITLES.filter((t) => t.test(s)).map((t) => t.id);
}
