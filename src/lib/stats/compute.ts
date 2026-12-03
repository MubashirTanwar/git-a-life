import type { RawData } from "@/lib/github/fetch";
import { meanwhileFor } from "@/lib/copy/headlines";
import { ARCHETYPES } from "./archetypes";
import { ERAS, LANG_FALLBACK_COLORS } from "./eras";
import { parseLocation } from "./geo";
import { earnedTitles } from "./titles";
import type { WrapStats } from "./types";

const DAY = 864e5;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 1000) / 10 : 0);

const STOP = new Set(
  "a an the to of in on for and or with from by at is are be into as it its this that these those not no do does don't when if then than so but also just can should make makes made allow support improve minor meta readme docs doc tests test update updates updated add added adds use using via more some new remove removed bump version merge pull request branch main master".split(" "),
);
const PROFANITY = /\b(fuck\w*|shit\w*|damn|crap|bitch\w*|asshole|wtf)\b/gi;
const mask = (s: string) => s.replace(PROFANITY, (m) => m[0] + "▓".repeat(m.length - 1));

const AGENTS: [RegExp, string][] = [
  [/claude|anthropic/i, "Claude"],
  [/copilot/i, "Copilot"],
  [/cursor/i, "Cursor"],
  [/codex|openai|chatgpt/i, "Codex"],
  [/devin/i, "Devin"],
  [/gemini|jules|google-labs/i, "Gemini"],
  [/aider/i, "Aider"],
  [/windsurf|codeium/i, "Windsurf"],
  [/\bamp\b|sourcegraph/i, "Amp"],
];

