import "server-only";

/**
 * GitHub data fetching. Public data only, server token(s) only.
 * Cost per user: 2 GraphQL points + 4 commit-search calls + ≤10 REST calls.
 * Commit search (30/min/token) is the bottleneck, so tokens are pooled.
 */

const API = "https://api.github.com";
const tokens = (process.env.GITHUB_TOKEN ?? "").split(",").map((t) => t.trim()).filter(Boolean);
if (!tokens.length) console.warn("[github] GITHUB_TOKEN is not set");

type Bucket = { token: string; searchRemaining: number; searchReset: number; coreRemaining: number };
const buckets: Bucket[] = tokens.map((token) => ({ token, searchRemaining: 30, searchReset: 0, coreRemaining: 5000 }));

function pick(kind: "search" | "core"): Bucket {
  const now = Date.now() / 1000;
  for (const b of buckets) if (b.searchReset < now) b.searchRemaining = 30;
  const sorted = [...buckets].sort((a, b) =>
    kind === "search" ? b.searchRemaining - a.searchRemaining : b.coreRemaining - a.coreRemaining,
  );
  if (!sorted[0]) throw new GitHubError("No GitHub token configured", 500);
  return sorted[0];
}

export class GitHubError extends Error {
  constructor(message: string, public status: number, public retryAfter?: number) {
    super(message);
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const MAX_SEARCH_WAIT_S = 40;

/** Commit search allows 30 calls/min per token. Wait for the window instead of failing. */
async function gh(path: string, kind: "search" | "core", accept = "application/vnd.github+json"): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    if (kind === "search") {
      const b = pick("search");
      const wait = b.searchReset - Date.now() / 1000;
      if (b.searchRemaining <= 0 && wait > 0) {
        if (wait > MAX_SEARCH_WAIT_S) throw new GitHubError("GitHub search rate limit", 429, wait);
        await sleep(wait * 1000 + 300);
        b.searchRemaining = 30;
      }
    }
    try {
      return await ghOnce(path, kind, accept);
    } catch (e) {
      if (kind !== "search" || attempt >= 2 || !(e instanceof GitHubError) || (e.retryAfter ?? 99) > MAX_SEARCH_WAIT_S) throw e;
      await sleep((e.retryAfter ?? 5) * 1000 + 300);
    }
  }
}

