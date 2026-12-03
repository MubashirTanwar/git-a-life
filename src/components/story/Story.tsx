"use client";
/* eslint-disable @next/next/no-img-element */
import { useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { buildDeck, CHRONO_LABEL, fmt, influencerTier, shareLine, MONTHS, posterTagline, prophecies, type Card, type DeckExtras } from "@/lib/copy/deck";
import { TICKER } from "@/lib/copy/headlines";
import { TITLE_BY_ID } from "@/lib/stats/titles";
import type { WrapStats } from "@/lib/stats/types";
import { useShare } from "./share";

type Props = { stats: WrapStats; extras: DeckExtras; site: string };

const RM = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Story({ stats: s, extras, site }: Props) {
  const deck = useMemo(() => buildDeck(s, extras), [s, extras]);
  const [cur, setCur] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [origin, setOrigin] = useState({ x: 70, y: 50 });
  const [paused, setPaused] = useState(false);
  const [spicy, setSpicy] = useState(false);
  const [sheet, setSheet] = useState<null | "receipt" | "share">(null);
  const [toast, setToast] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const phone = useRef<HTMLDivElement>(null);
  const left = useRef(0);
  const t0 = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const card = deck[cur];
  const share = useShare({ login: s.user.login, site, card, text: shareLine(card, s), spicy, notify: setToast });

  const go = useCallback(
    (i: number, x = 70, y = 50) => {
      if (i < 0 || i >= deck.length) return;
      setPrev(cur);
      setOrigin({ x, y });
      setCur(i);
      setSheet(null);
      setNonce((n) => n + 1);
    },
    [cur, deck.length],
  );

  // remember who sent this visitor, so their own wrap credits the referrer
  useEffect(() => {
    const r = new URLSearchParams(window.location.search).get("r");
    if (r && !localStorage.getItem("gw_ref")) localStorage.setItem("gw_ref", r);
  }, []);

  // auto-advance
  useEffect(() => {
    left.current = deck[cur].dur;
  }, [cur, deck, nonce]);
  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (paused || sheet || !left.current) return;
    t0.current = performance.now();
    timer.current = setTimeout(() => go(cur + 1), left.current);
    return () => {
      if (timer.current) clearTimeout(timer.current);
      left.current = Math.max(0, left.current - (performance.now() - t0.current));
    };
  }, [cur, paused, sheet, go, nonce]);
  useEffect(() => {
    if (prev === null) return;
    const t = setTimeout(() => setPrev(null), 560);
    return () => clearTimeout(t);
  }, [prev, nonce]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input")) return;
      if (e.key === "ArrowRight") go(cur + 1);
      else if (e.key === "ArrowLeft") go(cur - 1, 30);
      else if (e.key === " ") { e.preventDefault(); setPaused((p) => !p); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [cur, go]);

  // tap = navigate, hold = pause
  const hold = useRef<{ t: ReturnType<typeof setTimeout> | null; held: boolean }>({ t: null, held: false });
  const interactive = (el: EventTarget | null) => !!(el as HTMLElement)?.closest?.("button,input,a,form,.sheet,.seg");
  const onDown = (e: React.PointerEvent) => {
    if (interactive(e.target)) return;
    hold.current.held = false;
    hold.current.t = setTimeout(() => { hold.current.held = true; setPaused(true); }, 220);
  };
  const onUp = (e: React.PointerEvent) => {
    if (interactive(e.target)) return;
    if (hold.current.t) clearTimeout(hold.current.t);
    if (hold.current.held) { hold.current.held = false; setPaused(false); return; }
    const r = phone.current!.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    if (x < 0.3) go(cur - 1, x * 100, y * 100);
    else go(cur + 1, x * 100, y * 100);
  };
  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType === "touch" || RM()) return;
    const r = phone.current!.getBoundingClientRect();
    phone.current!.style.setProperty("--ry", ((e.clientX - r.left) / r.width - 0.5) * 16 + "deg");
    phone.current!.style.setProperty("--rx", (0.5 - (e.clientY - r.top) / r.height) * 12 + "deg");
  };

  return (
    <div
      ref={phone}
      className={`phone${paused ? " paused" : ""}${spicy ? " spicy" : ""}`}
      onPointerDown={onDown}
      onPointerUp={onUp}
      onPointerLeave={() => { if (hold.current.t) clearTimeout(hold.current.t); if (hold.current.held) { hold.current.held = false; setPaused(false); } }}
      onPointerMove={onMove}
      aria-label={`Year in Git-a-Life story for ${s.user.login}`}
    >
      <div className="bars">
        {deck.map((c, i) => (
          <div key={i} className={`bar${i < cur ? " done" : ""}${i === cur && c.dur ? " run" : ""}${i === cur && !c.dur ? " done" : ""}`} style={{ "--d": `${c.dur}ms` } as CSSProperties}>
            <i key={i === cur ? nonce : undefined} />
          </div>
        ))}
      </div>
      <div className="brand" style={{ color: card.fg }}><span>year in git-a-life</span><span>@{s.user.login}</span></div>
      <div>
        {prev !== null && prev !== cur && <CardView key={`p${prev}`} card={deck[prev]} s={s} x={extras} spicy={spicy} on login={s.user.login} />}
        <CardView key={`c${cur}-${nonce}-${spicy}`} card={card} s={s} x={extras} spicy={spicy} on enter={prev !== null && !RM()} origin={origin} login={s.user.login} site={site} />
      </div>
      <div className="foot">
        <button className="pill" type="button" onClick={() => { setPaused(true); setSheet("receipt"); }}>Receipts</button>
        <button className="pill hot" type="button" aria-pressed={spicy} onClick={() => { setSpicy((v) => !v); setToast(!spicy ? "Roast mode on. Every card gets a spicier line, and share images get a “roast mode” tag." : "Roast mode off. Back to affectionate."); }}>Roast harder</button>
        <button className="pill sh" type="button" onClick={() => { setPaused(true); setSheet("share"); share.prepare(); }}>Share</button>
      </div>
      <div className={`sheet${sheet === "receipt" ? " open" : ""}`} role="dialog" aria-label="How we counted">
        <b>How we counted</b>
        <div>{card.receipt}</div>
        <button type="button" onClick={() => { setSheet(null); setPaused(false); }}>Got it</button>
      </div>
      <div className={`sheet${sheet === "share" ? " open" : ""}`} role="dialog" aria-label="Share this card">
        <b>Share “{card.name}”</b>
        <div className="opts">
          <button type="button" className="main" onClick={share.instagram}>Instagram Story<small>1080×1920 PNG · link copied for a Link sticker</small></button>
          <button type="button" onClick={share.x}>X / Twitter<small>Post with image + link</small></button>
          <button type="button" onClick={share.linkedin}>LinkedIn<small>Your link with preview card</small></button>
          <button type="button" onClick={share.downloadStory}>Download story PNG<small>1080×1920</small></button>
          <button type="button" onClick={share.downloadX}>Download X image<small>1200×675</small></button>
          <button type="button" onClick={share.copyLink}>Copy link<small>{site.replace(/^https?:\/\//, "")}/u/{s.user.login}</small></button>
        </div>
        <button type="button" onClick={() => { setSheet(null); setPaused(false); }}>Close</button>
      </div>
      <div className={`toast${toast ? " v" : ""}`} role="status">{toast}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ cards */

type CV = { card: Card; s: WrapStats; x: DeckExtras; spicy: boolean; on?: boolean; enter?: boolean; origin?: { x: number; y: number }; login: string; site?: string };

function CardView({ card, s, x, spicy, enter, origin, login, site }: CV) {
  // `go` must live in React state: a classList.add would be wiped by the next re-render.
  const [go, setGo] = useState(false);
  useEffect(() => {
    let b = 0;
    const a = requestAnimationFrame(() => { b = requestAnimationFrame(() => setGo(true)); });
    return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); };
  }, []);
  const tp = card.tape ? " tp" : "";
  const cls = card.kind === "build" ? " term" : card.kind === "poster" ? " poster" : "";
  return (
    <section
      className={`card on${cls}${tp}${enter ? " enter" : ""}${go ? " go" : ""}`}
      style={{ background: card.bg, color: card.fg, "--x": `${origin?.x ?? 70}%`, "--y": `${origin?.y ?? 50}%` } as CSSProperties}
    >
      {card.ghost && <div className="ghost" aria-hidden>{card.ghost}</div>}
      {card.tape && (
        <div className={`tape${card.tapeStyle ? " " + card.tapeStyle : ""}`} aria-hidden>
          <span>{card.tape.repeat(16)}</span>
        </div>
      )}
      {card.stamp && <Stamp text={card.stamp} />}
      <Body card={card} s={s} x={x} spicy={spicy} login={login} site={site} />
    </section>
  );
}

function Stamp({ text }: { text: string }) {
  const id = "sp" + useId().replace(/:/g, "");
  return (
    <svg className="stamp" viewBox="0 0 100 100" aria-hidden>
      <defs><path id={id} d="M50 50m-38 0a38 38 0 1 1 76 0a38 38 0 1 1-76 0" /></defs>
      <circle cx="50" cy="50" r="47" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="50" cy="50" r="27" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <text><textPath href={`#${id}`}>{text.toUpperCase()}</textPath></text>
      <text x="50" y="55" textAnchor="middle" style={{ fontSize: 14 }}>26</text>
    </svg>
  );
}

const W = ({ text, delay = 0 }: { text: string; delay?: number }) => (
  <>
    {text.split(" ").map((w, i) => (
      <Fragment key={i}>
        <span className="w"><span style={{ transitionDelay: `${delay + i * 60}ms` }}>{w}</span></span>{" "}
      </Fragment>
    ))}
  </>
);
const Line = ({ card, spicy, d = 3 }: { card: Card; spicy: boolean; d?: number }) =>
  card.line || card.spicy ? <p className={`s fade d${d}`}>{spicy && card.spicy ? card.spicy : card.line}</p> : null;

function Count({ to, suffix = "", ms = 1800, delay = 0, className, style }: { to: number; suffix?: string; ms?: number; delay?: number; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (RM()) { el.textContent = fmt(to) + suffix; return; }
    let raf = 0;
    const start = setTimeout(() => {
      const t0 = performance.now();
      const f = (n: number) => {
        const p = Math.min(1, (n - t0) / ms), e = p === 1 ? 1 : 1 - 2 ** (-10 * p);
        el.textContent = fmt(Math.round(to * e)) + suffix;
        if (p < 1) raf = requestAnimationFrame(f);
        else { el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }
      };
      raf = requestAnimationFrame(f);
    }, delay);
    return () => { clearTimeout(start); cancelAnimationFrame(raf); };
  }, [to, suffix, ms, delay]);
  return <p ref={ref} className={className ?? "big"} style={style}>0{suffix}</p>;
}

