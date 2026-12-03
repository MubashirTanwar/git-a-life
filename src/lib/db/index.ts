import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
// Neon/Vercel also provide a direct (non-PgBouncer) URL. Session-level advisory locks need it.
const directUrl = process.env.DATABASE_URL_UNPOOLED || url;
// PgBouncer in transaction mode can't keep server-side prepared statements across transactions.
const pooled = /-pooler\.|pgbouncer=true/.test(url);

// Reuse pools across hot reloads in dev.
const g = globalThis as unknown as { __pg?: ReturnType<typeof postgres>; __pgLock?: ReturnType<typeof postgres> };
export const sql = g.__pg ?? postgres(url, { max: 10, idle_timeout: 20, prepare: !pooled });
/** Direct connection for pg_advisory_lock, which is session-scoped and breaks behind PgBouncer. */
export const lockSql = directUrl === url ? sql : (g.__pgLock ?? postgres(directUrl, { max: 3, idle_timeout: 20 }));
if (process.env.NODE_ENV !== "production") { g.__pg = sql; g.__pgLock = lockSql; }

export const db = drizzle(sql, { schema });
export { schema };
