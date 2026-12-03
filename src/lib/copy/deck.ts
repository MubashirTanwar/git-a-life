import type { WrapStats } from "@/lib/stats/types";
import { TITLE_BY_ID } from "@/lib/stats/titles";
import { TICKER } from "./headlines";

/** Extras computed at view time from the whole user base. */
export type DeckExtras = {
  twin: { login: string; name: string | null; avatarUrl: string | null; city: string | null; country: string | null; match: number; reasons: string[] } | null;
  percentile: { label: string; top: number; pool: number } | null;
  local: { place: string; rank: number; pool: number; label: string } | null;
  /** devs who got wrapped through this user's share link */
  referrals?: number;
};

/** Influencer ladder, earned by referrals (DESIGN §16.5). */
export function influencerTier(n: number) {
  return n >= 250 ? "Main Character" : n >= 50 ? "Thought Leader™" : n >= 10 ? "Influencer" : null;
}

export type CardKind =
  | "build" | "ticker" | "total" | "quiz" | "day" | "streak" | "clock" | "weekend" | "langs" | "codeage"
  | "repo" | "messages" | "ai" | "prs" | "danger" | "archetype" | "titles" | "percentile" | "twin" | "local"
  | "prophecy" | "poster" | "ghost";

export type Card = {
  id: string;
  kind: CardKind;
  name: string;
  bg: string;
  fg: string;
  dur: number; // ms; 0 = no auto-advance
  kicker?: string;
  big?: string;
  title?: string;
  line?: string;
  spicy?: string;
  receipt: string;
  ghost?: string;
  tape?: string;
  tapeStyle?: "inv" | "caution";
  stamp?: string;
};

const C = { ink: "#0E0E10", paper: "#F7F7F2", commit: "#2BD96B", volt: "#D7FF3A", blush: "#FF5FA2", ultra: "#3D3BFF", tang: "#FF6A1F", lilac: "#B7A8FF" };
export const PALETTE = C;
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const fmt = (n: number) => n.toLocaleString("en-US");
const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;
const plural = (n: number, w: string, p = w + "s") => `${fmt(n)} ${n === 1 ? w : p}`;
const dateLong = (iso: string) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
const dateShort = (iso: string) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

/** Deterministic variant picker so a replay matches a screenshot. */
function pick<T>(seed: string, arr: T[]): T {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return arr[h % arr.length];
}

const LANG_ROAST: Record<string, string> = {
  TypeScript: "TypeScript, like everyone else on GitHub and their agents. TS7 builds 10× faster, so “waiting on the build” is now 10× less believable.",
  JavaScript: "JavaScript. You survived Shai-Hulud and ChainDrop. Your node_modules has seen things.",
  Python: "Python 3.15 added lazy imports. You’ve been lazy-importing for years. You called it “I’ll add the dependency later”.",
  Rust: "Rust: GitHub’s fastest-growing language. You’ll mention this unprompted at dinner.",
  Go: "Go. Even the TypeScript compiler moved in with you this year.",
  Java: "Java had the lowest AI involvement of any big language. Copilot is still reading your AbstractFactoryFactory.",
  Swift: "Swift. You’ve made peace with Xcode. Or Xcode has made peace with you. Unclear.",
  Kotlin: "Kotlin: Java, but you stopped apologising for it.",
  "C++": "C++. Brave. Undefined, but brave.",
  C: "C. No garbage collector, no safety net, no fear.",
  "C#": "C#. Enterprise by day, game dev by night. We see you.",
  Ruby: "Ruby. Still happy. Still the happiest people on GitHub.",
  PHP: "PHP. It runs half the internet and you’re the reason it still works.",
  Shell: "Shell. Your top language is the glue holding everyone else’s languages together.",
  Zig: "Zig. You will explain comptime to us whether we asked or not.",
  "Jupyter Notebook": "Jupyter. Cells run out of order, results reproduced never.",
};
const LANG_SPICY: Record<string, string> = {
  TypeScript: "You wanted types, but not enough to stop writing `as any`.",
  JavaScript: "Plain JavaScript in 2026. Bold. Untyped. Unhinged.",
  Python: "Your requirements.txt has no versions pinned and you sleep fine. Psychopath.",
  Rust: "You spent more time arguing with the borrow checker than with your partner.",
  Go: "if err != nil { return err } — your love language.",
  Java: "Your stack trace is longer than this year’s Wrapped.",
};