async function ghOnce(path: string, kind: "search" | "core", accept: string) {
  const b = pick(kind);
  const res = await fetch(API + path, {
    headers: { Authorization: `Bearer ${b.token}`, Accept: accept, "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "git-a-life" },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const rem = Number(res.headers.get("x-ratelimit-remaining"));
  const reset = Number(res.headers.get("x-ratelimit-reset"));
  if (kind === "search" && !Number.isNaN(rem)) { b.searchRemaining = rem; b.searchReset = reset; }
  if (kind === "core" && !Number.isNaN(rem)) b.coreRemaining = rem;
  if (res.status === 403 || res.status === 429) {
    const ra = Number(res.headers.get("retry-after")) || Math.max(1, reset - Date.now() / 1000);
    throw new GitHubError("GitHub rate limit", res.status, ra);
  }
  return res;
}

export async function gql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const b = pick("core");
  const res = await fetch(API + "/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${b.token}`, "Content-Type": "application/json", "User-Agent": "git-a-life" },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (res.status === 403 || res.status === 429) throw new GitHubError("GitHub rate limit", res.status, Number(res.headers.get("retry-after")) || 60);
  if (!res.ok) throw new GitHubError(`GitHub GraphQL ${res.status}`, res.status);
  const json = (await res.json()) as { data?: T; errors?: { type?: string; message: string }[] };
  if (json.errors?.length) {
    if (json.errors.some((e) => e.type === "NOT_FOUND")) throw new GitHubError("User not found", 404);
    if (!json.data) throw new GitHubError(json.errors[0].message, 502);
  }
  return json.data as T;
}

const WRAPPED = /* GraphQL */ `
query Wrapped($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    login name avatarUrl createdAt location databaseId
    followers { totalCount }
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions totalIssueContributions totalPullRequestContributions
      totalPullRequestReviewContributions totalRepositoryContributions
      restrictedContributionsCount
      contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
      commitContributionsByRepository(maxRepositories: 50) {
        contributions { totalCount }
        repository { nameWithOwner isPrivate isFork stargazerCount createdAt owner { login }
          primaryLanguage { name color }
          languages(first: 6, orderBy: {field: SIZE, direction: DESC}) { edges { size node { name color } } } }
      }
      repositoryContributions(first: 100) { totalCount nodes { repository { nameWithOwner } } }
    }
    repositories(first: 50, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC, orderBy: {field: STARGAZERS, direction: DESC}) {
      totalCount nodes { nameWithOwner createdAt stargazerCount primaryLanguage { name color } }
    }
  }
}`;

const EXTRAS = /* GraphQL */ `
query Extras($merged: String!, $opened: String!, $issues: String!, $issuesClosed: String!, $reviewed: String!) {
  merged: search(type: ISSUE, query: $merged, first: 0) { issueCount }
  opened: search(type: ISSUE, query: $opened, first: 0) { issueCount }
  issues: search(type: ISSUE, query: $issues, first: 0) { issueCount }
  issuesClosed: search(type: ISSUE, query: $issuesClosed, first: 0) { issueCount }
  reviewed: search(type: ISSUE, query: $reviewed, first: 0) { issueCount }
}`;

export type RawRepoContrib = {
  contributions: { totalCount: number };
  repository: {
    nameWithOwner: string; isPrivate: boolean; isFork: boolean; stargazerCount: number; createdAt: string;
    owner: { login: string };
    primaryLanguage: { name: string; color: string | null } | null;
    languages: { edges: { size: number; node: { name: string; color: string | null } }[] };
  };
};

export type RawUser = {
  login: string; name: string | null; avatarUrl: string; createdAt: string; location: string | null; databaseId: number;
  followers: { totalCount: number };
  contributionsCollection: {
    totalCommitContributions: number; totalIssueContributions: number; totalPullRequestContributions: number;
    totalPullRequestReviewContributions: number; totalRepositoryContributions: number; restrictedContributionsCount: number;
    contributionCalendar: { totalContributions: number; weeks: { contributionDays: { date: string; contributionCount: number }[] }[] };
    commitContributionsByRepository: RawRepoContrib[];
    repositoryContributions: { totalCount: number; nodes: { repository: { nameWithOwner: string } | null }[] };
  };
  repositories: { totalCount: number; nodes: { nameWithOwner: string; createdAt: string; stargazerCount: number; primaryLanguage: { name: string; color: string | null } | null }[] };
};

export type RawCommit = { sha: string; date: string; message: string; repo: string };

export type RawData = {
  user: RawUser;
  extras: { merged: number; opened: number; issues: number; issuesClosed: number; reviewed: number };
  commits: RawCommit[];
  /** true when GitHub's search limit cut the commit sample short */
  commitsLimited?: boolean;
  starsEarned: Record<string, number | null>;
  fetchedAt: string;
};

type Phase = (p: string) => Promise<void> | void;

export async function fetchUser(login: string, year: number, onPhase: Phase = () => {}): Promise<RawData> {
  const from = `${year}-01-01T00:00:00Z`;
  const to = `${year}-12-31T23:59:59Z`;
  const range = `${year}-01-01..${year}-12-31`;

  await onPhase("fetch");
  const [{ user }, extras] = await Promise.all([
    gql<{ user: RawUser | null }>(WRAPPED, { login, from, to }),
    gql<Record<string, { issueCount: number }>>(EXTRAS, {
      merged: `author:${login} type:pr is:merged merged:${range}`,
      opened: `author:${login} type:pr created:${range}`,
      issues: `author:${login} type:issue created:${range}`,
      issuesClosed: `author:${login} type:issue is:closed created:${range}`,
      reviewed: `reviewed-by:${login} type:pr -author:${login} created:${range}`,
    }).catch(() => null),
  ]);
  if (!user) throw new GitHubError("User not found", 404);

  await onPhase("commits");
  const commits = await searchCommitsSample(login, year);

  await onPhase("stars");
  const own = user.repositories.nodes.filter((r) => r.stargazerCount > 0).slice(0, 5);
  const starsEarned: Record<string, number | null> = {};
  await Promise.all(own.map(async (r) => { starsEarned[r.nameWithOwner] = await starsEarnedIn(r.nameWithOwner, year); }));

  const n = (k: string) => extras?.[k]?.issueCount ?? 0;
  return {
    user,
    extras: { merged: n("merged"), opened: n("opened"), issues: n("issues"), issuesClosed: n("issuesClosed"), reviewed: n("reviewed") },
    commits: commits.items,
    commitsLimited: commits.limited,
    starsEarned,
    fetchedAt: new Date().toISOString(),
  };
}

/** One search per quarter (100 newest each) → up to 400 commits spread across the year, with local tz offsets. */
async function searchCommitsSample(login: string, year: number): Promise<{ items: RawCommit[]; limited: boolean }> {
  const q = [["01-01", "03-31"], ["04-01", "06-30"], ["07-01", "09-30"], ["10-01", "12-31"]];
  const seen = new Set<string>();
  const out: RawCommit[] = [];
  let limited = false;
  for (const [a, b] of q) {
    const query = encodeURIComponent(`author:${login} author-date:${year}-${a}..${year}-${b}`);
    try {
      const res = await gh(`/search/commits?q=${query}&sort=author-date&order=desc&per_page=100`, "search");
      if (!res.ok) { if (res.status !== 422) limited = true; continue; }
      const json = (await res.json()) as {
        items?: { sha: string; commit: { message: string; author: { date: string } }; repository?: { full_name: string; fork: boolean } }[];
      };
      for (const it of json.items ?? []) {
        if (it.repository?.fork) continue;
        // forks of the same repo share commit SHAs — dedupe
        if (seen.has(it.sha)) continue;
        seen.add(it.sha);
        out.push({ sha: it.sha, date: it.commit.author.date, message: it.commit.message, repo: it.repository?.full_name ?? "" });
      }
    } catch (e) {
      if (e instanceof GitHubError && e.status === 404) continue;
      // Rate limited even after waiting, or a timeout: keep what we have and mark the wrap for a quick retry.
      limited = true;
      if (e instanceof GitHubError) break;
    }
  }
  return { items: out, limited };
}

/** Stars earned this year via the weekly star-history endpoint (2026). Null when unavailable. */
async function starsEarnedIn(nameWithOwner: string, year: number): Promise<number | null> {
  let earned = 0;
  let found = false;
  for (let page = 1; page <= 2; page++) {
    try {
      const res = await gh(`/repos/${nameWithOwner}/stargazers/history?page=${page}`, "core");
      if (!res.ok) return found ? earned : null;
      // [{ week: unix seconds (week start), total: new stars that week, days: [7] }], newest first, 30 per page
      const weeks = (await res.json()) as { week: number; total: number }[];
      if (!Array.isArray(weeks) || !weeks.length) break;
      const yearOf = (w: { week: number }) => new Date(w.week * 1000).getUTCFullYear();
      for (const w of weeks) {
        if (yearOf(w) !== year) continue;
        found = true;
        earned += w.total || 0;
      }
      if (yearOf(weeks[weeks.length - 1]) < year) break;
    } catch {
      return found ? earned : null;
    }
  }
  return found ? earned : null;
}

export const OPTOUT_GIST_FILE = "git-a-life-optout.txt";

/** Proof of account ownership: a public gist by the user containing OPTOUT_GIST_FILE. Returns the user's GitHub id. */
export async function verifyOptoutGist(login: string): Promise<{ ok: true; githubId: number } | { ok: false; reason: "nouser" | "nogist" }> {
  const u = await gh(`/users/${encodeURIComponent(login)}`, "core");
  if (u.status === 404) return { ok: false, reason: "nouser" };
  const user = (await u.json()) as { id: number };
  const res = await gh(`/users/${encodeURIComponent(login)}/gists?per_page=30`, "core");
  if (!res.ok) return { ok: false, reason: "nogist" };
  const gists = (await res.json()) as { public: boolean; files: Record<string, unknown> }[];
  return gists.some((g) => g.public && OPTOUT_GIST_FILE in g.files) ? { ok: true, githubId: user.id } : { ok: false, reason: "nogist" };
}
