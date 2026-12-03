/* eslint-disable @next/next/no-img-element -- Satori renders plain <img> */
import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { buildDeck, CHRONO_LABEL, fmt, type Card, type DeckExtras } from "@/lib/copy/deck";
import { TITLE_BY_ID } from "@/lib/stats/titles";
import type { WrapStats } from "@/lib/stats/types";

const dir = path.join(process.cwd(), "src/assets/fonts");
let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 700 | 800; style: "normal" }[]> | null = null;
function loadFonts() {
  fonts ??= Promise.all([
    readFile(path.join(dir, "Unbounded-ExtraBold.ttf")).then((data) => ({ name: "Unbounded", data, weight: 800 as const, style: "normal" as const })),
    readFile(path.join(dir, "Inter-Medium.ttf")).then((data) => ({ name: "Inter", data, weight: 500 as const, style: "normal" as const })),
    readFile(path.join(dir, "Inter-Bold.ttf")).then((data) => ({ name: "Inter", data, weight: 700 as const, style: "normal" as const })),
    readFile(path.join(dir, "JetBrainsMono-Medium.ttf")).then((data) => ({ name: "Mono", data, weight: 500 as const, style: "normal" as const })),
  ]);
  return fonts;
}

export type Format = "story" | "x";

/** Text for a card as a still image (some animated cards need a static summary). */
function still(card: Card, s: WrapStats, x: DeckExtras, spicy: boolean) {
  const line = spicy && card.spicy ? card.spicy : card.line;
  switch (card.kind) {
    case "quiz": return { kicker: "I went hardest in", big: card.line!.split(":")[0], title: card.line!.split(": ")[1] ?? "", line: "Guess yours." };
    case "clock": return { kicker: card.kicker, big: card.big, title: card.title, line };
    case "langs": return { kicker: card.kicker, big: undefined, title: card.title, line, list: s.languages.map((l) => `${l.name} ${l.pct}%`) };
    case "repo": return { kicker: card.kicker, big: String(s.topRepo?.shipPower ?? ""), title: s.topRepo?.name, line: `Ship Power · ${fmt(s.topRepo?.commits ?? 0)} commits · ${fmt(s.topRepo?.stars ?? 0)} stars` };
    case "prs": return { kicker: "Merge train", big: fmt(s.prs.merged), title: `PRs merged · ${s.prs.mergeRate}% merge rate · ${fmt(s.prs.reviews)} reviews`, line };
    case "archetype": return { kicker: "My dev archetype", big: s.archetype.code || undefined, title: s.archetype.name, line: spicy ? s.archetype.roast : s.archetype.flatter };
    case "titles": return { kicker: "Titles unlocked", title: card.title, line: undefined, list: s.titles.slice(0, 6).map((t) => `${TITLE_BY_ID[t].code}  ${TITLE_BY_ID[t].name}`) };
    case "twin": return { kicker: "My code twin", big: `${x.twin?.match ?? 0}%`, title: `@${x.twin?.login}`, line: x.twin?.reasons.join(" · ") };
    case "prophecy": return { kicker: "2027 prophecy", title: "In 2027 I will…", line: undefined, list: undefined };
    case "ticker": case "build": case "poster": return null;
    default: return { kicker: card.kicker, big: card.big, title: card.title, line };
  }
}