export function buildDeck(s: WrapStats, x: DeckExtras): Card[] {
  const cards: Card[] = [];
  const add = (c: Card) => cards.push(c);

  add({ id: "build", kind: "build", name: "The build", bg: "#0B0B0D", fg: "#fff", dur: 6500, receipt: "Every step here really happened: profile, 2026 calendar, commit sample, star history." });
  add({ id: "ticker", kind: "ticker", name: "2026 was a lot", bg: C.ink, fg: "#fff", dur: 7500, title: "2026 was a lot.", line: s.mode === "ghost" ? "And you? You stayed mysterious." : "And somehow, you still shipped.", receipt: `Headlines are from a verified list of 2026 events: ${TICKER.slice(0, 3).join(", ")}…` });

  if (s.mode === "ghost") {
    add({ id: "ghost", kind: "ghost", name: "Ghost mode", bg: C.paper, fg: C.ink, dur: 8000, kicker: "In 2026 you made", big: fmt(s.total), title: plural(s.total, "contribution").replace(/^[\d,]+ /, "") + ".", line: s.total === 0 ? "Zero. A perfectly clean contribution graph. Minimalist art." : "Each one a masterpiece. Your graph is a minimalist art piece.", spicy: "Your contribution graph has more white space than a startup’s landing page.", receipt: "Public contributions on your 2026 GitHub calendar.", ghost: "boo" });
  } else {
    const totalLine = s.total >= 2000 ? "GitHub logged 34.3 billion commits this year. A suspicious number of them were yours."
      : s.total >= 500 ? `In a year when agents opened 40% of PRs, you went artisanal. Small-batch. Hand-typed.${s.ai.pct > 0 ? " Mostly." : ""}`
      : "Quality over quantity. That’s what we’ll tell people.";
    add({ id: "total", kind: "total", name: "Contributions", bg: C.ink, fg: "#fff", dur: 7500, kicker: "In 2026 you made", big: fmt(s.total), title: "contributions.", line: totalLine,
      spicy: s.messages.sample >= 30 ? `${fmt(s.total)} contributions, and ${Math.round((s.messages.fix / s.messages.sample) * 100)}% of your commit messages say “fix”. We counted.` : `${fmt(s.total)} contributions. Your graph is greener than your houseplants.`,
      receipt: `Your 2026 GitHub contribution calendar: commits, PRs, issues, reviews and new repos.${s.restricted ? ` Includes ${fmt(s.restricted)} private contributions you made visible.` : ""}`,
      ghost: "commit", tape: "commit · push · pray · ", tapeStyle: "inv" });

    add({ id: "quiz", kind: "quiz", name: "Quiz: busiest month", bg: C.volt, fg: C.ink, dur: 13000, title: "When did you go hardest?", line: `${MONTHS[s.busiestMonth]}: ${fmt(s.months[s.busiestMonth])} contributions.`, receipt: "Contributions per calendar month.", ghost: "?" });

    const mw = s.meanwhile;
    add({ id: "day", kind: "day", name: "Busiest day", bg: C.commit, fg: C.ink, dur: 8000, big: String(s.busiestDay.count), title: dateLong(s.busiestDay.date),
      kicker: `Your busiest day: ${plural(s.busiestDay.count, "contribution")}.`,
      line: mw ? `Meanwhile in 2026: ${mw.headline} ${mw.quip}` : "Nothing happened in the news that day. Except you.",
      spicy: `${plural(s.busiestDay.count, "contribution")} in one day. That’s not productivity. That’s a cry for help with a green square on it.`,
      receipt: "Day with the most contributions (UTC days). “Meanwhile” matches that week to a verified headline.", ghost: dateShort(s.busiestDay.date), stamp: "peak day · peak day · peak day · " });

    const st = s.longestStreak.len;
    add({ id: "streak", kind: "streak", name: "Longest streak", bg: C.blush, fg: C.ink, dur: 7500, kicker: "Longest streak", big: String(st), title: st === 1 ? "day. Just the one." : "days in a row.",
      line: st >= 100 ? "Longer than GitHub went without a status-page incident. Low bar. Still impressive." : st >= 30 ? "That’s a habit. Your therapist calls it something else." : st >= 7 ? "A solid run. Then life happened. Respect." : `Commitment issues? In this economy?`,
      spicy: `${st} days straight. Longer than every side project you started this year survived.`,
      receipt: "Most consecutive days with at least one contribution.", ghost: String(st), tape: "don’t break the chain · ", tapeStyle: "inv" });

    if (s.hours.sample >= 30 && s.hours.peak !== null) {
      const ct = s.hours.chronotype;
      const label = { vampire: "Vampire.", owl: "Night owl.", early: "Early bird.", nine2five: "9-to-5er.", lunch: "Lunch-break hacker.", unknown: "" }[ct];
      const line = ct === "vampire" ? `${s.hours.vampirePct}% of your commits landed between midnight and 5 AM. Your on-call rotation is just you and an npm worm.`
        : ct === "owl" ? `${s.hours.nightPct}% of your commits landed after 8 PM. The bugs come out at night. So do you.`
        : ct === "early" ? `${s.hours.earlyPct}% of your commits before 9 AM. Who hurt you?`
        : ct === "lunch" ? "Peak productivity: lunch. You code with one hand and eat with the other."
        : `Peak at ${hh(s.hours.peak)} sharp. Disciplined. Suspicious. Are you a cron job?`;
      add({ id: "clock", kind: "clock", name: "The clock", bg: C.ultra, fg: "#fff", dur: 8500, kicker: "Your peak hour", big: hh(s.hours.peak), title: label, line,
        spicy: `Peak hour ${hh(s.hours.peak)}. Your sleep schedule has more incidents than GitHub’s status page.`,
        receipt: `From ${s.hours.sample} commits found by GitHub commit search, each in its own local time zone.`, ghost: hh(s.hours.peak),
        tape: ct === "vampire" || ct === "owl" ? "certified night owl · 2026 · " : "certified human schedule · ", tapeStyle: "inv" });
    }

    const we = Math.round(s.weekendPct);
    add({ id: "weekend", kind: "weekend", name: "Touch-grass index", bg: C.paper, fg: C.ink, dur: 7000, kicker: "Weekend share", big: `${we}%`, title: "",
      line: we >= 30 ? "“Touch grass” was a 2025 meme. It’s still advice." : we >= 10 ? "Mostly weekdays, a few weekend sneak-commits. Balanced. Like a load balancer." : "You touch grass. We’re proud, and a bit jealous.",
      spicy: we >= 10 ? `${we}% weekends. Too few to be a legend, too many to have a hobby.` : "Almost no weekend commits. Either you have a life or a very strict manager.",
      receipt: "Share of contributions made on Saturday or Sunday.", ghost: "SAT", tape: "touch grass · touch grass · " });

    const top = s.languages[0];
    if (top) {
      add({ id: "langs", kind: "langs", name: "Top languages", bg: top.color || C.ultra, fg: "#fff", dur: 8000, kicker: "Top language", title: top.name,
        line: s.langCount >= 6 ? `${s.langCount} languages. Polyglot, or you can’t commit? To a language.` : LANG_ROAST[top.name] ?? `${top.name}. Niche. Principled. Possibly a hostage situation.`,
        spicy: LANG_SPICY[top.name] ?? `${top.name} at ${top.pct}%. We respect it. We don’t understand it.`,
        receipt: "Each repo’s languages, weighted by how many of your 2026 commits went to that repo.", ghost: top.name.slice(0, 3).toUpperCase() === "TYP" ? "TS" : top.name.slice(0, 4), tape: `${top.name.toLowerCase()} · `.repeat(3) });
    }

    const age = s.codeAge.age;
    if (age) add({ id: "codeage", kind: "codeage", name: "Code age", bg: C.blush, fg: C.ink, dur: 9000, kicker: "Your code age", big: String(age), title: "years old.",
      line: age >= 40 ? "Your stack remembers dial-up. Respect your elders." : age >= 25 ? "Your languages are young. Your habits are not." : age >= 12 ? "A stack in its prime. Mortgage-ready." : "Do your parents know you’re on GitHub?",
      spicy: age >= 25 ? `Code age ${age}. You still say “push to master”. Unc behaviour.` : `Code age ${age}. You’ve never seen a jQuery plugin and it shows.`,
      receipt: "Each language has a birth year (Make 1976, Bash 1989, TypeScript 2012…). We weight them by your commits and add a few years for old habits.",
      ghost: String(age), stamp: age >= 25 ? "unc certified · unc certified · " : "fresh stack · fresh stack · " });

    const r = s.topRepo;
    if (r) {
      add({ id: "repo", kind: "repo", name: "Main character repo", bg: C.ink, fg: "#fff", dur: 8000, kicker: "Your main character", title: r.name,
        line: `${plural(r.commits, "commit")}. You two should get a room.`,
        spicy: `${plural(r.commits, "commit")} to one repo. That’s not a project, that’s a marriage. Have you met other repos?`,
        receipt: "Ship Power (1–1000) mixes your commits, stars and stars earned this year in that repo." });
    }

    if (s.messages.sample >= 20) {
      const m = s.messages;
      const topWord = m.fix >= (m.top[0]?.count ?? 0) ? { word: "fix", count: m.fix } : m.top[0];
      add({ id: "messages", kind: "messages", name: "Commit messages", bg: C.paper, fg: C.ink, dur: 9000, kicker: "You typed", big: `“${topWord.word}”`,
        title: `${plural(topWord.count, "time")}.${topWord.word === "fix" ? " Did it get fixed?" : ""}`,
        line: m.honest ? `Most honest commit of 2026: “${m.honest}”` : m.shortest ? `Shortest commit message: “${m.shortest}”. Poetry.` : "Your commit messages were… present.",
        spicy: m.wip >= 5 ? `${m.wip} commits said “wip”. Work In Perpetuity.` : m.final >= 2 ? `“final” appears ${m.final} times. It was never final.` : `Average message: ${m.avgLen} characters. ${m.avgLen < 20 ? "Hemingway would be proud. Your reviewers are not." : "A novelist trapped in a terminal."}`,
        receipt: `Words across a sample of ${m.sample} commit messages. Swear words are masked.`, ghost: topWord.word, tape: "fix · fix fix · actually fix · " });
    }

    if (s.ai.sample >= 20) {
      const a = s.ai.agents[0];
      const pct = Math.round(s.ai.pct);
      add({ id: "ai", kind: "ai", name: "AI co-author", bg: C.lilac, fg: C.ink, dur: 9000, kicker: "Co-authored by AI", big: `${pct}%`,
        title: pct === 0 ? "Artisanal." : a?.name === "Claude" ? "Of course Claude did it." : a ? `${a.name} was your pair programmer.` : "",
        line: pct === 0 ? "0% AI co-authors. Organic, hand-typed code. Do you also churn your own butter?" : pct >= 50 ? "You’re not a developer anymore. You’re a manager. Congrats on the promotion. No raise." : a?.name === "Claude" ? "It said “You’re absolutely right!” at least once per commit. Probably." : "It never asked for a raise. It did ask for AI Credits.",
        spicy: pct === 0 ? "0% AI. Either you’re a purist, or your agent refuses to sign its work." : `${pct}% written by AI. The other ${100 - pct}% is why you needed the AI.`,
        receipt: "We count Co-authored-by lines from Claude, Copilot, Cursor, Codex, Devin, Gemini and friends. Agents that don’t sign their work aren’t counted. Rude of them.",
        ghost: "AI", stamp: pct > 0 ? "you’re absolutely right · " : "100% organic · 100% organic · " });
    }

    const p = s.prs;
    add({ id: "prs", kind: "prs", name: "PRs and reviews", bg: C.commit, fg: C.ink, dur: 8000, title: "Your merge train",
      line: p.opened === 0 ? "0 PRs. In 2026, an agent could have opened one for you by accident." : p.opened <= 3 && p.reviews === 0 ? `${p.opened === 1 ? "One PR" : `${p.opened} PRs`}. You push straight to main like it’s 2009. Bold. Respect.` : p.reviews > p.opened ? "You reviewed more than you wrote. LGTM: Looks Good To Model." : p.mergeRate >= 95 ? "Almost everything you opened got merged. Either you’re great or your reviewers are tired." : "Opened, reviewed, merged. The circle of code.",
      spicy: p.opened <= 3 ? "Your branch protection rules are a suggestion and you know it." : `${p.mergeRate}% merge rate. Either you’re great, or your reviewers stopped reading in March.`,
      receipt: "GitHub search counts: your PRs created and merged in 2026, and others’ PRs you reviewed.", ghost: "LGTM", tape: "merged · merged · merged · " });

    if (s.fridayLate > 0 || s.messages.revert > 0) {
      add({ id: "danger", kind: "danger", name: "Danger zone", bg: C.tang, fg: C.ink, dur: 8000, kicker: "Friday after 3 PM", big: String(s.fridayLate), title: s.fridayLate === 1 ? "commit. On a Friday." : "commits. On a Friday.",
        line: `Cloudflare’s plan is “Code Orange: Fail Small.” Yours is “Fail at 4:55 PM Friday.”${s.messages.revert ? ` Plus ${plural(s.messages.revert, "revert")}.` : ""}`,
        spicy: `${s.fridayLate} Friday commits. Your teammates have a group chat about you. It’s called “again??”.`,
        receipt: "Sampled commits on a Friday at or after 15:00 in their own time zone. Reverts are messages starting with “Revert”.", ghost: "FRI", tape: "do not deploy · do not deploy · ", tapeStyle: "caution" });
    }
  }

  add({ id: "archetype", kind: "archetype", name: "Your archetype", bg: C.lilac, fg: C.ink, dur: 12000, title: s.archetype.name, line: s.archetype.flatter, spicy: s.archetype.roast,
    receipt: "Four axes: share of night commits, new vs existing repos, language spread, and work in other people’s repos.", ghost: s.archetype.code || "?" });

  if (s.titles.length) {
    add({ id: "titles", kind: "titles", name: "Titles unlocked", bg: C.ink, fg: "#fff", dur: 9000, title: `${plural(Math.min(6, s.titles.length), "title")} unlocked`,
      line: `${TITLE_BY_ID[s.titles[0]].name}: ${TITLE_BY_ID[s.titles[0]].rule.charAt(0).toLowerCase() + TITLE_BY_ID[s.titles[0]].rule.slice(1)}.`,
      receipt: "Each title has a fixed rule. Hover or tap one to see it." });
  }

  if (x.percentile) {
    add({ id: "percentile", kind: "percentile", name: "Best percentile", bg: C.volt, fg: C.ink, dur: 7000, kicker: "Out of everyone on Year in Git-a-Life", big: `Top ${x.percentile.top}%`, title: x.percentile.label + ".",
      line: x.percentile.label === "night owls" ? "Sleep is a social construct. You deconstructed it." : "Frame it. Put it on LinkedIn. We won’t judge.",
      spicy: x.percentile.label === "night owls" ? `Top ${x.percentile.top}% night owls. Your melatonin has filed a missing-person report.` : `Top ${x.percentile.top}%. The other ${100 - x.percentile.top}% are fine, actually. Calm down.`,
      receipt: `Your best ranking across ${fmt(x.percentile.pool)} wrapped devs. We always show the stat you rank best on.`, ghost: `${x.percentile.top}%`, stamp: `top ${x.percentile.top}% · ${x.percentile.label} · ` });
  }

  if (x.twin) {
    add({ id: "twin", kind: "twin", name: "Code twin", bg: C.ultra, fg: "#fff", dur: 8500, title: "Meet your code twin",
      line: `@${x.twin.login}${x.twin.city || x.twin.country ? ` in ${x.twin.city ?? x.twin.country}` : ""} · ${x.twin.match}% match`,
      spicy: "Same hours, same stack, same bad decisions. Say hi. Or don’t. You’re both busy at 2 AM anyway.",
      receipt: "Nearest match on commit hours, language mix, weekday rhythm and AI share among wrapped devs. Shown only when the match is 85% or higher.", ghost: "=" });
  }

  if (x.local) {
    add({ id: "local", kind: "local", name: "Local legend", bg: C.commit, fg: C.ink, dur: 8000, kicker: `In ${x.local.place} you are the`, big: `#${x.local.rank}`, title: `${x.local.label}.`,
      line: `Out of ${fmt(x.local.pool)} wrapped devs in ${x.local.place}.`,
      spicy: x.local.rank <= 3 ? `#${x.local.rank} in ${x.local.place}. Podium. Your city’s power grid noticed.` : `#${x.local.rank} in ${x.local.place}. Somewhere, ${x.local.rank - 1} people sleep even less than you.`,
      receipt: "From the location on your GitHub profile. Shown only when at least 50 devs from there have been wrapped. Others stay anonymous.", ghost: `#${x.local.rank}`, stamp: `local legend · ${x.local.place.toLowerCase()} · ` });
  }

  add({ id: "prophecy", kind: "prophecy", name: "2027 prophecy", bg: C.paper, fg: C.ink, dur: 10000, title: "In 2027 you will…", spicy: "One prophecy is kind. We’ll let you guess which.",
    receipt: "Picked from templates that match your stats. Not legally binding.", ghost: "2027" });

  add({ id: "poster", kind: "poster", name: "Your 2026 poster", bg: C.ink, fg: "#fff", dur: 0, receipt: "Everything on this poster comes from the cards before it." });
  return cards;
}

