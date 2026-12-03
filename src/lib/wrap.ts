import "server-only";
import { createHash } from "node:crypto";
import { and, eq, gt, sql as dsql } from "drizzle-orm";
import { db, lockSql, sql, schema } from "@/lib/db";
import { fetchUser, GitHubError } from "@/lib/github/fetch";
import { computeStats } from "@/lib/stats/compute";
import type { WrapStats } from "@/lib/stats/types";
import { MIN_MATCH, similarity, twinKey, twinReasons, twinVector, type TwinVec } from "@/lib/stats/twin";

export const YEAR = 2026;
export const STATS_VERSION = 2; // bump whenever compute changes: stale wraps refresh on next view
const FRESH_MS = 12 * 3600e3; // recompute at most every 12 h during December
const RETRY_PARTIAL_MS = 10 * 60e3; // a wrap cut short by rate limits is retried after 10 min
const NEW_WRAPS_PER_IP_PER_HOUR = 15;
const LOGIN_RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

export const validLogin = (l: string) => LOGIN_RE.test(l);
export type WrapRow = typeof schema.wraps.$inferSelect;

export async function getWrap(login: string): Promise<WrapRow | null> {
  const [row] = await db.select().from(schema.wraps).where(and(eq(schema.wraps.loginLc, login.toLowerCase()), eq(schema.wraps.year, YEAR))).limit(1);
  return row ?? null;
}

export async function isOptedOut(login: string) {
  const [r] = await db.select().from(schema.optouts).where(eq(schema.optouts.loginLc, login.toLowerCase())).limit(1);
  return !!r;
}

export function isFresh(row: WrapRow | null) {
  return !!row && row.status === "ready" && row.statsVersion === STATS_VERSION && !!row.computedAt && Date.now() - row.computedAt.getTime() < FRESH_MS;
}

export type EnsureResult =
  | { status: "ready" }
  | { status: "running"; phase: string | null }
  | { status: "notfound" | "optout" | "ratelimited" | "failed"; message: string };

