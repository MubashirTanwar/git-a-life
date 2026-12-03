import {
  bigint,
  bigserial,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type { WrapStats } from "@/lib/stats/types";
import type { TwinVec } from "@/lib/stats/twin";

/** One row per (GitHub login, year). The DB is the cache: nothing is recomputed while fresh. */
export const wraps = pgTable(
  "wraps",
  {
    loginLc: text("login_lc").notNull(),
    year: integer("year").notNull(),
    login: text("login").notNull(),
    githubId: bigint("github_id", { mode: "number" }),
    status: text("status").notNull().default("pending"), // pending | running | ready | failed | notfound | optout
    phase: text("phase"), // build-screen progress
    statsVersion: integer("stats_version").notNull().default(1),
    stats: jsonb("stats").$type<WrapStats>(),
    archetype: text("archetype"),
    titles: text("titles").array(),
    // indexed numerics for percentiles
    contributions: integer("contributions"),
    longestStreak: integer("longest_streak"),
    nightPct: real("night_pct"),
    weekendPct: real("weekend_pct"),
    aiPct: real("ai_pct"),
    langsCount: integer("langs_count"),
    prsMerged: integer("prs_merged"),
    reviews: integer("reviews"),
    starsEarned: integer("stars_earned"),
    codeAge: integer("code_age"),
    country: text("country"),
    city: text("city"),
    twinOptIn: boolean("twin_opt_in").notNull().default(true),
    twinKey: text("twin_key"),
    twinVec: jsonb("twin_vec").$type<TwinVec>(),
    referrals: integer("referrals").notNull().default(0),
    refBy: text("ref_by"),
    avatarUrl: text("avatar_url"),
    name: text("name"),
    error: text("error"),
    fetchMs: integer("fetch_ms"),
    computedAt: timestamp("computed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.loginLc, t.year] }),
    index("wraps_contrib_idx").on(t.year, t.contributions),
    index("wraps_streak_idx").on(t.year, t.longestStreak),
    index("wraps_night_idx").on(t.year, t.nightPct),
    index("wraps_ai_idx").on(t.year, t.aiPct),
    index("wraps_country_idx").on(t.year, t.country),
    index("wraps_archetype_idx").on(t.year, t.archetype),
    index("wraps_twin_idx").on(t.year, t.twinKey),
  ],
);

export const optouts = pgTable("optouts", {
  loginLc: text("login_lc").primaryKey(),
  githubId: bigint("github_id", { mode: "number" }),
  method: text("method"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }).defaultNow(),
});

export const shareEvents = pgTable("share_events", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  loginLc: text("login_lc").notNull(),
  card: text("card").notNull(),
  channel: text("channel").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Per-IP throttle for *new* computations (cached views are free). */
export const computeLog = pgTable(
  "compute_log",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    ipHash: text("ip_hash").notNull(),
    loginLc: text("login_lc").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("compute_log_ip_idx").on(t.ipHash, t.createdAt)],
);