const GC = ["rgba(255,255,255,.07)", "#0E4429", "#006D32", "#26A641", "#39D353"];
function Grid({ days }: { days: number[] }) {
  const max = Math.max(1, ...days);
  const lvl = (c: number) => (c <= 0 ? 0 : c < max * 0.15 ? 1 : c < max * 0.35 ? 2 : c < max * 0.6 ? 3 : 4);
  const jan1 = new Date(Date.UTC(2026, 0, 1)).getUTCDay();
  return (
    <div className="cgrid" aria-hidden>
      {Array.from({ length: jan1 }, (_, i) => <i key={"p" + i} style={{ visibility: "hidden" }} />)}
      {days.map((c, i) => {
        const col = Math.floor((i + jan1) / 7), row = (i + jan1) % 7;
        return <i key={i} className={c < 0 ? "f" : ""} style={{ background: c < 0 ? undefined : GC[lvl(c)], transitionDelay: `${(col + row) * 14}ms` }} />;
      })}
    </div>
  );
}

function Avatar({ src, size = "14cqw" }: { src: string | null; size?: string }) {
  return src ? <img src={src + (src.includes("?") ? "&" : "?") + "s=160"} alt="" width={160} height={160} style={{ width: size, height: size, borderRadius: "3cqw", objectFit: "cover", background: "#fff" }} /> : null;
}

