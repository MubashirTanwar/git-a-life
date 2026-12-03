import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { Suspense } from "react";
import "../../story.css";
import Builder from "@/components/story/Builder";
import Story from "@/components/story/Story";
import { bestPercentile, ensureWrap, findTwin, getWrap, isFresh, isOptedOut, localRank, validLogin } from "@/lib/wrap";

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export async function generateMetadata({ params }: PageProps<"/u/[login]">): Promise<Metadata> {
  const { login } = await params;
  const row = validLogin(login) ? await getWrap(login) : null;
  const ready = row?.status === "ready" && row.stats;
  const title = ready ? `@${row.login} is ${row.stats!.archetype.name}` : `@${login}’s 2026 on GitHub`;
  const description = ready
    ? `${row.stats!.total.toLocaleString("en-US")} contributions, ${row.stats!.longestStreak.len}-day streak, ${Math.round(row.stats!.ai.pct)}% co-written by AI. What kind of dev are you?`
    : "Your 2026 as a developer, roasted with love. No login.";
  const images = ready ? [{ url: `/api/card/${row.login}/poster?f=x`, width: 1200, height: 675 }] : [];
  return { title, description, openGraph: { title, description, images }, twitter: { card: "summary_large_image", title, description, images } };
}

export default function Page({ params }: PageProps<"/u/[login]">) {
  return (
    <main className="min-h-svh flex items-center justify-center">
      <Suspense fallback={<div className="phone" style={{ background: "#0B0B0D" }} />}>
        <Wrap params={params} />
      </Suspense>
    </main>
  );
}

async function Wrap({ params }: { params: Promise<{ login: string }> }) {
  const { login } = await params;
  if (!validLogin(login)) notFound();
  if (await isOptedOut(login)) {
    return <p className="font-display text-2xl p-8 text-center">@{login} has opted out of Year in Git-a-Life.</p>;
  }
  const row = await getWrap(login);
  if (!row || !row.stats || (!isFresh(row) && row.status !== "ready")) return <Builder login={login} />;
  // Stale (older than 12 h, cut short by rate limits, or from an older stats version): show it now, refresh behind the scenes.
  if (!isFresh(row)) after(() => ensureWrap(login, "refresh:" + login).catch(() => {}));
  const [twin, percentile, local] = await Promise.all([findTwin(row), bestPercentile(row), localRank(row)]);
  return <Story stats={row.stats} extras={{ twin, percentile, local, referrals: row.referrals }} site={site} />;
}