/** Compute (or reuse) a wrap. Safe to call concurrently: a per-login advisory lock prevents duplicate work. */
export async function ensureWrap(login: string, ip: string, opts: { force?: boolean; ref?: string | null } = {}): Promise<EnsureResult> {
  if (!validLogin(login)) return { status: "notfound", message: "That isn’t a valid GitHub username." };
  if (await isOptedOut(login)) return { status: "optout", message: "This developer has opted out of Git a Life." };
  const loginLc = login.toLowerCase();
  const existing = await getWrap(login);
  if (!opts.force && isFresh(existing)) return { status: "ready" };

  const ipHash = createHash("sha256").update(ip + (process.env.IP_SALT ?? "gw")).digest("hex").slice(0, 32);
  const [{ n }] = await db
    .select({ n: dsql<number>`count(*)::int` })
    .from(schema.computeLog)
    .where(and(eq(schema.computeLog.ipHash, ipHash), gt(schema.computeLog.createdAt, new Date(Date.now() - 3600e3))));
  if (n >= NEW_WRAPS_PER_IP_PER_HOUR && !existing) return { status: "ratelimited", message: "Easy there. Too many new wraps from your network this hour. Try again soon." };

  // One worker per login. pg_try_advisory_lock is session-scoped, so hold a dedicated connection.
  const reserved = await lockSql.reserve();
  try {
    const [{ locked }] = await reserved<{ locked: boolean }[]>`select pg_try_advisory_lock(hashtext(${loginLc + ":" + YEAR})) as locked`;
    if (!locked) return { status: "running", phase: existing?.phase ?? "fetch" };
    try {
      await db.insert(schema.computeLog).values({ ipHash, loginLc });
      // A refresh keeps an existing ready wrap visible; only brand-new wraps show the build screen.
      await upsert(loginLc, existing?.status === "ready" ? { phase: "fetch", error: null } : { login, status: "running", phase: "fetch", error: null });
      const t0 = Date.now();
      const raw = await fetchUser(login, YEAR, (phase) => upsert(loginLc, { phase }).then(() => {}));
      await upsert(loginLc, { phase: "compute" });
      const s = computeStats(raw, YEAR);
      // Never let a rate-limited refresh replace a better wrap: keep the old one and retry soon.
      const old = existing?.status === "ready" && existing.statsVersion === STATS_VERSION ? (existing.stats as WrapStats | null) : null;
      if (raw.commitsLimited && old && s.hours.sample < old.hours.sample) {
        await upsert(loginLc, { phase: "done", computedAt: new Date(Date.now() - FRESH_MS + RETRY_PARTIAL_MS) });
        return { status: "ready" };
      }
      const tv = twinVector(s);
      await upsert(loginLc, {
        login: s.user.login,
        githubId: raw.user.databaseId,
        status: "ready",
        phase: "done",
        statsVersion: STATS_VERSION,
        stats: s,
        archetype: s.archetype.name,
        titles: s.titles,
        contributions: s.total,
        longestStreak: s.longestStreak.len,
        nightPct: s.hours.sample >= 30 ? s.hours.nightPct : null,
        weekendPct: s.weekendPct,
        aiPct: s.ai.sample >= 20 ? s.ai.pct : null,
        langsCount: s.langCount,
        prsMerged: s.prs.merged,
        reviews: s.prs.reviews,
        starsEarned: s.stars.earned,
        codeAge: s.codeAge.age,
        country: s.user.country,
        city: s.user.city,
        twinKey: tv ? twinKey(tv) : null,
        twinVec: tv,
        avatarUrl: s.user.avatarUrl,
        name: s.user.name,
        fetchMs: Date.now() - t0,
        // a partial wrap is still shown, but goes stale quickly so it gets completed
        computedAt: raw.commitsLimited ? new Date(Date.now() - FRESH_MS + RETRY_PARTIAL_MS) : new Date(),
      });
      // Referral: a brand-new wrap that arrived through someone's share link.
      const ref = opts.ref?.toLowerCase();
      if (!existing && ref && ref !== loginLc && validLogin(ref)) {
        const bumped = await sql`update wraps set referrals = referrals + 1 where login_lc = ${ref} and year = ${YEAR} and status = 'ready'`;
        if (bumped.count) await upsert(loginLc, { refBy: ref });
      }
      return { status: "ready" };
    } catch (e) {
      if (e instanceof GitHubError && e.status === 404) {
        await upsert(loginLc, { login, status: "notfound", phase: null, error: "not found" });
        return { status: "notfound", message: `We couldn’t find @${login} on GitHub.` };
      }
      const msg = e instanceof Error ? e.message : String(e);
      // keep an older ready wrap if we have one
      await upsert(loginLc, existing?.status === "ready" ? { status: "ready", phase: "done", error: msg } : { status: "failed", phase: null, error: msg });
      if (existing?.status === "ready") return { status: "ready" };
      return { status: "failed", message: e instanceof GitHubError && (e.status === 403 || e.status === 429) ? "GitHub is rate-limiting us. It’s been a year for them too. Try again in a minute." : "Something broke while unwrapping. Try again." };
    } finally {
      await reserved`select pg_advisory_unlock(hashtext(${loginLc + ":" + YEAR}))`;
    }
  } finally {
    reserved.release();
  }
}

async function upsert(loginLc: string, v: Partial<typeof schema.wraps.$inferInsert>) {
  await db
    .insert(schema.wraps)
    .values({ loginLc, year: YEAR, login: v.login ?? loginLc, ...v })
    .onConflictDoUpdate({ target: [schema.wraps.loginLc, schema.wraps.year], set: v });
}

// ---------------------------------------------------------------- twin

export type Twin = { login: string; name: string | null; avatarUrl: string | null; city: string | null; country: string | null; match: number; reasons: string[] };