function Body({ card, s, x, spicy, login, site }: { card: Card; s: WrapStats; x: DeckExtras; spicy: boolean; login: string; site?: string }): ReactNode {
  switch (card.kind) {
    case "build": return <Build s={s} />;
    case "ticker": return <Ticker card={card} />;
    case "ghost":
    case "total":
      return (
        <>
          {card.kind === "total" && <Grid days={s.days} />}
          <p className="k fade d2">{card.kicker}</p>
          <Count to={s.total} delay={card.kind === "total" ? 1100 : 300} style={{ color: card.kind === "total" ? "var(--commit)" : undefined }} />
          <p className="h" style={{ fontSize: "6cqw" }}><W text={card.title!} /></p>
          <Line card={card} spicy={spicy} />
        </>
      );
    case "quiz": return <Quiz card={card} s={s} />;
    case "day":
      return (
        <>
          <div className="cell">{card.big}</div>
          <p className="h"><W text={card.title!} /></p>
          <p className="s fade d1">{card.kicker}</p>
          <p className="s meanwhile fade d3">{spicy ? card.spicy : s.meanwhile ? <><b>Meanwhile in 2026:</b> {s.meanwhile.headline} {s.meanwhile.quip}</> : card.line}</p>
        </>
      );
    case "streak": {
      const a = s.longestStreak.start ? (Date.parse(s.longestStreak.start) - Date.UTC(2026, 0, 1)) / 864e5 : 0;
      return (
        <>
          <p className="k">{card.kicker}</p>
          <Count to={s.longestStreak.len} ms={1400} delay={300} />
          <p className="h" style={{ fontSize: "6.5cqw" }}><W text={card.title!} /></p>
          <div className="rib">
            <i style={{ left: `${(a / 365) * 100}%`, width: `${Math.max(1, (s.longestStreak.len / 365) * 100)}%` }} />
            <b><span>Jan</span><span>{s.longestStreak.start?.slice(5)} → {s.longestStreak.end?.slice(5)}</span><span>Dec</span></b>
          </div>
          <Line card={card} spicy={spicy} />
        </>
      );
    }
    case "clock": {
      const hist = s.hours.hist, max = Math.max(1, ...hist);
      return (
        <>
          <p className="k">{card.kicker}</p>
          <p className="big">{card.big}</p>
          <svg className="clock" viewBox="0 0 200 200" aria-hidden>
            {hist.map((v, h) => {
              const L = 8 + (56 * v) / max;
              return (
                <g key={h} transform={`rotate(${h * 15} 100 100)`}>
                  <rect x="96.5" y={100 - 34 - L} width="7" height={L} rx="3.5" fill={h === s.hours.peak ? "#D7FF3A" : h >= 20 || h <= 4 ? "#fff" : "rgba(255,255,255,.45)"} style={{ transitionDelay: `${h * 35}ms` }} />
                </g>
              );
            })}
            {[0, 6, 12, 18].map((h) => {
              const a = ((h * 15 - 90) * Math.PI) / 180;
              return <text key={h} x={100 + 28 * Math.cos(a)} y={102 + 28 * Math.sin(a)} textAnchor="middle">{h}</text>;
            })}
          </svg>
          <p className="s fade d2">{spicy ? card.spicy : <><b>{card.title}</b> {card.line}</>}</p>
        </>
      );
    }
    case "weekend": {
      const order = [1, 2, 3, 4, 5, 6, 0], max = Math.max(1, ...s.weekdays);
      return (
        <>
          <p className="k">{card.kicker}</p>
          <p className="big">{card.big}</p>
          <Bars cls="wk">{order.map((w) => ({ h: (s.weekdays[w] / max) * 100, cls: w === 0 || w === 6 ? "we" : "", label: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][w] }))}</Bars>
          <Line card={card} spicy={spicy} d={2} />
        </>
      );
    }
    case "langs": {
      const top = s.languages[0]?.pct || 1;
      return (
        <>
          <p className="k">{card.kicker}</p>
          <p className="h" style={{ fontSize: card.title!.length > 9 ? "8.5cqw" : "11cqw" }}><W text={card.title!} /></p>
          <Widths cls="lb" rows={s.languages.map((l) => ({ label: l.name, w: (l.pct / top) * 100, value: `${l.pct}%` }))} />
          <Line card={card} spicy={spicy} />
        </>
      );
    }
    case "codeage": {
      const eras = [...s.codeAge.eras, { label: "you", year: 2026 - s.codeAge.age }].sort((a, b) => a.year - b.year);
      const lo = Math.min(1970, ...eras.map((e) => e.year)), span = 2026 - lo;
      const placed = eras.map((e, i) => ({ ...e, up: e.label === "you" || i % 2 === 1 }));
      return (
        <>
          <p className="k">{card.kicker}</p>
          <Count to={s.codeAge.age} ms={1500} delay={300} />
          <p className="h" style={{ fontSize: "6cqw" }}><W text={card.title!} /></p>
          <div className="era fade d1">
            {placed.map((e) => (
              <span key={e.label} className={`${e.up ? "dn" : ""}${e.label === "you" ? " me" : ""}`} style={{ left: `${((e.year - lo) / span) * 92 + 4}%` }}>{e.label}<br />{e.year}</span>
            ))}
          </div>
          <Line card={card} spicy={spicy} />
        </>
      );
    }
    case "repo": {
      const r = s.topRepo!;
      return (
        <>
          <p className="k" style={{ textAlign: "center" }}>{card.kicker}</p>
          <div className="tc" style={{ background: `linear-gradient(145deg,#1d2b4f,${r.color ?? "#3178C6"} 55%,#9fd0ff)` }}>
            <span className="mono" style={{ fontSize: "3cqw", opacity: 0.85 }}>{r.lang ?? "Code"}{r.createdAt ? ` · created ${r.createdAt.slice(0, 4)}` : ""}</span>
            <span className="n">{r.name.includes("/") ? <><small style={{ display: "block", font: "500 3cqw/1.3 var(--f-mono)", opacity: 0.8 }}>{r.name.split("/")[0]}/</small>{r.name.split("/")[1]}</> : r.name}</span>
            <span className="pw">{r.shipPower}</span>
            <span style={{ font: "500 3cqw/1 var(--f-text)" }}>Ship Power</span>
            <dl>
              <dt>Your 2026 commits</dt><dd>{fmt(r.commits)}</dd>
              <dt>Stars</dt><dd>{fmt(r.stars)}</dd>
              {r.starsEarned !== null && <><dt>Stars earned in 2026</dt><dd>{fmt(r.starsEarned)}</dd></>}
            </dl>
          </div>
          <p className="s fade d3" style={{ textAlign: "center" }}>{spicy ? card.spicy : card.line}</p>
        </>
      );
    }
    case "messages":
      return (
        <>
          <p className="k">{card.kicker}</p>
          <p className="big" style={{ fontSize: card.big!.length > 7 ? "13cqw" : undefined, overflowWrap: "anywhere" }}>{card.big}</p>
          <p className="h" style={{ fontSize: "6cqw" }}><W text={card.title!} /></p>
          <div className="log fade d1">{s.messages.top.slice(0, 5).map((m) => <div key={m.word}><s>{m.count}×</s><span>{m.word}</span></div>)}</div>
          <Line card={card} spicy={spicy} />
        </>
      );
    case "ai": {
      const cols = ["#0E0E10", "#3D3BFF", "#FF5FA2", "#FF6A1F", "#2BD96B"];
      const agents = s.ai.agents.slice(0, 4);
      return (
        <>
          <p className="k">{card.kicker}</p>
          <Count to={Math.round(s.ai.pct)} suffix="%" ms={1500} delay={300} />
          <Widths cls="ai2" inline rows={agents.map((a, i) => ({ w: a.pct, color: cols[i] }))} />
          <div className="leg">
            {agents.map((a, i) => <span key={a.name} style={{ "--c": cols[i] } as CSSProperties}>{a.name} {Math.round(a.pct)}%</span>)}
            <span style={{ "--c": "rgba(14,14,16,.15)" } as CSSProperties}>Just you {Math.round(100 - s.ai.pct)}%</span>
          </div>
          {agents[0] && <div className="typing fade d1">Co-authored-by: {agents[0].name}<span className="cu">▍</span></div>}
          <p className="s fade d3">{spicy ? card.spicy : <><b>{card.title}</b> {card.line}</>}</p>
        </>
      );
    }
    case "prs":
      return (
        <>
          <p className="h"><W text={card.title!} /></p>
          <div className="nums">
            <div><Count className="" to={s.prs.merged} delay={300} /><span>PRs merged</span></div>
            <div><Count className="" to={s.prs.mergeRate} suffix="%" ms={1500} delay={300} /><span>merge rate</span></div>
            <div><Count className="" to={s.prs.reviews} delay={300} /><span>reviews given</span></div>
          </div>
          <div className="lane">{Array.from({ length: Math.min(33, Math.max(3, Math.round(Math.log2(1 + s.prs.merged) * 4))) }, (_, i) => <i key={i} style={{ transitionDelay: `${i * 45}ms` }} />)}</div>
          <Line card={card} spicy={spicy} />
        </>
      );
    case "danger": return <Danger card={card} spicy={spicy} />;
    case "archetype": return <Archetype card={card} s={s} spicy={spicy} />;
    case "titles": return <Titles card={card} s={s} />;
    case "percentile":
      return (
        <>
          <p className="k">{card.kicker}</p>
          <p className="big" style={{ fontSize: "22cqw" }}>{card.big}</p>
          <p className="h" style={{ fontSize: "7cqw" }}><W text={card.title!} /></p>
          <Line card={card} spicy={spicy} />
        </>
      );
    case "twin": {
      const t = x.twin!;
      return (
        <>
          <p className="h"><W text={card.title!} /></p>
          <div className="twin fade d1"><Avatar src={s.user.avatarUrl} size="24cqw" /><b>=</b><Avatar src={t.avatarUrl} size="24cqw" /></div>
          <p className="s fade d1" style={{ textAlign: "center" }}><b>@{t.login}</b>{t.city || t.country ? ` in ${t.city ?? t.country}` : ""} · {t.match}% match</p>
          <ul className="tl fade d2">{t.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
          {spicy && <p className="s fade d3">{card.spicy}</p>}
          <a className="pill sh" style={{ alignSelf: "center", display: "inline-flex", alignItems: "center", textDecoration: "none" }} href={`/vs/${[s.user.login, t.login].map((v) => v.toLowerCase()).sort().join("/")}`}>Compare with @{t.login}</a>
        </>
      );
    }
    case "local":
      return (
        <>
          <p className="k">{card.kicker}</p>
          <p className="big">{card.big}</p>
          <p className="h" style={{ fontSize: "6.4cqw" }}><W text={card.title!} /></p>
          <div className="rank fade d1">
            {x.local!.rank > 1 && <div><span>#{x.local!.rank - 1}</span><s>██████████</s><span>someone</span></div>}
            <div className="me"><span>#{x.local!.rank}</span><span>You</span><span>@{login}</span></div>
            <div><span>#{x.local!.rank + 1}</span><s>████████</s><span>someone</span></div>
          </div>
          <Line card={card} spicy={spicy} />
        </>
      );
    case "prophecy":
      return (
        <>
          <p className="h"><W text={card.title!} /></p>
          <ul className="proph">{prophecies(s).map((p, i) => <li key={i} className={`fade d${i + 1}`}>{p}</li>)}</ul>
          {spicy && <p className="s fade d4">{card.spicy}</p>}
        </>
      );
    case "poster": return <Poster s={s} x={x} site={site ?? ""} />;
  }
}

function Bars({ cls, children }: { cls: string; children: { h: number; cls: string; label: string }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const t = setTimeout(() => ref.current?.querySelectorAll<HTMLElement>("i").forEach((b, i) => setTimeout(() => (b.style.height = children[i].h + "%"), RM() ? 0 : i * 80)), RM() ? 0 : 200);
    return () => clearTimeout(t);
  }, [children]);
  return <div ref={ref} className={cls}>{children.map((b) => <div key={b.label}><i className={b.cls} /><span>{b.label}</span></div>)}</div>;
}