export function computeStats(raw: RawData, year: number, now = new Date()): WrapStats {
  const u = raw.user;
  const cc = u.contributionsCollection;
  const loginLc = u.login.toLowerCase();
  const start = Date.UTC(year, 0, 1);
  const nDays = (Date.UTC(year + 1, 0, 1) - start) / DAY;
  const todayIdx = Math.floor((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - start) / DAY);

  // ---- calendar
  const days = new Array<number>(nDays).fill(0);
  for (const w of cc.contributionCalendar.weeks)
    for (const d of w.contributionDays) {
      const i = Math.round((Date.parse(d.date) - start) / DAY);
      if (i >= 0 && i < nDays) days[i] = d.contributionCount;
    }
  for (let i = Math.max(0, todayIdx + 1); i < nDays; i++) days[i] = -1;
  const live = days.map((c) => Math.max(0, c));
  const total = live.reduce((a, b) => a + b, 0);
  const iso = (i: number) => new Date(start + i * DAY).toISOString().slice(0, 10);

  const months = new Array(12).fill(0);
  const weekdays = new Array(7).fill(0);
  live.forEach((c, i) => {
    const d = new Date(start + i * DAY);
    months[d.getUTCMonth()] += c;
    weekdays[d.getUTCDay()] += c;
  });
  let bi = 0;
  live.forEach((c, i) => { if (c > live[bi]) bi = i; });
  let run = 0, best = 0, rs = 0, bs = -1, be = -1;
  live.forEach((c, i) => {
    if (c > 0) { if (!run) rs = i; run++; if (run > best) { best = run; bs = rs; be = i; } } else run = 0;
  });
  let cur = 0;
  for (let i = Math.min(todayIdx, nDays - 1); i >= 0 && live[i] > 0; i--) cur++;
  const holidays = (["01-01", "02-14", "12-25"] as const).filter((md) => {
    const i = Math.round((Date.UTC(year, +md.slice(0, 2) - 1, +md.slice(3)) - start) / DAY);
    return live[i] > 0;
  });

  // ---- commit sample: local hours, messages, AI trailers
  const hist = new Array(24).fill(0);
  let fridayLate = 0;
  const wordCount = new Map<string, number>();
  let fix = 0, wip = 0, fin = 0, revert = 0, rockets = 0, lenSum = 0, nMsg = 0;
  let shortest: string | null = null;
  const honestCands: string[] = [];
  const agentCount = new Map<string, number>();
  let aiCommits = 0;
  for (const c of raw.commits) {
    // "2026-10-06T15:43:52.000+07:00" — the wall-clock part is already local time
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2})/.exec(c.date);
    if (m) {
      const h = +m[4];
      hist[h]++;
      const dow = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay();
      if (dow === 5 && h >= 15) fridayLate++;
    }
    const first = c.message.split("\n")[0].trim();
    if (/^merge (pull request|branch|remote)/i.test(first)) continue;
    nMsg++;
    lenSum += first.length;
    const lower = first.toLowerCase();
    if (/\bfix/.test(lower)) fix++;
    if (/\bwip\b/.test(lower)) wip++;
    if (/\bfinal/.test(lower)) fin++;
    if (/^revert/.test(lower)) revert++;
    rockets += (c.message.match(/🚀|:rocket:/g) ?? []).length;
    if (first && (!shortest || first.length < shortest.length)) shortest = first;
    if (first.length <= 80 && /\b(please|pls|plz|idk|hope|pray|again|finally (?:works?|fixed|done)|ugh|oops|whoops|works now|i think|maybe|wtf|why\?|hopefully|this time|for real)\b/i.test(first)) honestCands.push(first);
    for (const w of lower.match(/[a-z][a-z'-]{1,}/g) ?? []) if (!STOP.has(w)) wordCount.set(w, (wordCount.get(w) ?? 0) + 1);
    const trailers = [...c.message.matchAll(/^co-authored-by:\s*(.+)$/gim)].map((x) => x[1]);
    const gen = /generated with \[?(claude code|cursor|copilot|codex)/i.exec(c.message)?.[1];
    const found = new Set<string>();
    for (const t of [...trailers, ...(gen ? [gen] : [])]) for (const [re, name] of AGENTS) if (re.test(t)) found.add(name);
    if (found.size) {
      aiCommits++;
      for (const n of found) agentCount.set(n, (agentCount.get(n) ?? 0) + 1);
    }
  }
  const sample = raw.commits.length;
  const sum = (hs: number[]) => hs.reduce((a, h) => a + hist[h], 0);
  const nightPct = pct(sum([20, 21, 22, 23, 0, 1, 2, 3, 4]), sample);
  const vampirePct = pct(sum([0, 1, 2, 3, 4]), sample);
  const earlyPct = pct(sum([5, 6, 7, 8]), sample);
  const peak = sample >= 10 ? hist.indexOf(Math.max(...hist)) : null;
  const chronotype: WrapStats["hours"]["chronotype"] =
    sample < 30 ? "unknown" : vampirePct >= 25 ? "vampire" : nightPct >= 35 ? "owl" : earlyPct >= 25 ? "early" : peak === 12 || peak === 13 ? "lunch" : "nine2five";

  // ---- languages: repo bytes weighted by the user's commits there
  const langW = new Map<string, { w: number; color: string | null }>();
  let commitsTotal = 0, commitsNewRepos = 0, commitsOthers = 0;
  for (const rc of cc.commitContributionsByRepository) {
    const n = rc.contributions.totalCount;
    const r = rc.repository;
    commitsTotal += n;
    if (r.createdAt?.startsWith(String(year))) commitsNewRepos += n;
    if (r.owner.login.toLowerCase() !== loginLc) commitsOthers += n;
    const edges = r.languages.edges;
    const bytes = edges.reduce((a, e) => a + e.size, 0);
    if (bytes > 0) for (const e of edges) {
      const cur = langW.get(e.node.name) ?? { w: 0, color: e.node.color };
      cur.w += (n * e.size) / bytes;
      langW.set(e.node.name, cur);
    } else if (r.primaryLanguage) {
      const cur = langW.get(r.primaryLanguage.name) ?? { w: 0, color: r.primaryLanguage.color };
      cur.w += n;
      langW.set(r.primaryLanguage.name, cur);
    }
  }
  const lw = [...langW.entries()].sort((a, b) => b[1].w - a[1].w);
  const lwTotal = lw.reduce((a, [, v]) => a + v.w, 0);
  const allLangs = lw.map(([name, v]) => ({ name, color: v.color ?? LANG_FALLBACK_COLORS[name] ?? "#9A9AA3", pct: lwTotal ? Math.round((v.w / lwTotal) * 100) : 0 }));
  const languages = allLangs.filter((l) => l.pct >= 1).slice(0, 5);
  const langCount = allLangs.filter((l) => l.pct >= 2).length;

  // ---- repos
  const top = [...cc.commitContributionsByRepository].sort((a, b) => b.contributions.totalCount - a.contributions.totalCount)[0];
  const created = cc.repositoryContributions.nodes.map((n) => n.repository?.nameWithOwner).filter(Boolean) as string[];
  const commitsByRepo = new Map(cc.commitContributionsByRepository.map((r) => [r.repository.nameWithOwner, r.contributions.totalCount]));
  const abandoned = created.filter((n) => (commitsByRepo.get(n) ?? 0) <= 3).length;
  const contributedTo = cc.commitContributionsByRepository.filter((r) => r.repository.owner.login.toLowerCase() !== loginLc).length;
  const starsTotal = u.repositories.nodes.reduce((a, r) => a + r.stargazerCount, 0);
  const earnedVals = Object.values(raw.starsEarned).filter((v): v is number => v !== null);
  const starsEarned = earnedVals.length ? earnedVals.reduce((a, b) => a + b, 0) : null;
  const topRepo = top
    ? (() => {
        const r = top.repository;
        const se = raw.starsEarned[r.nameWithOwner] ?? null;
        const shipPower = Math.round(clamp((Math.log10(1 + top.contributions.totalCount) * 260 + Math.log10(1 + r.stargazerCount) * 140 + Math.log10(1 + (se ?? 0)) * 80) / 1000) * 999) + 1;
        return {
          name: r.isPrivate ? "a private repo" : r.nameWithOwner,
          lang: r.primaryLanguage?.name ?? null,
          color: r.primaryLanguage?.color ?? null,
          commits: top.contributions.totalCount,
          stars: r.stargazerCount,
          starsEarned: se,
          createdAt: r.createdAt ?? null,
          isOwn: r.owner.login.toLowerCase() === loginLc,
          shipPower,
        };
      })()
    : null;

  // ---- PRs & issues
  const prs = {
    opened: raw.extras.opened || cc.totalPullRequestContributions,
    merged: raw.extras.merged,
    mergeRate: raw.extras.opened ? Math.min(100, Math.round((raw.extras.merged / raw.extras.opened) * 100)) : 0,
    reviews: raw.extras.reviewed || cc.totalPullRequestReviewContributions,
    issuesOpened: raw.extras.issues || cc.totalIssueContributions,
    issuesClosed: raw.extras.issuesClosed,
  };

  // ---- mode
  const restricted = cc.restrictedContributionsCount;
  const mode: WrapStats["mode"] = total < 50 ? "ghost" : restricted >= total * 0.5 ? "darkmatter" : "full";

  // ---- archetype (fixed thresholds until percentile calibration)
  const nightV = sample >= 30 ? clamp(nightPct / 70) : 0.3;
  const buildV = commitsTotal ? clamp((commitsNewRepos / commitsTotal + created.length / 20) / 1.2) : 0.3;
  const top3 = allLangs.slice(0, 3).filter((l) => l.pct >= 10).length;
  const polyV = clamp((langCount - 1) / 7 + (top3 >= 3 ? 0.2 : 0));
  const teamV = clamp((prs.reviews + commitsOthers + prs.merged) / Math.max(1, commitsTotal + prs.reviews + prs.merged) / 0.5);
  const code = (nightV >= 0.5 ? "N" : "D") + (buildV >= 0.4 ? "B" : "M") + (polyV >= 0.5 ? "P" : "S") + (teamV >= 0.5 ? "T" : "O");
  // Mostly-private devs still get a real archetype when there is enough public signal to read.
  const archKey = mode === "ghost" ? "GHOST" : mode === "darkmatter" && (total - restricted < 50 || sample < 30) ? "DARK" : code;
  const a = ARCHETYPES[archKey];

  // ---- code age
  const weighted = allLangs.filter((l) => l.pct >= 3);
  const wSum = weighted.reduce((x, l) => x + l.pct, 0);
  const avgBirth = wSum ? weighted.reduce((x, l) => x + (ERAS[l.name] ?? 2005) * l.pct, 0) / wSum : 2005;
  const oldTools = allLangs.some((l) => ["Makefile", "Shell", "Perl", "Vim Script"].includes(l.name)) ? 4 : 0;
  // 0 = unknown (no language data, e.g. ghosts)
  const age = !wSum ? 0 : Math.round(clamp(year - avgBirth + oldTools + (u.createdAt < "2012" ? 3 : 0), 3, 75));
  const eras = weighted.slice(0, 5).map((l) => ({ label: l.name, year: ERAS[l.name] ?? 2005 }));

  const { city, country } = parseLocation(u.location);
  const mw = mode !== "ghost" && live[bi] > 0 ? meanwhileFor(iso(bi)) : null;

  const base: Omit<WrapStats, "titles"> = {
    v: 1,
    year,
    computedAt: now.toISOString(),
    user: { login: u.login, name: u.name, avatarUrl: u.avatarUrl, createdAt: u.createdAt, location: u.location, followers: u.followers.totalCount, city, country },
    mode,
    total,
    restricted,
    days,
    months,
    busiestMonth: months.indexOf(Math.max(...months)),
    busiestDay: { date: iso(bi), count: live[bi] },
    longestStreak: { len: best, start: bs >= 0 ? iso(bs) : null, end: be >= 0 ? iso(be) : null },
    currentStreak: cur,
    activeDays: live.filter((c) => c > 0).length,
    weekdays,
    weekendPct: pct(weekdays[0] + weekdays[6], total),
    hours: { hist, sample, peak, nightPct, vampirePct, earlyPct, chronotype },
    fridayLate,
    holidays,
    languages,
    langCount,
    topRepo,
    repos: { created: created.length, abandoned, contributedTo },
    messages: {
      sample: nMsg,
      top: [...wordCount.entries()].sort((x, y) => y[1] - x[1]).slice(0, 6).map(([word, count]) => ({ word: mask(word), count })),
      fix, wip, final: fin, revert, rockets,
      avgLen: nMsg ? Math.round(lenSum / nMsg) : 0,
      shortest: shortest ? mask(shortest).slice(0, 60) : null,
      honest: honestCands.length ? mask(honestCands.sort((x, y) => x.length - y.length)[Math.floor(honestCands.length / 2)]) : null,
    },
    ai: {
      pct: pct(aiCommits, sample),
      sample,
      agents: [...agentCount.entries()].sort((x, y) => y[1] - x[1]).map(([name, count]) => ({ name, count, pct: pct(count, sample) })),
    },
    prs,
    stars: { total: starsTotal, earned: starsEarned },
    archetype: {
      code: archKey.length === 4 ? archKey : "",
      name: a.name,
      flatter: a.flatter,
      roast: a.roast,
      axes: [
        { left: "Daylight", right: "Nocturnal", value: nightV },
        { left: "Maintainer", right: "Builder", value: buildV },
        { left: "Specialist", right: "Polyglot", value: polyV },
        { left: "Solo", right: "Team", value: teamV },
      ],
    },
    codeAge: { age, eras },
    meanwhile: mw ? { date: iso(bi), headline: mw.headline, quip: mw.quip } : null,
  };
  return { ...base, titles: earnedTitles(base) };
}
