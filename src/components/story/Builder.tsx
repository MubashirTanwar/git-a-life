"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const STEPS: { phase: string; text: string }[] = [
  { phase: "fetch", text: "fetch 2026 contributions" },
  { phase: "commits", text: "read commit messages (judging silently)" },
  { phase: "stars", text: "count stars earned" },
  { phase: "compute", text: "lint personality" },
  { phase: "done", text: "deploy to prod on a Friday" },
];

/** Card 0 as a real loading screen: a fake CI run whose steps tick as real phases complete. */
export default function Builder({ login }: { login: string }) {
  const router = useRouter();
  const [phase, setPhase] = useState("fetch");
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    // No "started" guard: StrictMode re-runs effects, and the server lock makes a duplicate POST harmless.
    let stop = false;
    const t0 = Date.now();
    const tick = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 1000);
    const poll = setInterval(async () => {
      try {
        const r = await fetch(`/api/wrap/${encodeURIComponent(login)}`, { cache: "no-store" });
        const j = await r.json();
        if (j.phase) setPhase(j.phase);
      } catch { /* ignore */ }
    }, 900);
    (async () => {
      // Commit search is paced to GitHub's 30/min limit, so a busy minute can take a while.
      while (!stop && Date.now() - t0 < 180_000) {
        const ref = localStorage.getItem("gw_ref");
        const r = await fetch(`/api/wrap/${encodeURIComponent(login)}${ref && ref.toLowerCase() !== login.toLowerCase() ? `?ref=${encodeURIComponent(ref)}` : ""}`, { method: "POST" });
        const j = await r.json().catch(() => ({}));
        if (stop) return;
        if (j.status === "ready") { setPhase("done"); setTimeout(() => router.refresh(), 500); return; }
        if (j.status === "running") { await new Promise((res) => setTimeout(res, 1500)); continue; }
        setError(j.message ?? "Something broke while unwrapping.");
        return;
      }
      if (!stop) setError("This is taking longer than usual. GitHub is having a moment. Refresh in a minute.");
    })().finally(() => { clearInterval(poll); clearInterval(tick); });
    return () => { stop = true; clearInterval(poll); clearInterval(tick); };
  }, [login, router]);

  const idx = Math.max(0, STEPS.findIndex((s) => s.phase === phase));
  return (
    <div className="phone">
      <div className="brand"><span>year in git-a-life</span><span>2026</span></div>
      <section className="card on term go" style={{ background: "#0B0B0D", color: "#fff" }}>
        <pre>
          <div className="line v">▶ git-a-life / build-2026 · @{login}</div>
          <div className="line v ok">  ✓ checkout @{login}</div>
          {STEPS.map((s, i) => (
            <div key={s.phase} className={`line v ${i < idx || phase === "done" ? "ok" : ""}`}>
              {i < idx || phase === "done" ? "  ✓ " : i === idx ? "  ⠋ " : "  · "}
              {s.text}
            </div>
          ))}
          {idx >= 1 && <div className="line v ai">    Claude: “You’re absolutely right!”</div>}
          <div className="line v">&nbsp;</div>
          {error ? (
            <div className="line v wa">  ✗ {error}</div>
          ) : (
            <div className="line v">  {phase === "done" ? "Build passed. Unwrapping…" : `running… ${elapsed}s${elapsed > 12 ? "  (big year, huh?)" : ""}`}</div>
          )}
        </pre>
        {error && <Link className="pill sh" href="/" style={{ alignSelf: "flex-start", display: "inline-flex", alignItems: "center", textDecoration: "none", marginTop: "4cqh" }}>Try another username</Link>}
      </section>
    </div>
  );
}