function Widths({ cls, rows, inline }: { cls: string; inline?: boolean; rows: { label?: string; w: number; value?: string; color?: string }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const t = setTimeout(() => ref.current?.querySelectorAll<HTMLElement>(inline ? "i" : "u").forEach((u, i) => setTimeout(() => (u.style.width = rows[i].w + "%"), RM() ? 0 : i * 140)), RM() ? 0 : 500);
    return () => clearTimeout(t);
  }, [rows, inline]);
  if (inline) return <div ref={ref} className={cls}>{rows.map((r, i) => <i key={i} style={{ background: r.color }} />)}</div>;
  return <div ref={ref} className={cls}>{rows.map((r) => <div key={r.label}><span>{r.label}</span><u /><em>{r.value}</em></div>)}</div>;
}

function Build({ s }: { s: WrapStats }) {
  const lines: [string, string][] = [
    [`▶ git-a-life / build-2026`, ""],
    [`  ✓ checkout @${s.user.login}`, "ok"],
    [`  ✓ fetch 2026 contributions        ${fmt(s.total)}`, "ok"],
    [`  ✓ count commits at 3am (judging silently)`, "ok"],
    [`  ⠋ asking Claude to review your commits…`, ""],
    [`    Claude: “You’re absolutely right!”`, "ai"],
    [`  ✓ lint personality   ⚠ ${Math.max(1, s.titles.length)} warnings`, "wa"],
    [`  ✓ deploy to prod on a Friday  (we live dangerously)`, "ok"],
    ["", ""],
    [`  Build passed. Unwrapping…`, "ok"],
  ];
  const ref = useRef<HTMLPreElement>(null);
  useEffect(() => {
    const ts = Array.from(ref.current!.children).map((el, i) => setTimeout(() => el.classList.add("v"), RM() ? 0 : 250 + i * 520));
    return () => ts.forEach(clearTimeout);
  }, []);
  return <pre ref={ref}>{lines.map(([t, c], i) => <div key={i} className={`line ${c}`}>{t || " "}</div>)}</pre>;
}

