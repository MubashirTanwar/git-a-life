/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import "../../../story.css";
import Builder from "@/components/story/Builder";
import { fmt } from "@/lib/copy/deck";
import { similarity, type TwinVec } from "@/lib/stats/twin";
import type { WrapStats } from "@/lib/stats/types";
import { getWrap, isOptedOut, validLogin } from "@/lib/wrap";

export async function generateMetadata({ params }: PageProps<"/vs/[a]/[b]">): Promise<Metadata> {
  const { a, b } = await params;
  const title = `@${a} vs @${b}: who shipped harder in 2026?`;
  return { title, openGraph: { title }, twitter: { card: "summary_large_image", title } };
}

export default function Page({ params }: PageProps<"/vs/[a]/[b]">) {
  return (
    <main className="min-h-svh bg-ink text-paper">
      <Suspense fallback={<div className="min-h-svh" />}>
        <Versus params={params} />
      </Suspense>
    </main>
  );
}

function Side({ s, align }: { s: WrapStats; align: "left" | "right" }) {
  return (
    <div className={`flex flex-col gap-3 ${align === "right" ? "items-end text-right" : ""}`}>
      <img src={`${s.user.avatarUrl}${s.user.avatarUrl.includes("?") ? "&" : "?"}s=200`} alt="" width={96} height={96} className="h-20 w-20 rounded-2xl bg-white sm:h-24 sm:w-24" />
      <div className="font-display text-sm [overflow-wrap:anywhere] sm:text-2xl">@{s.user.login}</div>
      <div className="rounded-full bg-lilac px-4 py-1.5 text-sm font-bold text-ink">{s.archetype.name}</div>
    </div>
  );
}

type Battle = { label: string; a: number; b: number; show: (n: number) => string; aWins?: boolean; quip: (w: string, l: string) => string };