export async function renderCard(opts: { s: WrapStats; x: DeckExtras; cardId: string; format: Format; spicy: boolean; site: string }) {
  const { s, x, format, spicy, site } = opts;
  const deck = buildDeck(s, x);
  const card = deck.find((c) => c.id === opts.cardId) ?? deck.find((c) => c.id === "poster")!;
  const isPoster = card.kind === "poster" || !still(card, s, x, spicy);
  const W = format === "story" ? 1080 : 1200, H = format === "story" ? 1920 : 675;
  const url = `${site.replace(/^https?:\/\//, "")}/u/${s.user.login}`;
  const t = still(card, s, x, spicy);
  const bg = isPoster ? "#0E0E10" : card.bg, fg = isPoster ? "#ffffff" : card.fg;
  const avatar = `${s.user.avatarUrl}${s.user.avatarUrl.includes("?") ? "&" : "?"}s=200`;
  const k = format === "story" ? 1 : 0.5;

  const header = (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: "Unbounded", fontSize: 34 * (format === "story" ? 1 : 0.8) }}>
      <span>year in git-a-life</span>
      <span style={{ display: "flex", gap: 16, alignItems: "center" }}>
        {spicy && <span style={{ fontFamily: "Inter", fontWeight: 700, fontSize: 24, background: "#FF5FA2", color: "#0E0E10", padding: "8px 18px", borderRadius: 99 }}>roast mode</span>}
        2026
      </span>
    </div>
  );
  const footer = (
    <div style={{ display: "flex", alignItems: "center", gap: 24 * k + 8 }}>
      <img src={avatar} width={format === "story" ? 96 : 64} height={format === "story" ? 96 : 64} style={{ borderRadius: 20, background: "#fff" }} alt="" />
      <div style={{ display: "flex", flexDirection: "column" }}>
        <span style={{ fontFamily: "Inter", fontWeight: 700, fontSize: format === "story" ? 38 : 26 }}>@{s.user.login}</span>
        <span style={{ fontFamily: "Mono", fontSize: format === "story" ? 30 : 20, opacity: 0.75 }}>{url}</span>
      </div>
    </div>
  );

  let body: React.ReactNode;
  if (isPoster) {
    const kv: [string, string][] = [
      [fmt(s.total), "contributions"],
      [`${s.longestStreak.len}d`, "longest streak"],
      [s.hours.peak !== null && s.hours.sample >= 30 ? `${String(s.hours.peak).padStart(2, "0")}:00` : "—", CHRONO_LABEL[s.hours.chronotype]],
      [s.ai.sample >= 20 ? `${Math.round(s.ai.pct)}%` : "—", "co-written by AI"],
      [s.languages[0]?.name ?? "—", "top language"],
      [x.percentile ? `Top ${x.percentile.top}%` : (s.codeAge.age ? `${s.codeAge.age}y` : "—"), x.percentile ? x.percentile.label : "code age"],
    ];
    body = (
      <div style={{ display: "flex", flexDirection: "column", gap: format === "story" ? 40 : 18, flex: 1, justifyContent: "center" }}>
        <div style={{ display: "flex", flexDirection: "column", background: "#B7A8FF", color: "#0E0E10", borderRadius: 28, padding: format === "story" ? "36px 44px" : "18px 26px" }}>
          <span style={{ fontFamily: "Inter", fontWeight: 700, fontSize: format === "story" ? 30 : 20 }}>My 2026 dev archetype</span>
          <span style={{ fontFamily: "Unbounded", fontSize: format === "story" ? 72 : 44, lineHeight: 1.05 }}>{s.archetype.name}</span>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", rowGap: format === "story" ? 36 : 14 }}>
          {kv.map(([b, l]) => (
            <div key={l} style={{ display: "flex", flexDirection: "column", width: format === "story" ? "50%" : "33%" }}>
              <span style={{ fontFamily: "Unbounded", fontSize: format === "story" ? 64 : 38, color: "#D7FF3A" }}>{b}</span>
              <span style={{ fontFamily: "Inter", fontSize: format === "story" ? 30 : 20, color: "#c9c9cf" }}>{l}</span>
            </div>
          ))}
        </div>
        {format === "story" && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
            {s.titles.slice(0, 4).map((id) => (
              <span key={id} style={{ fontFamily: "Inter", fontWeight: 700, fontSize: 28, background: TITLE_BY_ID[id].color, color: "#0E0E10", padding: "10px 22px", borderRadius: 99 }}>{TITLE_BY_ID[id].name}</span>
            ))}
          </div>
        )}
      </div>
    );
  } else {
    const bigSize = format === "story" ? (t!.big && t!.big.length > 6 ? 150 : 230) : (t!.big && t!.big.length > 6 ? 90 : 140);
    body = (
      <div style={{ display: "flex", flexDirection: "column", gap: format === "story" ? 28 : 10, flex: 1, justifyContent: "center", ...(format === "x" ? { maxWidth: 760 } : {}) }}>
        {t!.kicker && <span style={{ fontFamily: "Inter", fontWeight: 500, fontSize: format === "story" ? 44 : 28, opacity: 0.85 }}>{t!.kicker}</span>}
        {t!.big && <span style={{ fontFamily: "Unbounded", fontSize: bigSize, lineHeight: 0.95, letterSpacing: -6 * k }}>{t!.big}</span>}
        {t!.title && <span style={{ fontFamily: "Unbounded", fontSize: format === "story" ? (t!.big ? 64 : 96) : (t!.big ? 38 : 58), lineHeight: 1.05 }}>{t!.title}</span>}
        {"list" in t! && t!.list && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10, fontFamily: "Mono", fontSize: format === "story" ? 40 : 24 }}>{t!.list.map((l) => <span key={l}>{l}</span>)}</div>
        )}
        {t!.line && <span style={{ fontFamily: "Inter", fontWeight: 500, fontSize: format === "story" ? 42 : 26, lineHeight: 1.35 }}>{t!.line.length > 190 ? t!.line.slice(0, 187) + "…" : t!.line}</span>}
      </div>
    );
  }

  const ghost = !isPoster && card.ghost ? (
    <span style={{ position: "absolute", right: -60, bottom: format === "story" ? 360 : 40, fontFamily: "Unbounded", fontSize: format === "story" ? 520 : 360, opacity: 0.08, lineHeight: 0.8, letterSpacing: -20 }}>{card.ghost}</span>
  ) : null;

  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", flexDirection: "column", background: bg, color: fg, position: "relative", padding: format === "story" ? "150px 84px 330px" : "48px 56px", fontFamily: "Inter" }}>
        {ghost}
        {header}
        {body}
        {footer}
        {card.tape && format === "story" && (
          <div style={{ position: "absolute", left: -40, right: -40, bottom: 230, height: 70, display: "flex", alignItems: "center", background: card.tapeStyle === "caution" ? "#D7FF3A" : card.tapeStyle === "inv" ? "#ffffff" : "#0E0E10", color: card.tapeStyle ? "#0E0E10" : "#ffffff", transform: "rotate(-2.5deg)", fontFamily: "Unbounded", fontSize: 30, whiteSpace: "nowrap", overflow: "hidden" }}>
            {card.tape.repeat(6)}
          </div>
        )}
      </div>
    ),
    {
      width: W,
      height: H,
      fonts: await loadFonts(),
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" },
    },
  );
}