function Ticker({ card }: { card: Card }) {
  const [calm, setCalm] = useState(false);
  useEffect(() => { const t = setTimeout(() => setCalm(true), RM() ? 0 : 2600); return () => clearTimeout(t); }, []);
  const row = (o: number) => {
    const a = [...TICKER.slice(o), ...TICKER.slice(0, o)];
    const items = a.flatMap((t, i) => [<span key={i}>{t}</span>, <span key={"d" + i}>·</span>]);
    return <div className="row">{items}{items.map((el, i) => <span key={"r" + i}>{el.props.children}</span>)}</div>;
  };
  return (
    <div className={calm ? "calm" : ""} style={{ display: "contents" }}>
      <div className="ticker">{row(0)}{row(3)}{row(6)}</div>
      <p className="h fade d4" style={{ marginTop: "4cqh" }}>{card.title}</p>
      <p className="s fade d4" style={{ transitionDelay: "3.4s" }}>{card.line}</p>
    </div>
  );
}

function Quiz({ card, s }: { card: Card; s: WrapStats }) {
  const bm = s.busiestMonth;
  const opts = useMemo(() => [bm, (bm + 3) % 12, (bm + 7) % 12, (bm + 9) % 12].sort((a, b) => a - b), [bm]);
  const [picked, setPicked] = useState<number | "auto" | null>(null);
  useEffect(() => { const t = setTimeout(() => setPicked((p) => p ?? "auto"), RM() ? 4000 : 8500); return () => clearTimeout(t); }, []);
  const max = Math.max(1, ...s.months);
  const done = picked !== null;
  const answer = picked === bm ? `Guessed it. ${card.line} You know yourself. Rare in this industry.` : picked === "auto" ? `It was ${card.line} You don’t remember it because you were in it.` : `Plot twist: ${card.line} You don’t remember it because you were in it.`;
  return (
    <>
      <p className="h"><W text={card.title!} /></p>
      <div className="qz">
        {opts.map((m) => (
          <button key={m} type="button" className={done ? (m === bm ? "yes" : "no") : ""} onClick={(e) => { e.stopPropagation(); if (!done) setPicked(m); }}>{MONTHS[m].slice(0, 3)}</button>
        ))}
      </div>
      <p className="s" style={{ minHeight: "12cqh" }}>{done ? answer : ""}</p>
      <div className="mbars">
        {s.months.map((v, i) => <div key={i}><i className={i === bm ? "hi" : ""} style={{ height: done ? `${(v / max) * 100}%` : 0, transitionDelay: `${i * 50}ms` }} /><span>{MONTHS[i][0]}</span></div>)}
      </div>
    </>
  );
}

