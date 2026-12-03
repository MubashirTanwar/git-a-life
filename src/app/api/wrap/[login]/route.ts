import { headers } from "next/headers";
import { ensureWrap, getWrap, isOptedOut, validLogin } from "@/lib/wrap";

export const maxDuration = 60;

/** Start (or join) a computation. Resolves when the wrap is ready, failed, or already running elsewhere. */
export async function POST(req: Request, ctx: { params: Promise<{ login: string }> }) {
  const { login } = await ctx.params;
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  const q = new URL(req.url).searchParams;
  const r = await ensureWrap(login, ip, { force: q.get("refresh") === "1", ref: q.get("ref") });
  const code = r.status === "notfound" ? 404 : r.status === "ratelimited" ? 429 : r.status === "failed" ? 502 : r.status === "optout" ? 410 : 200;
  return Response.json(r, { status: code });
}

/** Progress for the build screen. */
export async function GET(_req: Request, ctx: { params: Promise<{ login: string }> }) {
  const { login } = await ctx.params;
  if (!validLogin(login)) return Response.json({ status: "notfound" }, { status: 404 });
  if (await isOptedOut(login)) return Response.json({ status: "optout" }, { status: 410 });
  const row = await getWrap(login);
  return Response.json(
    { status: row?.status ?? "none", phase: row?.phase ?? null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
