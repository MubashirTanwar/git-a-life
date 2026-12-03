import { connection } from "next/server";
import { Suspense } from "react";
import { sql as dsql } from "drizzle-orm";
import UnwrapForm from "@/components/landing/UnwrapForm";
import { db, schema } from "@/lib/db";
import { YEAR } from "@/lib/wrap";

const TITLES = ["The 3AM Founder", "The Chaos Engineer", "The Senior Engineer™", "The Side-Project Collector", "The On-Call Legend", "The Vampire Refactorer", "The Indie Hacker", "The Mad Scientist", "The Platform Team", "The Night Watch"];

export default function Home() {
  return (
    <main className="relative min-h-svh overflow-hidden bg-ink text-paper">
      <BackdropGrid />
      <div className="relative mx-auto flex min-h-svh max-w-6xl flex-col px-5 py-8 sm:px-8">
        <header className="flex items-center justify-between font-display text-sm">
          <span>git a life</span>
          <span className="text-muted">2026 edition</span>
        </header>
        <section className="flex flex-1 flex-col justify-center gap-8 py-16">
          <h1 className="font-display text-[clamp(40px,7.5vw,96px)] font-extrabold leading-[1.02] tracking-[-0.03em] text-balance">
            Your 2026 on GitHub,<br /><span className="text-commit">roasted with love.</span>
          </h1>
          <p className="max-w-xl text-lg text-paper/80">
            Type any GitHub username. Get your dev archetype, your 3 AM commits, how much of your code Claude co-wrote, your code twin, and Instagram-ready cards. No login. No signup.
          </p>
          <UnwrapForm />
          <Suspense fallback={<p className="text-muted text-sm h-5" />}>
            <Counter />
          </Suspense>
        </section>
        <div className="-mx-5 sm:-mx-8 overflow-hidden border-y border-white/10 py-4" aria-hidden>
          <div className="flex w-max gap-8 font-display text-xl whitespace-nowrap animate-[tick_40s_linear_infinite]">
            {[...TITLES, ...TITLES].map((t, i) => <span key={i} className={i % 3 === 0 ? "text-volt" : i % 3 === 1 ? "text-blush" : "text-lilac"}>{t} ·</span>)}
          </div>
        </div>
        <footer className="flex flex-wrap justify-between gap-4 pt-6 text-sm text-muted">
          <span>Public GitHub data only. Nothing private, no write access.</span>
          <a className="underline underline-offset-4 hover:text-paper" href="/optout">Opt out</a>
        </footer>
      </div>
      <style>{`@keyframes tick{to{transform:translateX(-50%)}}`}</style>
    </main>
  );
}

async function Counter() {
  await connection(); // live count per request, not frozen at build time
  const [{ n }] = await db.select({ n: dsql<number>`count(*)::int` }).from(schema.wraps).where(dsql`${schema.wraps.year} = ${YEAR} and ${schema.wraps.status} = 'ready'`);
  if (n < 10) return <p className="text-muted text-sm h-5">Be one of the first devs wrapped.</p>;
  return <p className="text-muted text-sm h-5"><b className="text-paper">{n.toLocaleString("en-US")}</b> devs wrapped so far.</p>;
}

const CELL_COLS = ["transparent", "#0E4429", "#006D32", "#26A641", "#39D353"];
// a static contribution graph as texture (seeded, so it never changes between renders)
const CELLS = (() => {
  let seed = 7;
  return Array.from({ length: 7 * 40 }, () => {
    seed = (seed * 16807) % 2147483647;
    const r = seed / 2147483647;
    return CELL_COLS[r < 0.35 ? 0 : Math.min(4, Math.floor(r * 5))];
  });
})();

function BackdropGrid() {
  return (
    <div aria-hidden className="pointer-events-none absolute -right-24 top-1/2 hidden -translate-y-1/2 rotate-[-8deg] opacity-60 md:block [mask-image:linear-gradient(to_left,black_30%,transparent)]">
      <div className="grid grid-flow-col grid-rows-7 gap-[6px]">
        {CELLS.map((c, i) => <i key={i} className="block h-5 w-5 rounded-[4px]" style={{ background: c, outline: "1px solid rgba(255,255,255,.04)" }} />)}
      </div>
    </div>
  );
}