function Danger({ card, spicy }: { card: Card; spicy: boolean }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const ts = [0, 1, 2].map((i) => setTimeout(() => setN(i + 1), RM() ? 0 : 1400 + i * 600));
    return () => ts.forEach(clearTimeout);
  }, []);
  const rows = [["API", "Degraded"], ["CI pipeline", "Failing"], ["Your weekend", "Cancelled"]];
  return (
    <>
      <p className="k">{card.kicker}</p>
      <p className="big">{card.big}</p>
      <p className="h" style={{ fontSize: "6cqw" }}><W text={card.title!} /></p>
      <div className="status">{rows.map(([k, bad], i) => <div key={k}>{k}<em className={n > i ? "red" : ""}>{n > i ? bad : "Operational"}</em></div>)}</div>
      <p className="s fade d4">{spicy ? card.spicy : card.line}</p>
    </>
  );
}

function burst(host: HTMLElement | null) {
  if (!host || RM()) return;
  const fx = document.createElement("div");
  fx.className = "fx";
  host.appendChild(fx);
  const cols = ["#2BD96B", "#39D353", "#26A641", "#D7FF3A", "#FF5FA2", "#fff", "#3D3BFF"];
  for (let k = 0; k < 56; k++) {
    const i = document.createElement("i");
    i.style.background = cols[k % cols.length];
    fx.appendChild(i);
    const a = Math.random() * Math.PI * 2, r = 120 + Math.random() * 260, x = Math.cos(a) * r, y = Math.sin(a) * r - 80;
    i.animate(
      [
        { transform: "translate(-50%,-50%) scale(0) rotate(0)", opacity: 1 },
        { transform: `translate(${x}px,${y}px) scale(1) rotate(${Math.random() * 540}deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${x * 1.1}px,${y + 260}px) scale(.8) rotate(${Math.random() * 900}deg)`, opacity: 0 },
      ],
      { duration: 1600 + Math.random() * 700, easing: "cubic-bezier(.16,1,.3,1)", fill: "forwards" },
    );
  }
  setTimeout(() => fx.remove(), 2600);
}