async function Versus({ params }: { params: Promise<{ a: string; b: string }> }) {
  const { a, b } = await params;
  if (!validLogin(a) || !validLogin(b) || a.toLowerCase() === b.toLowerCase()) notFound();
  const [x, y] = [a.toLowerCase(), b.toLowerCase()].sort();
  if (x !== a || y !== b) redirect(`/vs/${x}/${y}`);
  for (const l of [a, b]) if (await isOptedOut(l)) return <p className="p-10 font-display text-xl">@{l} has opted out of Year in Git-a-Life.</p>;

  const [ra, rb] = await Promise.all([getWrap(a), getWrap(b)]);
  for (const [l, r] of [[a, ra], [b, rb]] as const) {
    if (!r?.stats || r.status !== "ready") {
      return (
        <div className="flex min-h-svh flex-col items-center justify-center">
          <p className="mb-4 text-center text-muted">Unwrapping @{l} first…</p>
          <Builder login={l} />
        </div>
      );
    }
  }
  const A = ra!.stats as WrapStats, B = rb!.stats as WrapStats;
  const va = ra!.twinVec as TwinVec | null, vb = rb!.twinVec as TwinVec | null;
  const compat = va && vb ? Math.round(similarity(va, vb) * 100) : null;

  const battles: Battle[] = [
    { label: "Contributions", a: A.total, b: B.total, show: fmt, quip: (w, l) => `@${w} ships. @${l} thinks first. Probably.` },
    { label: "Longest streak", a: A.longestStreak.len, b: B.longestStreak.len, show: (n) => `${n} days`, quip: (w, l) => `@${w} never stops. @${l} has hobbies.` },
    { label: "Night commits", a: A.hours.nightPct, b: B.hours.nightPct, show: (n) => `${Math.round(n)}%`, quip: (w, l) => `@${w} owns the night. @${l} owns a sleep schedule.` },
    { label: "Co-written by AI", a: A.ai.pct, b: B.ai.pct, show: (n) => `${Math.round(n)}%`, quip: (w, l) => `@${w} manages agents. @${l} types like it’s 2019.` },
    { label: "PRs merged", a: A.prs.merged, b: B.prs.merged, show: fmt, quip: (w, l) => `@${w}’s merge train left the station. @${l} is still on the platform.` },
    { label: "Reviews given", a: A.prs.reviews, b: B.prs.reviews, show: fmt, quip: (w, l) => `@${w} says LGTM for a living. @${l} says it to themselves.` },
    { label: "Code age", a: A.codeAge.age, b: B.codeAge.age, show: (n) => `${n} yrs`, quip: (w, l) => `@${w} is the unc of this duo. @${l} is the intern.` },
  ];
  // skip battles where either side has no data (e.g. code age for a ghost)
  const scored = battles.filter((t) => t.label !== "Code age" || (t.a > 0 && t.b > 0)).map((t) => ({ ...t, aWins: t.a >= t.b }));
  const winsA = scored.filter((t) => t.aWins && t.a !== t.b).length, winsB = scored.filter((t) => !t.aWins).length;
  const verdict = compat === null ? null : compat >= 80 ? "Pair-programming soulmates." : compat >= 50 ? "Could share a monorepo. Separate branches." : "Opposites. One writes the bugs, the other finds them.";
  const duo = `The ${A.archetype.name.replace(/^The /, "").split(" ")[0]} ${B.archetype.name.replace(/^The /, "").split(" ").slice(-1)[0]}s`;


  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-5 py-10">
      <Link href="/" className="font-display text-sm">year in git-a-life · 2026</Link>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
        <Side s={A} align="left" />
        <div className="font-display text-3xl text-volt sm:text-6xl">VS</div>
        <Side s={B} align="right" />
      </div>
      <p className="text-center font-display text-lg text-paper/80">{winsA === winsB ? "Dead even." : `@${winsA > winsB ? A.user.login : B.user.login} wins ${Math.max(winsA, winsB)}–${Math.min(winsA, winsB)}.`}</p>
      <ol className="flex flex-col gap-3">
        {scored.map((t) => {
          const w = t.aWins ? A.user.login : B.user.login, l = t.aWins ? B.user.login : A.user.login;
          const max = Math.max(1, t.a, t.b);
          return (
            <li key={t.label} className="rounded-2xl bg-white/5 p-4">
              <div className="mb-2 flex justify-between text-sm text-muted"><span>{t.label}</span><span>{t.a === t.b ? "tie" : `@${w}`}</span></div>
              <div className="grid grid-cols-[1fr_1fr] gap-2">
                <div className="flex items-center justify-end gap-2"><span className="font-display tabular-nums whitespace-nowrap">{t.show(t.a)}</span><i className="block h-3 rounded-full" style={{ width: `${(t.a / max) * 70}%`, background: t.aWins ? "#2BD96B" : "rgba(255,255,255,.25)" }} /></div>
                <div className="flex items-center gap-2"><i className="block h-3 rounded-full" style={{ width: `${(t.b / max) * 70}%`, background: !t.aWins ? "#2BD96B" : "rgba(255,255,255,.25)" }} /><span className="font-display tabular-nums whitespace-nowrap">{t.show(t.b)}</span></div>
              </div>
              {t.a !== t.b && <p className="mt-2 text-sm text-paper/80">{t.quip(w, l)}</p>}
            </li>
          );
        })}
      </ol>
      {compat !== null && (
        <div className="rounded-3xl bg-commit p-6 text-ink">
          <div className="text-sm font-bold">Compatibility</div>
          <div className="font-display text-6xl">{compat}%</div>
          <p className="mt-1 font-bold">{verdict}</p>
          <p className="mt-2 text-sm">Duo name: <b>{duo}</b></p>
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <a className="rounded-full bg-white px-5 py-3 font-bold text-ink" href={`https://x.com/intent/post?text=${encodeURIComponent(`@${A.user.login} vs @${B.user.login} on Year in Git-a-Life 2026. ${compat !== null ? `${compat}% compatible. ` : ""}Who shipped harder?`)}&url=${encodeURIComponent(`${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/vs/${a}/${b}`)}`} target="_blank" rel="noopener">Post the result on X</a>
        <a className="rounded-full border border-white/20 px-5 py-3" href={`/u/${A.user.login}`}>@{A.user.login}’s wrap</a>
        <a className="rounded-full border border-white/20 px-5 py-3" href={`/u/${B.user.login}`}>@{B.user.login}’s wrap</a>
      </div>
    </div>
  );
}
