import { describe, expect, it } from "vitest";
import type { RawCommit, RawData } from "@/lib/github/fetch";
import { computeStats } from "@/lib/stats/compute";
import { similarity, twinVector, MIN_MATCH } from "@/lib/stats/twin";

const NOW = new Date("2026-12-03T12:00:00Z");

function raw(opts: { days?: Record<string, number>; commits?: RawCommit[]; location?: string | null; restricted?: number } = {}): RawData {
  const weeks: { contributionDays: { date: string; contributionCount: number }[] }[] = [];
  let week: { date: string; contributionCount: number }[] = [];
  for (let t = Date.UTC(2026, 0, 1); t <= Date.UTC(2026, 11, 31); t += 864e5) {
    const date = new Date(t).toISOString().slice(0, 10);
    week.push({ date, contributionCount: opts.days?.[date] ?? 0 });
    if (week.length === 7) { weeks.push({ contributionDays: week }); week = []; }
  }
  if (week.length) weeks.push({ contributionDays: week });
  const commitRepo = {
    contributions: { totalCount: 120 },
    repository: {
      nameWithOwner: "me/app", isPrivate: false, isFork: false, stargazerCount: 40, createdAt: "2026-02-01T00:00:00Z", owner: { login: "me" },
      primaryLanguage: { name: "TypeScript", color: "#3178c6" },
      languages: { edges: [{ size: 800, node: { name: "TypeScript", color: "#3178c6" } }, { size: 200, node: { name: "Rust", color: "#dea584" } }] },
    },
  };
  return {
    user: {
      login: "me", name: "Me", avatarUrl: "https://example.com/a.png", createdAt: "2015-01-01T00:00:00Z", location: opts.location ?? "Lahore, Pakistan", databaseId: 1,
      followers: { totalCount: 3 },
      contributionsCollection: {
        totalCommitContributions: 120, totalIssueContributions: 2, totalPullRequestContributions: 5, totalPullRequestReviewContributions: 9,
        totalRepositoryContributions: 1, restrictedContributionsCount: opts.restricted ?? 0,
        contributionCalendar: { totalContributions: 0, weeks },
        commitContributionsByRepository: [commitRepo],
        repositoryContributions: { totalCount: 1, nodes: [{ repository: { nameWithOwner: "me/app" } }] },
      },
      repositories: { totalCount: 1, nodes: [{ nameWithOwner: "me/app", createdAt: "2026-02-01T00:00:00Z", stargazerCount: 40, primaryLanguage: { name: "TypeScript", color: "#3178c6" } }] },
    },
    extras: { merged: 9, opened: 10, issues: 2, issuesClosed: 1, reviewed: 9 },
    commits: opts.commits ?? [],
    starsEarned: { "me/app": 25 },
    fetchedAt: NOW.toISOString(),
  };
}

const commit = (date: string, message: string, i: number): RawCommit => ({ sha: "s" + i, date, message, repo: "me/app" });

describe("calendar stats", () => {
  it("finds the longest streak, busiest day and marks future days", () => {
    const days: Record<string, number> = { "2026-03-01": 2, "2026-03-02": 3, "2026-03-03": 1, "2026-03-10": 9, "2026-12-01": 1 };
    for (let d = 1; d <= 60; d++) days[new Date(Date.UTC(2026, 3, d)).toISOString().slice(0, 10)] = 1; // Apr 1 → May 30
    const s = computeStats(raw({ days }), 2026, NOW);
    expect(s.longestStreak.len).toBe(60);
    expect(s.longestStreak.start).toBe("2026-04-01");
    expect(s.busiestDay).toEqual({ date: "2026-03-10", count: 9 });
    expect(s.days[364]).toBe(-1); // Dec 31 is in the future
    expect(s.total).toBe(2 + 3 + 1 + 9 + 1 + 60);
  });
});