/** Best match among other wrapped devs. Returns null unless the match is ≥ MIN_MATCH. */
export async function findTwin(row: WrapRow): Promise<Twin | null> {
  const me = row.twinVec as TwinVec | null;
  if (!me || !row.twinKey) return null;
  const lang = row.twinKey.split(":")[0];
  const candidates = await sql<{ login: string; name: string | null; avatar_url: string | null; city: string | null; country: string | null; twin_vec: TwinVec }[]>`
    select w.login, w.name, w.avatar_url, w.city, w.country, w.twin_vec
    from wraps w
    where w.year = ${YEAR} and w.status = 'ready' and w.twin_opt_in and w.twin_vec is not null
      and w.login_lc <> ${row.loginLc}
      and (w.twin_key = ${row.twinKey} or w.twin_key like ${lang + ":%"})
      and not exists (select 1 from optouts o where o.login_lc = w.login_lc)
    order by (w.twin_key = ${row.twinKey}) desc, w.computed_at desc
    limit 2000`;
  let best: (typeof candidates)[number] | null = null;
  let bestSim = 0;
  for (const c of candidates) {
    const s = similarity(me, c.twin_vec);
    if (s > bestSim) { bestSim = s; best = c; }
  }
  if (!best || bestSim < MIN_MATCH) return null;
  return {
    login: best.login, name: best.name, avatarUrl: best.avatar_url, city: best.city, country: best.country,
    match: Math.round(bestSim * 100), reasons: twinReasons(me, best.twin_vec),
  };
}

// ---------------------------------------------------------------- percentiles & local rank

const MIN_POOL = 50;
const METRICS = [
  { col: "night_pct", label: "night owls" },
  { col: "longest_streak", label: "for longest streak" },
  { col: "contributions", label: "for contributions" },
  { col: "reviews", label: "code reviewers" },
  { col: "ai_pct", label: "for AI co-authoring" },
  { col: "stars_earned", label: "for stars earned" },
] as const;

export type Percentile = { label: string; top: number; pool: number };

/** The user's single best "Top X%" among all wrapped devs (always flattering). Null until the pool is big enough. */
export async function bestPercentile(row: WrapRow): Promise<Percentile | null> {
  const vals: Record<string, number | null> = {
    night_pct: row.nightPct, longest_streak: row.longestStreak, contributions: row.contributions,
    reviews: row.reviews, ai_pct: row.aiPct, stars_earned: row.starsEarned,
  };
  let best: Percentile | null = null;
  for (const m of METRICS) {
    const v = vals[m.col];
    if (v === null || v === undefined || v <= 0) continue;
    const [r] = await sql<{ above: number; pool: number }[]>`
      select count(*) filter (where ${sql(m.col)} > ${v})::int as above, count(${sql(m.col)})::int as pool
      from wraps where year = ${YEAR} and status = 'ready'`;
    if (r.pool < MIN_POOL) continue;
    const top = Math.max(1, Math.ceil(((r.above + 1) / r.pool) * 100));
    if (!best || top < best.top) best = { label: m.label, top, pool: r.pool };
  }
  return best;
}

export type LocalRank = { place: string; rank: number; pool: number; label: string };

export async function localRank(row: WrapRow): Promise<LocalRank | null> {
  for (const [col, place] of [["city", row.city], ["country", row.country]] as const) {
    if (!place) continue;
    for (const m of [{ c: "contributions", label: "most active dev" }, { c: "night_pct", label: "night owl" }, { c: "longest_streak", label: "longest streak" }] as const) {
      const v = (m.c === "contributions" ? row.contributions : m.c === "night_pct" ? row.nightPct : row.longestStreak) ?? null;
      if (v === null || v <= 0) continue;
      const [r] = await sql<{ above: number; pool: number }[]>`
        select count(*) filter (where ${sql(m.c)} > ${v})::int as above, count(*)::int as pool
        from wraps where year = ${YEAR} and status = 'ready' and ${sql(col)} = ${place}`;
      if (r.pool >= MIN_POOL && r.above < 100) return { place, rank: r.above + 1, pool: r.pool, label: m.label };
    }
  }
  return null;
}
