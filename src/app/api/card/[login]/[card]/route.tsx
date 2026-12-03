import { renderCard } from "@/lib/og/render";
import { bestPercentile, findTwin, getWrap, isOptedOut, localRank, validLogin } from "@/lib/wrap";

/** Share images. ?f=story (1080×1920, Instagram) | x (1200×675, X/OG). ?spicy=1 for roast mode. */
export async function GET(req: Request, ctx: { params: Promise<{ login: string; card: string }> }) {
  const { login, card } = await ctx.params;
  if (!validLogin(login) || (await isOptedOut(login))) return new Response("Not found", { status: 404 });
  const row = await getWrap(login);
  if (!row?.stats || row.status !== "ready") return new Response("Not ready", { status: 404 });
  const q = new URL(req.url).searchParams;
  const [twin, percentile, local] = await Promise.all([findTwin(row), bestPercentile(row), localRank(row)]);
  return renderCard({
    s: row.stats,
    x: { twin, percentile, local },
    cardId: card.replace(/\.png$/, ""),
    format: q.get("f") === "x" ? "x" : "story",
    spicy: q.get("spicy") === "1",
    site: process.env.NEXT_PUBLIC_SITE_URL ?? new URL(req.url).origin,
  });
}