function Archetype({ card, s, spicy }: { card: Card; s: WrapStats; spicy: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => { const t = setTimeout(() => { setOpen(true); burst(ref.current?.closest(".card") as HTMLElement); }, RM() ? 0 : 3200); return () => clearTimeout(t); }, []);
  const code = s.archetype.code.split("").join(" ");
  return (
    <>
      <p className="h" style={{ textAlign: "center" }}><W text="Your dev archetype" /></p>
      <button ref={ref} type="button" className={`flip${open ? " open" : ""}`} aria-label="Flip archetype card" onClick={(e) => { e.stopPropagation(); setOpen((o) => { if (!o) burst(ref.current?.closest(".card") as HTMLElement); return !o; }); }}>
        <div className="in">
          <div className="fc">
            <svg viewBox="0 0 70 70" width="40%" aria-hidden>{Array.from({ length: 25 }, (_, i) => <rect key={i} x={(i % 5) * 14 + 2} y={Math.floor(i / 5) * 14 + 2} width="10" height="10" rx="2" fill={["#2BD96B", "#26A641", "#006D32", "#0E4429", "#39D353"][(i * 7) % 5]} />)}</svg>
            <span>Tap to flip</span>
          </div>
          <div className="bk">
            {code && <span className="code">{code}</span>}
            <span className="an">{card.title}</span>
            <svg viewBox="0 0 120 54" width="100%" aria-hidden>
              {Array.from({ length: 30 }, (_, i) => {
                const x0 = (i % 10) * 12, y0 = Math.floor(i / 10) * 12 + 10;
                const chaos = s.archetype.axes[0].value; // nocturnal = more scattered
                const dx = ((((i * 37) % 17) - 8) * (i % 10) * chaos) / 4, dy = ((((i * 53) % 13) - 6) * (i % 10) * chaos) / 5;
                return <rect key={i} x={x0 + dx + 2} y={y0 + dy} width="9" height="9" rx="2" fill={["#0E0E10", "#3D3BFF", "#FF5FA2", "#2BD96B"][i % 4]} transform={`rotate(${(i % 10) * 9 * chaos} ${x0 + dx + 6} ${y0 + dy + 4})`} />;
              })}
            </svg>
            <p><b>{s.archetype.flatter}</b></p>
            <p>{spicy ? s.archetype.roast : s.archetype.roast}</p>
            {s.archetype.code && (
              <div className="ax">
                {s.archetype.axes.map((a) => <div key={a.left}><span>{a.left}</span><u><i style={{ left: `${Math.round(a.value * 100)}%` }} /></u><span>{a.right}</span></div>)}
              </div>
            )}
          </div>
        </div>
      </button>
    </>
  );
}