export function prophecies(s: WrapStats): string[] {
  const L = s.user.login;
  const top = s.languages[0]?.name ?? "your favourite language";
  const lines = [
    top === "TypeScript" ? "Upgrade to TypeScript 8 on day one, then blame it for a bug you wrote." : `Write ${top} so idiomatic that a linter files a complaint about the rest of your team.`,
    s.ai.pct >= 10 ? "Merge an agent’s PR that’s better than yours. Tell no one." : "Finally let an agent write a test. It will be the best-documented test you own.",
    s.repos.abandoned >= 2 ? `Start ${s.repos.abandoned + 2} new side projects. Finish one. It will be a todo app.` : "Delete a repo called test2. Feel lighter immediately.",
    s.hours.nightPct >= 35 ? "Discover the morning. Hate it. Return to the night." : "Ship something on a Friday and get away with it. Once.",
  ];
  const kind = s.topRepo?.isOwn
    ? `Get a star on ${s.topRepo.name.split("/")[1]} from someone it saved a whole weekend for.`
    : `Help someone you’ve never met by fixing a bug in a repo you don’t own. Again.`;
  return [pick(L + "a", [lines[0]]), lines[1], lines[2], kind];
}

export const CHRONO_LABEL: Record<WrapStats["hours"]["chronotype"], string> = {
  vampire: "vampire", owl: "night owl", early: "early bird", nine2five: "9-to-5er", lunch: "lunch-break hacker", unknown: "mystery schedule",
};

