import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type Pg = ReturnType<typeof postgres>;
type Pools = { sql: Pg; lockSql: Pg };

// Reuse pools across hot reloads in dev, and across invocations in one serverless instance.
const g = globalThis as unknown as { __pools?: Pools };

/** Connect lazily: importing this module never needs DATABASE_URL, so builds can't fail on a missing env var. */
function pools(): Pools {
  if (g.__pools) return g.__pools;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  // Neon/Vercel also provide a direct (non-PgBouncer) URL. Session-level advisory locks need it.
  const directUrl = process.env.DATABASE_URL_UNPOOLED || url;
  // PgBouncer in transaction mode can't keep server-side prepared statements across transactions.
  const pooled = /-pooler\.|pgbouncer=true/.test(url);
  const sql = postgres(url, { max: 10, idle_timeout: 20, prepare: !pooled });
  const lockSql = directUrl === url ? sql : postgres(directUrl, { max: 3, idle_timeout: 20 });
  return (g.__pools = { sql, lockSql });
}

/** Forward every use (tagged-template calls and methods like .reserve()) to the lazily created pool. */
function lazy(pick: (p: Pools) => Pg): Pg {
  return new Proxy(function () {} as unknown as Pg, {
    apply: (_t, _this, args) => (pick(pools()) as unknown as (...a: unknown[]) => unknown)(...args),
    get: (_t, prop) => {
      const target = pick(pools()) as unknown as Record<string | symbol, unknown>;
      const v = target[prop];
      return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(target) : v;
    },
  });
}

export const sql = lazy((p) => p.sql);
/** Direct connection for pg_advisory_lock, which is session-scoped and breaks behind PgBouncer. */
export const lockSql = lazy((p) => p.lockSql);

let _db: ReturnType<typeof drizzle<typeof schema>> | undefined;
export const db = new Proxy({} as NonNullable<typeof _db>, {
  get: (_t, prop) => {
    _db ??= drizzle(pools().sql, { schema });
    const v = (_db as unknown as Record<string | symbol, unknown>)[prop];
    return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(_db) : v;
  },
});
export { schema };
