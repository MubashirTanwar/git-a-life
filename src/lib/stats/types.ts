/** Everything the story needs, computed once and stored in wraps.stats. */
export type WrapStats = {
  v: 1;
  year: number;
  computedAt: string;
  user: {
    login: string;
    name: string | null;
    avatarUrl: string;
    createdAt: string;
    location: string | null;
    followers: number;
    country: string | null;
    city: string | null;
  };
  mode: "full" | "ghost" | "darkmatter";
  total: number;
  restricted: number;
  /** One count per day from Jan 1; future days are -1. */
  days: number[];
  months: number[];
  busiestMonth: number;
  busiestDay: { date: string; count: number };
  longestStreak: { len: number; start: string | null; end: string | null };
  currentStreak: number;
  activeDays: number;
  weekdays: number[]; // Sun..Sat
  weekendPct: number;
  hours: {
    hist: number[]; // 24 buckets, local time
    sample: number;
    peak: number | null;
    nightPct: number; // 20:00–04:59
    vampirePct: number; // 00:00–04:59
    earlyPct: number; // 05:00–08:59
    chronotype: "vampire" | "owl" | "early" | "nine2five" | "lunch" | "unknown";
  };
  fridayLate: number;
  holidays: string[]; // "01-01", "02-14", "12-25"
  languages: { name: string; color: string; pct: number }[];
  langCount: number;
  topRepo: null | {
    name: string;
    lang: string | null;
    color: string | null;
    commits: number;
    stars: number;
    starsEarned: number | null;
    createdAt: string | null;
    isOwn: boolean;
    shipPower: number;
  };
  repos: { created: number; abandoned: number; contributedTo: number };
  messages: {
    sample: number;
    top: { word: string; count: number }[];
    fix: number;
    wip: number;
    final: number;
    revert: number;
    rockets: number;
    avgLen: number;
    shortest: string | null;
    honest: string | null;
  };
  ai: { pct: number; sample: number; agents: { name: string; count: number; pct: number }[] };
  prs: { opened: number; merged: number; mergeRate: number; reviews: number; issuesOpened: number; issuesClosed: number };
  stars: { total: number; earned: number | null };
  archetype: {
    code: string;
    name: string;
    flatter: string;
    roast: string;
    axes: { left: string; right: string; value: number }[];
  };
  titles: TitleId[];
  codeAge: { age: number; eras: { label: string; year: number }[] };
  meanwhile: { date: string; headline: string; quip: string } | null;
};

export type TitleId =
  | "unbroken" | "vampire" | "earlybird" | "weekend" | "grass" | "friday" | "vibe" | "claude"
  | "artisanal" | "fixer" | "wip" | "timetravel" | "novelist" | "minimalist" | "rocket" | "polyglot"
  | "rustacean" | "graveyard" | "lgtm" | "mergetrain" | "bughunter" | "stars" | "newyear" | "valentine"
  | "outage" | "darkmatter" | "ghost";