export function posterTagline(s: WrapStats, style: "roast" | "brag" | "min") {
  if (style === "min") return "";
  if (style === "brag")
    return `Grateful for a year of building: ${fmt(s.total)} contributions, ${fmt(s.prs.merged)} PRs merged, ${s.longestStreak.len}-day streak. #GitALife`;
  if (s.hours.peak !== null && s.hours.sample >= 30) return `Shipped at ${hh(s.hours.peak)}, fixed it at ${String(s.hours.peak).padStart(2, "0")}:04, reverted it at ${String(s.hours.peak).padStart(2, "0")}:09.`;
  if (s.messages.sample >= 20) return `${fmt(s.total)} contributions. ${s.messages.fix} of them were “fix”. Probably.`;
  if (s.mode === "darkmatter") return `${fmt(s.total)} contributions, mostly classified. The NDA is the flex.`;
  if (s.mode === "ghost") return s.total ? `${fmt(s.total)} contributions. Quality over quantity. Allegedly.` : "A blank graph. Peak minimalism. Zero merge conflicts.";
  return `${fmt(s.total)} contributions. Not one of them was on fire. Probably.`;
}

/** First-person post text for sharing one card. Short, specific, and a little smug. */
export function shareLine(card: Card, s: WrapStats): string {
  const peak = s.hours.peak !== null ? `${String(s.hours.peak).padStart(2, "0")}:00` : null;
  const lines: Partial<Record<CardKind, string | null>> = {
    total: `${fmt(s.total)} contributions in 2026. ${s.ai.pct >= 30 ? "My agents and I make a great team." : "Hand-typed. Mostly."}`,
    ghost: s.total ? `${fmt(s.total)} contributions in 2026. Quality over quantity.` : "My 2026 GitHub graph is a blank canvas. Peak minimalism.",
    day: s.busiestDay ? `My busiest day of 2026: ${s.busiestDay.count} contributions in one day.` : null,
    streak: `${s.longestStreak.len}-day commit streak in 2026. Touch grass? Never heard of it.`,
    clock: peak ? `My peak coding hour in 2026: ${peak}. ${CHRONO_LABEL[s.hours.chronotype].replace(/^./, (c) => c.toUpperCase())}.` : null,
    weekend: `${Math.round(s.weekendPct)}% of my 2026 commits happened on weekends.`,
    langs: s.languages[0] ? `${s.languages[0].pct}% ${s.languages[0].name} in 2026.` : null,
    codeage: s.codeAge.age ? `My code age is ${s.codeAge.age}. My stack has opinions.` : null,
    repo: s.topRepo ? `My 2026 main character: ${s.topRepo.name}. Ship Power ${s.topRepo.shipPower}.` : null,
    messages: `I typed “fix” ${s.messages.fix} times in 2026. Did it get fixed? No comment.`,
    ai: s.ai.pct ? `${Math.round(s.ai.pct)}% of my 2026 commits were co-written by AI. Of course Claude did it.` : "0% AI co-authors in 2026. Artisanal, hand-typed code.",
    prs: `${fmt(s.prs.merged)} PRs merged and ${fmt(s.prs.reviews)} reviews in 2026.`,
    danger: `I shipped on Friday after 3 PM in 2026. Many times. No regrets.`,
    titles: s.titles.length ? `${s.titles.length} titles unlocked in 2026, including “${TITLE_BY_ID[s.titles[0]].name}”.` : null,
    twin: "Year in Git-a-Life found my code twin.",
    percentile: null, local: null,
    prophecy: "Year in Git-a-Life predicted my 2027. I’m scared.",
    quiz: null, build: null, ticker: null,
  };
  const archetype = `I’m ${s.archetype.name} on GitHub in 2026. What are you?`;
  return (card.kind === "poster" || card.kind === "archetype" ? archetype : lines[card.kind] ?? archetype);
}