function Titles({ card, s }: { card: Card; s: WrapStats }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const t = setTimeout(() => burst(ref.current?.closest(".card") as HTMLElement), 900); return () => clearTimeout(t); }, []);
  const earned = s.titles.slice(0, 6).map((id) => TITLE_BY_ID[id]);
  const locked = (["unbroken", "artisanal", "grass", "polyglot", "stars", "mergetrain"] as const).filter((id) => !s.titles.includes(id)).slice(0, Math.max(0, 9 - earned.length)).map((id) => TITLE_BY_ID[id]);
  return (
    <>
      <p className="h"><W text={card.title!} /></p>
      <div className="seals" ref={ref}>
        {earned.map((t, i) => <div key={t.id} className="seal" title={t.rule} style={{ "--c": t.color, transitionDelay: `${300 + i * 140}ms` } as CSSProperties}><b>{t.code}</b><span>{t.name}</span><em>{t.rule}</em></div>)}
        {locked.map((t, i) => <div key={t.id} className="seal lock" title={t.rule} style={{ transitionDelay: `${1200 + i * 140}ms` }}><b>{t.code}</b><span>{t.name}</span><em>Locked</em></div>)}
      </div>
      <p className="s fade d4">{card.line}</p>
    </>
  );
}

function ReferralLine({ n }: { n: number }) {
  const tier = influencerTier(n), next = n < 10 ? 10 : n < 50 ? 50 : n < 250 ? 250 : null;
  if (!n) return <p className="ref" style={{ color: "#9A9AA3" }}>Every dev who unwraps from your link counts. 10 unlocks <b>Influencer</b>.</p>;
  return (
    <p className="ref">
      <b>{fmt(n)} {n === 1 ? "dev" : "devs"}</b> got wrapped because of you.{tier ? <> Title unlocked: <b>{tier}</b>.</> : null}
      {next ? <span style={{ color: "#9A9AA3" }}> {next - n} more to {influencerTier(next)}.</span> : null}
    </p>
  );
}

function Poster({ s, x, site }: { s: WrapStats; x: DeckExtras; site: string }) {
  const router = useRouter();
  const [style, setStyle] = useState<"roast" | "brag" | "min">("roast");
  const [vs, setVs] = useState("");
  const kv: [string, string][] = [
    [fmt(s.total), "contributions"],
    [`${s.longestStreak.len} days`, "longest streak"],
    [s.hours.peak !== null && s.hours.sample >= 30 ? `${String(s.hours.peak).padStart(2, "0")}:00` : "—", `peak hour · ${CHRONO_LABEL[s.hours.chronotype]}`],
    [s.ai.sample >= 20 ? `${Math.round(s.ai.pct)}%` : "—", "co-written by AI"],
    [s.languages[0]?.name ?? "—", "top language"],
    [x.percentile ? `Top ${x.percentile.top}%` : (s.codeAge.age ? `${s.codeAge.age} yrs` : "—"), x.percentile ? x.percentile.label : "code age"],
  ];
  return (
    <>
      <div className="who"><Avatar src={s.user.avatarUrl} /><div><b>{s.user.name ?? s.user.login}</b><span>@{s.user.login}</span></div></div>
      <div className="arch">{s.archetype.name}<small>{s.archetype.code ? s.archetype.code.split("").join(" ") + " · " : ""}{s.titles.slice(0, 2).map((t) => TITLE_BY_ID[t].name).join(" · ")}</small></div>
      <div className="seg">
        {(["roast", "brag", "min"] as const).map((k) => <button key={k} type="button" className={style === k ? "on" : ""} onClick={(e) => { e.stopPropagation(); setStyle(k); }}>{k === "roast" ? "Roast" : k === "brag" ? "Humblebrag" : "Minimal"}</button>)}
      </div>
      <p className="ptag">{posterTagline(s, style)}</p>
      <div className="kv">{kv.map(([b, l]) => <div key={l}><b>{b}</b><span>{l}</span></div>)}</div>
      <Grid days={s.days} />
      <form className="vs" onSubmit={(e) => { e.preventDefault(); const v = vs.trim().replace(/^@/, ""); if (v) router.push(`/vs/${[s.user.login, v].map((z) => z.toLowerCase()).sort().join("/")}`); }}>
        <input value={vs} onChange={(e) => setVs(e.target.value)} placeholder="Friend’s GitHub username" aria-label="Friend’s GitHub username" autoComplete="off" />
        <button type="submit">Compare</button>
      </form>
      <p className="vsr" style={{ color: "#9A9AA3" }}>{site.replace(/^https?:\/\//, "")}/u/{s.user.login}</p>
      <ReferralLine n={x.referrals ?? 0} />
    </>
  );
}