describe("commit sample", () => {
  it("uses each commit's local wall-clock hour, not UTC", () => {
    const commits = Array.from({ length: 40 }, (_, i) => commit(`2026-05-0${(i % 7) + 1}T23:${String(i % 60).padStart(2, "0")}:00.000+05:00`, "fix thing", i));
    const s = computeStats(raw({ commits }), 2026, NOW);
    expect(s.hours.peak).toBe(23);
    expect(s.hours.chronotype).toBe("owl");
  });

  it("detects AI co-authors and counts each commit once", () => {
    const commits = [
      commit("2026-05-01T10:00:00.000+00:00", "feat: x\n\nCo-authored-by: Claude <noreply@anthropic.com>", 1),
      commit("2026-05-01T11:00:00.000+00:00", "feat: y\n\nCo-authored-by: Copilot <copilot@github.com>\nCo-authored-by: Claude <noreply@anthropic.com>", 2),
      commit("2026-05-01T12:00:00.000+00:00", "fix: z", 3),
      commit("2026-05-01T13:00:00.000+00:00", "chore\n\n🤖 Generated with [Claude Code](https://claude.com/claude-code)", 4),
    ];
    const s = computeStats(raw({ commits }), 2026, NOW);
    expect(s.ai.pct).toBe(75);
    expect(s.ai.agents[0]).toMatchObject({ name: "Claude", count: 3 });
  });

  it("masks profanity in displayed messages", () => {
    const commits = Array.from({ length: 25 }, (_, i) => commit("2026-05-01T10:00:00.000+00:00", i === 0 ? "shit" : "please work this time", i));
    const s = computeStats(raw({ commits }), 2026, NOW);
    expect(s.messages.shortest).toBe("s▓▓▓");
    expect(s.messages.honest).toBe("please work this time");
  });
});

describe("misc", () => {
  it("parses location, languages and ghost mode", () => {
    const s = computeStats(raw({ days: { "2026-01-01": 3 } }), 2026, NOW);
    expect(s.user).toMatchObject({ city: "Lahore", country: "Pakistan" });
    expect(s.languages.map((l) => l.name)).toEqual(["TypeScript", "Rust"]);
    expect(s.mode).toBe("ghost");
    expect(s.titles).toContain("newyear");
    expect(s.stars.earned).toBe(25);
  });

  it("twin similarity is 1 for identical vectors and needs a real sample", () => {
    const commits = Array.from({ length: 40 }, (_, i) => commit(`2026-05-0${(i % 7) + 1}T2${i % 4}:00:00.000+00:00`, "x", i));
    const days: Record<string, number> = {};
    for (let d = 1; d <= 80; d++) days[new Date(Date.UTC(2026, 1, d)).toISOString().slice(0, 10)] = 2;
    const s = computeStats(raw({ days, commits }), 2026, NOW);
    const v = twinVector(s)!;
    expect(similarity(v, v)).toBeCloseTo(1, 5);
    expect(similarity(v, v)).toBeGreaterThanOrEqual(MIN_MATCH);
    expect(twinVector(computeStats(raw({ days }), 2026, NOW))).toBeNull(); // no commit sample → no twin
  });
});

describe("mostly-private devs (regression: real accounts all became Dark Matter)", () => {
  const days: Record<string, number> = {};
  for (let d = 1; d <= 300; d++) days[new Date(Date.UTC(2026, 0, d)).toISOString().slice(0, 10)] = 4; // 1,200
  const commits = Array.from({ length: 60 }, (_, i) => commit(`2026-05-0${(i % 7) + 1}T14:00:00.000+05:30`, "feat: thing", i));

  it("gets a real archetype when there is enough public signal", () => {
    const s = computeStats(raw({ days, commits, restricted: 900 }), 2026, NOW);
    expect(s.mode).toBe("darkmatter");
    expect(s.archetype.code).toMatch(/^[DN][BM][SP][OT]$/);
  });

  it("stays Dark Matter when nearly everything is private", () => {
    const s = computeStats(raw({ days, restricted: 1180 }), 2026, NOW);
    expect(s.archetype.name).toBe("Dark Matter Developer");
  });
});
