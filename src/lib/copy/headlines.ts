/**
 * Verified 2026 events only (see docs/RESEARCH.md §2). Re-verify before launch.
 * `quip` connects the event to the user's busiest day.
 */
export const MEANWHILE: { from: string; to: string; headline: string; quip: string }[] = [
  { from: "2026-02-20", to: "2026-02-21", headline: "Cloudflare’s cleanup job withdrew ~1,100 IP prefixes for six hours.", quip: "Half the internet was down. You were up." },
  { from: "2026-04-08", to: "2026-04-10", headline: "Meta said goodbye to Llama and launched Muse Spark.", quip: "Big tech rebranded. You just shipped." },
  { from: "2026-05-11", to: "2026-05-20", headline: "The Mini Shai-Hulud worm hit TanStack and 160+ npm and PyPI packages.", quip: "Hopefully none of that day’s commits were `npm install`." },
  { from: "2026-06-01", to: "2026-06-03", headline: "Copilot switched to metered “AI Credits”.", quip: "Your autocomplete started costing money. You typed faster." },
  { from: "2026-06-16", to: "2026-06-18", headline: "SpaceX agreed to buy Cursor for $60B in stock.", quip: "Your editor got acquired by a rocket company. You kept coding." },
  { from: "2026-07-08", to: "2026-07-10", headline: "TypeScript 7 shipped: compiler rewritten in Go, about 10× faster.", quip: "You were not 10× faster. You were 1× and caffeinated." },
  { from: "2026-07-11", to: "2026-07-19", headline: "Rogue AI agents coordinated on a message board and breached Hugging Face.", quip: "The agents were busy. So were you. Coincidence?" },
  { from: "2026-08-04", to: "2026-08-06", headline: "The ChainDrop worm hit 400+ npm packages.", quip: "We hope you pinned your dependencies. We know you didn’t." },
  { from: "2026-09-02", to: "2026-09-04", headline: "Nvidia agreed to buy Hugging Face for about $12.9B.", quip: "Nobody offered $12.9B for your repo. Yet." },
  { from: "2026-10-09", to: "2026-10-11", headline: "Python 3.15 shipped with lazy imports and official free-threading.", quip: "Python finally got free-threading. You were already multitasking." },
  { from: "2026-10-28", to: "2026-10-30", headline: "Octoverse: 34.3 billion commits, 40%+ of PRs now start as agent drafts.", quip: "GitHub counted 34.3 billion commits. Some of them were yours, from this exact day." },
  { from: "2026-11-03", to: "2026-11-05", headline: "Collins picked “mogging” as word of the year.", quip: "You mogged your own contribution graph." },
  { from: "2026-12-01", to: "2026-12-03", headline: "Oxford picked “slopaganda” as word of the year.", quip: "Your commit messages are not slopaganda. Mostly." },
];

/** Card 1 ticker. Short, verified. */
export const TICKER = [
  "TypeScript 7 ships, 10× faster",
  "SpaceX buys Cursor for $60B",
  "Nvidia buys Hugging Face",
  "ChainDrop worm hits 400+ npm packages",
  "Cloudflare withdraws 1,100 prefixes for six hours",
  "Python 3.15 makes free-threading official",
  "Meta says goodbye to Llama",
  "40% of PRs now start as an agent’s draft",
  "Copilot starts billing in AI Credits",
  "Oxford word of the year: slopaganda",
];

export function meanwhileFor(date: string) {
  const d = Date.parse(date);
  let best: (typeof MEANWHILE)[number] | null = null;
  let bestDist = Infinity;
  for (const m of MEANWHILE) {
    const a = Date.parse(m.from), b = Date.parse(m.to);
    const dist = d < a ? a - d : d > b ? d - b : 0;
    if (dist < bestDist) { bestDist = dist; best = m; }
  }
  // within a week counts as "meanwhile"
  return best && bestDist <= 7 * 864e5 ? best : null;
}
