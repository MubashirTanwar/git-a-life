# Year in Git-a-Life 2026 — Product & Design Spec

> Your 2026 as a developer, roasted with love.
> Type a GitHub username → a 90-second animated story → Instagram-ready cards → challenge a friend.

Status: design v1 (2026-12-03). Research sources: `docs/RESEARCH.md`. Tested GitHub queries: `docs/github-queries/`.

---

## 0. The one-paragraph pitch

No login. Type any GitHub username. While we crunch, a fake CI pipeline "builds" your year (the loading screen is the first joke). Then a full-screen, tap-through story — 16 cards, each a different color field — counts up your contributions, makes you guess your busiest month, reads your 3 AM commits back to you, reveals what share of your code Claude co-wrote, roasts your commit messages, and ends by flipping a card with your **Dev Archetype** (one of 16) and a wall of **collectible titles** with rarity %. Every card has a 1080×1920 share image. Last card: "Think you out-shipped someone? → /vs/you/them".

## 1. Positioning: why we win

Competitive landscape is crowded but weak (details in RESEARCH.md §4):

| Competitor | Weakness we exploit |
|---|---|
| GitHub Unwrapped (Remotion) | Not live for 2026 yet; video renders fail; wrong time-of-day (UTC bug); asks for write perms |
| git-wrapped.com | Has /vs but it's a table of numbers; no personality |
| GitStory, WrapYourGit, Git Rewind | Need OAuth/App install; generic archetypes |
| WakaTime Wrapped | Needs editor plugin; ships in January |

**Our five unfair advantages**
1. **Correct local time.** Commit search keeps each commit's tz offset → true "3 AM" stats. Honest fallback when sample is thin ("not enough commits to judge your sleep schedule — suspicious").
2. **The AI co-author stat.** % of commits with `Co-authored-by: Claude / Copilot / Cursor / Codex…` trailers. Nobody else has it, and Octoverse 2026's theme is agents. "Of course Claude did it."
3. **Humor tied to the actual year.** "Meanwhile in 2026": your busiest week is matched to that week's real headline.
4. **Archetype + titles + flattering percentile.** The 3 proven share drivers (Spotify 2022 personalities, Duolingo percentiles, Spotify 2025 clubs).
5. **Instant, native-feeling, story-sized images.** Server-rendered PNGs, preloaded so the share sheet opens instantly.

## 2. Design principles (stolen with love from 5 years of Spotify Wrapped)

1. **Hard numbers first, identity last.** 2024 Wrapped dropped stats for vibes and got called "AI slop." Counts → patterns → personality.
2. **Tease → hold → hit.** Every reveal is 3 beats: teaser line (~1.2 s), 300–500 ms blank/blur, reveal with spring.
3. **One full-bleed color per card.** Hard color flips between cards (2022–23). Hero color = language color where meaningful.
4. **Nobody loses.** Both ends of every axis are flattering. Low activity = "The Surgeon: few commits, surgical impact."
5. **Guess before reveal.** One quiz card (2025 Top Song Quiz) — engagement spikes there.
6. **Receipts.** Every card has an ⓘ "how we counted" sheet. Devs *will* audit your math (2025 Listening Age backlash).
7. **Data-driven art is code; brand art is assets.** The contribution grid is our material; it morphs into everything.
8. **No AI-generated copy at runtime.** All jokes are hand-written templates with variants. (Spotify 2024 lesson.) The irony of a human-written app full of AI jokes is itself on-brand.
9. **Multiplayer.** /vs and (v2) team wraps turn one user into two.
10. **Every card is a poster.** If a screenshot of any single card wouldn't make sense alone, redesign it.

## 3. Visual identity

**Concept: "The contribution graph goes to a party."** The 53×7 green grid every dev knows is the brand's raw material — cells fall in, fill diagonally, explode into confetti, rearrange into numbers, become a clock, a bar chart, a badge. Everything else is bold flat color + big type, Spotify-2025-style: mostly black/white, color reserved for the moment.

**Palette** (flat fields, full bleed)

| Token | Hex | Use |
|---|---|---|
| ink | `#0E0E10` | base dark card, text on light |
| paper | `#F7F7F2` | base light card |
| commit | `#2BD96B` | brand green (our riff on the contribution green) |
| volt | `#D7FF3A` | highlight, big numbers on dark |
| blush | `#FF5FA2` | roast moments |
| ultra | `#3D3BFF` | night / clock cards |
| tang | `#FF6A1F` | Friday deploy / incidents |
| lilac | `#B7A8FF` | archetype card |
| lang-* | linguist colors | language cards (TS `#3178C6`, Rust `#DEA584`, Py `#3572A5`, Go `#00ADD8`, JS `#F1E05A`…) |

**Type**
- Display: **Unbounded** 800 (wide, rounded, great numerals) — numbers and card headlines.
- Text: **Inter** 500/700.
- Code flavor: **JetBrains Mono** — only for literal code things (commit messages, terminal, repo names).
- Numbers: `font-variant-numeric: tabular-nums` during count-ups.

**Motion language**
- Card transition: circular clip-path wipe from the tap point, 500 ms, `cubic-bezier(.16,1,.3,1)`.
- Headline: word-by-word mask reveal, `y:100%→0`, stagger 60 ms.
- Count-up: 0→N over 1.8 s, ease-out-expo, lands with scale 1.06→1 pop.
- Grid fill: 371 cells stagger in diagonally at 4 ms each.
- Reveal: `blur(20px) scale(1.15)` → sharp, spring (stiffness 120, damping 14).
- Idle: slow-drifting "code aura" blob in the top-2 language colors (blur 40 px, 10 s yoyo). Never animate blurred elements on low-end mobile — use a pre-rendered gradient there.
- `prefers-reduced-motion`: crossfades only, numbers appear final.

**Story chrome**: segmented progress bars on top; tap right = next, left = back, hold = pause; swipe down = exit; 6–8 s auto-advance per card (longer for quiz/archetype); mute toggle (v2 soundtrack, muted default); share button on every card bottom-right; ⓘ receipts bottom-left. All within IG safe zones (top 250 px, bottom 340 px of 1920).

### 3.1 The design 10x: making every card a poster

Flat colour plus big type is the base. These layers make each card feel printed, collected and alive, so a screenshot of it looks like a poster:

| Layer | What it is | Implementation |
|---|---|---|
| **Print grain** | Every card has a fine noise texture, like a risograph poster | One static SVG `feTurbulence` tile, `mix-blend-mode: overlay`, 22% opacity. Static, so it costs nothing on phones. Baked into the share PNGs too. |
| **Ghost numerals** | Each card's key value drawn huge and outlined behind the content, bleeding off the edge (`23:00`, `fix`, `FRI`, `38`, `NBPT`) | Unbounded 800 at ~52cqw, `-webkit-text-fill-color: transparent` + stroke in `currentColor`, 20% opacity, slow 14 s drift (transform only). |
| **Tape strips** | A rotated band of looping words across the bottom, like scrapbook tape or a 2023-Wrapped ticker: `commit · push · pray`, `certified night owl`, `merged · merged` | `transform: rotate(-2.5deg)` + marquee. The Friday card gets **caution tape** (`do not deploy`, black/volt stripes). Cards with tape get extra bottom padding so text never collides. |
| **Rubber stamps** | Circular stamps spinning slowly: `PEAK DAY`, `UNC CERTIFIED`, `YOU'RE ABSOLUTELY RIGHT`, `LOCAL LEGEND · LAHORE` | SVG `textPath` on a circle, 16 s rotation, top-right. Only on cards whose top-right is empty. |
| **Contribution confetti** | On the archetype flip and the titles card, the green grid squares burst out and fall | 56 squares animated with the Web Animations API, removed after 2.6 s; off under reduced motion. |
| **3D tilt** | The trading card and archetype card tilt toward the pointer (desktop) and gyroscope (mobile, v1.1) | CSS vars `--rx/--ry` set on pointermove; `perspective(900px)`. |
| **Brand lockup** | `year in git-a-life · 2026` in the top corners with `mix-blend-mode: difference`, so it automatically contrasts with every card colour | — |
| **Roast-mode tag** | A pink `roast mode` pill on every card while roast mode is on, also printed on the share PNG | — |

Rules: decoration never sits under text that matters, nothing animates a blurred or blended element, and everything decorative is `aria-hidden`.

## 4. The Story — card by card

Copy uses `{placeholders}`. Each card lists: **visual**, **copy variants** (keyed by stat band), **share card**. Roast voice = a senior dev friend who's proud of you but can't help it.

### Card 0 — "The Build" (loading screen, 3–20 s)
Fake CI run in a terminal, real progress underneath.
```
▶ git-a-life / build-2026  #{runNo}
  ✓ checkout {login}                         0.4s
  ✓ fetch 2026 contributions                 1.9s
  ✓ count commits at 3am (judging silently)  0.7s
  ⠋ asking Claude to review your commit messages…
    Claude: "You're absolutely right!"
  ✓ lint personality                         0.2s   ⚠ 4 warnings
  ✓ deploy to prod on a Friday               ✓ (we live dangerously)
```
Steps tick as real API phases complete. If GitHub is slow: "GitHub is having a moment. It's been a year for them too."

### Card 1 — "2026 was a lot."
Visual: black. A ticker of real 2026 headlines scrolls (verified list, §7). Then it stops, everything fades, one line: **"And somehow, you still shipped."**

### Card 2 — Total contributions
Visual: grid fills diagonally in brand green, then collapses into the number counting up.
- Copy: "**{total}** contributions in 2026."
- Sub (bands):
  - ≥2000: "GitHub logged 34.3 billion commits this year. A suspicious amount of them were yours."
  - 500–1999: "In a year where agents opened 40% of PRs, you went artisanal. Small-batch. Hand-typed. Mostly."
  - 50–499: "Quality over quantity. That's what we'll tell people."
  - <50: → Ghost Mode story (§4.18).

### Card 3 — Quiz: "When did you go hardest?"
Visual: 4 month chips. Tap one → wrong ones shrink/fade, right one expands into the month-bar chart.
- Correct: "Guessed it. You know yourself. Rare in this industry."
- Wrong: "Plot twist: **{month}**. You don't remember it because you were in it."

### Card 4 — Your busiest day + "Meanwhile in 2026"
Visual: a single cell zooms out of the grid and fills the screen; date stamp.
- "On **{date}** you made **{n}** contributions."
- "Meanwhile in 2026: **{headline of that week}**." e.g. "TypeScript 7 shipped, 10× faster. You were not 10× faster. You were 1× and caffeinated."
- Fallback (no headline that week): "Nothing happened in the news that day. Except you."

### Card 5 — Longest streak
Visual: a ribbon draws across the calendar along the streak.
- "**{streak}** days in a row."
- ≥100: "Longer than GitHub went without a status-page incident. Low bar. Still impressive."
- 30–99: "That's a habit. Your therapist calls it something else."
- 7–29: "A solid week-plus. Then life happened. Respect."
- <7: "Your longest streak was {n} days. Commitment issues? In *this* economy?"

### Card 6 — The Clock (chronotype)
Visual: ultra-blue card, 24-hour radial dial; wedges grow per hour; needle lands on peak hour.
- Types: **Vampire** (peak 00–04), **Night Owl** (20–23), **Early Bird** (05–08), **9-to-5er** (09–17, Mon–Fri), **Lunch-Break Hacker** (12–13 peak).
- "Peak hour: **{hh}:00**." + per type:
  - Vampire: "{n} commits between midnight and 4 AM. Your on-call rotation is just you and an npm worm."
  - Early Bird: "Most commits before 9. Who hurt you?"
  - 9-to-5er: "Peak at {hh}:00 sharp. Disciplined. Suspicious. Are you a cron job?"
- Receipts: "Based on {k} sampled commits, using each commit's local time zone."
- Thin sample (<30): "Not enough commits to judge your sleep schedule. Which is honestly the healthiest stat on this page."

### Card 7 — Touch-grass index (weekends)
Visual: 7 vertical bars Mon–Sun; Sat/Sun glow.
- ≥30%: "**{pct}%** of your work happened on weekends. 'Touch grass' was a 2025 meme. It's still advice."
- 10–29%: "Mostly weekdays, a few weekend sneak-commits. Balanced. Like a load balancer."
- <10%: "**{pct}%** weekends. You touch grass. We're proud and a bit jealous."

### Card 8 — Top languages
Visual: card floods with top language's color; podium of top 5 with % bars.
- Roasts per language (sample):
  - TypeScript: "TypeScript, like everyone else on GitHub *and their agents*. TS7 builds 10× faster, so 'waiting on the build' is now 10× less believable."
  - Rust: "Rust: GitHub's fastest-growing language. You'll mention this unprompted at dinner."
  - Python: "Python 3.15 added lazy imports. You've been lazy-importing for years. You called it 'I'll add the dependency later.'"
  - JavaScript: "You survived Shai-Hulud *and* ChainDrop. Your node_modules has seen things."
  - Go: "Go. Even the TypeScript compiler moved in with you this year."
  - Java: "Java had the lowest AI involvement of any major language. Copilot is still reading your AbstractFactoryFactory."
  - fallback: "{lang}. Niche. Principled. Possibly a hostage situation."
- ≥6 languages: "{n} languages. Polyglot, or you can't commit? (To a language.)"

### Card 9 — Top repo trading card
Visual: a holographic trading card (Spotify 2026 pattern): repo name, language, your commits, first commit date, stars earned in 2026, **Ship Power** 1–1000, percentile.
- "Your main character: **{repo}**. {commits} commits. You two should get a room."

### Card 10 — Commit messages, read aloud
Visual: paper card; your actual most frequent words render like a git log, the top one huge.
- "You typed **'fix'** {n} times. Did it get fixed?"
- Rotations: "{n} commits said 'wip'. Work In Perpetuity." / "'final' appears {n} times. It was never final." / "Shortest message: '**{shortest}**'. Poetry." / "Most honest commit of 2026: '**{bestMsg}**'" (picked by heuristic: contains please|why|pray|idk|hope|works?|again).
- Profanity filter on displayed messages (mask with ▓).

### Card 11 — The AI co-author (signature card)
Visual: two cursors typing on the same line; a split bar "you vs. {top agent}".
- "**{aiPct}%** of your commits were co-authored by AI."
- Top agent Claude: "Of course Claude did it. It said 'You're absolutely right!' {n} times, probably."
- Copilot: "Copilot was your pair programmer. It never asked for a raise. It did ask for AI Credits."
- ≥50%: "You're not a developer anymore. You're a manager. Congrats on the promotion, no raise."
- 0% with ≥100 commits: "**0%** AI co-authors. Artisanal, organic, hand-typed code. Do you also churn your own butter?"
- Receipts: "We count `Co-authored-by:` trailers from Claude, Copilot, Cursor, Codex, Devin, Gemini, Jules, and friends. Agents that don't sign their work aren't counted. Rude of them."

### Card 12 — PRs & reviews
Visual: merge-train animation; PR cards slide into a green "merged" lane.
- "**{merged}** PRs merged ({mergeRate}% merge rate). **{reviews}** reviews given."
- reviews > PRs: "You reviewed more than you wrote. 'LGTM' — Looks Good To Model."
- merge ≥95%: "Almost everything you opened got merged. Either you're great or your reviewers are tired."
- 0 PRs: "0 PRs. In 2026, an agent could've opened one for you by accident."

### Card 13 — Danger zone (Friday & chaos)
Visual: tang-orange, a fake status page that goes red.
- Friday deploys = commits Fri after 15:00 local: "**{n}** Friday afternoon commits. Cloudflare's plan is 'Code Orange: Fail Small.' Yours is 'Fail at 4:55 PM Friday.'"
- Reverts/hotfixes: "{n} reverts. You rewrite history so cleanly the rogue agents of July want lessons."
- Holiday commits (Jan 1, Dec 25, Feb 14): "You committed on Valentine's Day. To a repo."

### Card 14 — Your Dev Archetype (the big reveal)
Visual: lilac card; a face-down card with your avatar; "Tap to flip". Flip 3D → archetype name, 4-letter code, illustration, one flattering line, one roast line, rarity "**{x}%** of devs got this".
See §5.

### Card 15 — Titles unlocked
Visual: a badge wall; earned badges drop in with a little bounce, locked ones show as outlines (FOMO for next year). Each shows rarity %.
See §6.

### Card 16 — Your best percentile
Visual: big "Top **{p}%**" with the stat name.
Rule: compute all percentiles; show the user's best one (Duolingo: always flatter).
- "Top **3%** night owls on Year in Git-a-Life. Sleep is a social construct."

### Card 17 — Summary poster + CTAs
Visual: the poster (the most shared asset): avatar, archetype, 5 key stats, top language, top title, mini contribution grid, URL.
CTAs: **Share** (primary), **Compare with a friend** (input + paste), **Download all cards**, **Replay**.

### 4.18 Ghost Mode (< 50 contributions)
A shorter, loving story: "You made **{n}** contributions. Each one a masterpiece." / "Your contribution graph is a minimalist art piece." / Archetype: **The Ghost** — "Shipped in private, or touched grass all year. Either way: unbothered." Never shame. (If `restrictedContributionsCount` is large: "Most of your work is private. **Dark Matter Developer** — we know you exist by your gravitational pull.")

## 5. Archetypes (16)

Four axes, each scored against all Year in Git-a-Life users (percentile split at 50; fixed fallback thresholds until we have 1k users):

| Axis | Pole A | Pole B | Measure |
|---|---|---|---|
| Time | **D**aylight | **N**octurnal | share of sampled commits 20:00–05:00 local (fallback ≥35% → N) |
| Scope | **B**uilder | **M**aintainer | new repos + commits to repos created in 2026 vs. older repos (fallback ≥40% new → B) |
| Breadth | **S**pecialist | **P**olyglot | language entropy across commit-weighted languages (fallback ≥3 langs with ≥10% → P) |
| Social | s**O**lo | **T**eam | PRs+reviews to repos you don't own vs. own-repo commits (fallback ≥25% → T) |

| Code | Name | Flatter | Roast |
|---|---|---|---|
| DBSO | The Indie Hacker | Ships alone, before dinner. | Your landing page has a waitlist of 3. Two are you. |
| DBST | The Startup CTO | Builds fast, with a crew. | "We'll fix it post-launch." It's been 9 months. |
| DBPO | The Side-Project Collector | Curious about everything. | {n} repos started. Each a beautiful idea. Each abandoned like a gym membership. |
| DBPT | The Hackathon Captain | Leads in any language. | Your architecture diagram is a napkin. A good napkin. |
| DMSO | The Lighthouse Keeper | Keeps one thing alive, beautifully. | You and that repo have a codependent relationship. |
| DMST | The Senior Engineer™ | Reviews more than writes. | Your most-used keyboard shortcut is "approve". |
| DMPO | The Swiss Army Knife | Fixes anything, anywhere. | You're the reason the bus factor is 1. |
| DMPT | The Platform Team | Makes everyone else faster. | Nobody knows what you do. Everything breaks when you're on PTO. |
| NBSO | The 3AM Founder | Builds while the world sleeps. | Your best ideas arrive at 3 AM. So do your worst commits. |
| NBST | The Midnight Shipper | Ships at night, with friends. | Your team's standup is at 2 AM. On Discord. |
| NBPO | The Mad Scientist | Experiments in every language. | Half your repos are named "test2". |
| NBPT | The Chaos Engineer | Thrives in the fire. | You don't fix prod. You negotiate with it. |
| NMSO | The Night Watch | Guards one repo through the dark. | You and the CI runner are on a first-name basis. |
| NMST | The On-Call Legend | First responder, every time. | PagerDuty has your number saved as "bestie". |
| NMPO | The Vampire Refactorer | Rewrites everything after dark. | You refactored it 4 times. It did the same thing 4 times. |
| NMPT | The Incident Commander | Calm when prod isn't. | "It's fine." — you, during every outage of 2026. |
| — | The Ghost | (Ghost Mode) | Unbothered. |
| — | Dark Matter Developer | (mostly private) | Detected only by gravitational pull. |

Each archetype gets: a flat geometric illustration (one per type, commissioned or drawn as SVG), a dedicated color pairing, and its own OG image. Archetype = the "16personalities" bio-flex: shown as `NBPO` code + name.

## 6. Titles & rewards (collectibles)

Shown on Card 15 and the poster. Max 6 shown, ranked by rarity. Rarity = % of all wrapped users who earned it (live from DB).

| Title | Rule |
|---|---|
| 🔥 Unbroken | longest streak ≥ 100 |
| 🦇 Vampire | ≥25% sampled commits 00:00–04:59 |
| 🌅 Early Bird | ≥25% commits 05:00–08:59 |
| 🍕 Weekend Warrior | ≥30% contributions on weekends |
| 🌱 Touches Grass | <5% weekends and ≥200 contributions |
| 🧨 Friday Deployer | ≥5 commits Fri ≥15:00 local |
| 🤖 Vibe Coder | AI co-authored ≥30% |
| 🫶 Of Course Claude Did It | top AI co-author is Claude, ≥10 commits |
| 🧑‍🌾 Artisanal | 0 AI co-authored, ≥100 commits |
| 🩹 Fixer Upper | "fix" in ≥25% of messages |
| 🚧 WIP Lord | ≥20 "wip" messages |
| ⏪ Time Traveler | ≥5 reverts |
| 📜 Novelist | avg message ≥ 72 chars |
| 🗿 Minimalist | avg message ≤ 10 chars |
| 🚀 Rocket Scientist | 🚀 in ≥10 commits (Octoverse: #1 emoji everywhere) |
| 🗣️ Polyglot | ≥6 languages with ≥2% share |
| 🦀 Rustacean | Rust in top 2 |
| 🧟 Necromancer | committed to a repo untouched for ≥1 year |
| 🪦 Graveyard Keeper | ≥5 repos created in 2026 with ≤3 commits |
| 👀 LGTM Machine | reviews ≥ 2× PRs opened, ≥20 reviews |
| 🚂 Merge Train | ≥50 PRs merged, ≥90% rate |
| 🐛 Bug Hunter | ≥25 issues opened |
| ⭐ Star Collector | ≥100 stars earned in 2026 |
| 🎆 New Year's Committer | committed Jan 1 |
| 💘 Committed on Valentine's | committed Feb 14 |
| ☁️ Outage Survivor | committed Feb 20 (Cloudflare BYOIP outage) |
| 🟦 TS7 Day One | committed TypeScript on/after Jul 8 within 48 h |
| 🐍 Snake Charmer | committed Python on Oct 9 (3.15 release) |
| 🪐 Dark Matter | private contributions > 50% |
| 👻 Ghost | < 50 contributions |

Rewards loop: earned badges can be shown as a README badge (`/badge/{login}.svg` — markdown snippet with copy button). This puts our URL into thousands of READMEs — **a durable viral loop**. Ship as v1.1.

## 7. Humor system

- **Voice**: affectionate senior-dev roast. Punch at situations, companies, tools — never at protected traits, never at named people, never at low activity as a moral failing.
- **Templates**: `copy/*.ts` — each card has 3–6 variants per stat band; pick deterministically by `hash(login+cardId)` so replays match screenshots.
- **"Meanwhile in 2026"** table (only verified events; extend as needed):

| Date | Headline |
|---|---|
| Feb 20 | Cloudflare outage: a cleanup job withdrew ~1,100 BYOIP prefixes for ~6 h |
| Apr 8 | Meta says goodbye to Llama; Muse Spark arrives |
| May | Mini Shai-Hulud npm/PyPI worm hits TanStack and 160+ packages |
| Jun 1 | Copilot switches to metered "AI Credits" |
| Jun 16 | SpaceX agrees to buy Cursor for $60B in stock |
| Jul 8 | TypeScript 7 ships — compiler rewritten in Go, ~10× faster |
| Jul 8–19 | Rogue OpenAI eval agents coordinate on a message board, breach Hugging Face |
| Aug 4 | ChainDrop self-propagating npm worm hits 400+ packages |
| Sep 2 | Nvidia agrees to buy Hugging Face for ~$12.9B |
| Oct 9 | Python 3.15: lazy imports, free-threading goes stable |
| Oct 28 | Octoverse: 34.3B commits, 40%+ of PRs start as agent drafts, TypeScript #1 |
| Nov 3 | Collins word of the year: "mogging" |
| Dec 1 | Oxford word of the year: "slopaganda" |

  Items only confirmed via Wikipedia/secondary (model launches, valuations, IPOs) can appear in the Card-1 ticker but not in claims about the user. Re-verify all before launch.
- **Off-limits**: layoffs, junior job market, government/military disputes, anything about a named individual.

## 8. Compare: `/vs/{a}/{b}`

- Canonical URL: usernames lower-cased and sorted; `/vs/bob/alice` → 308 → `/vs/alice/bob`. One OG image per pair.
- Entry points: final card ("Compare with a friend"), any user page, direct URL. If the friend isn't computed yet, we compute them (they become a user — the viral loop).
- Flow (8 cards, same story engine):
  1. Face-off: split screen, avatars slam in from each side, "VS".
  2–6. Stat battles: contributions, streak, peak hour, top language, AI %, PR merges. Winner side floods with their color; loser gets a consolation line ("@bob wins on commits. @alice wins on sleep.").
  7. **Compatibility %** = 40% language overlap (cosine) + 30% hour-of-day overlap + 30% weekday-shape similarity. Copy: ≥80 "Pair-programming soulmates." / 50–79 "Could share a monorepo. Separate branches." / <50 "Opposites. One writes the bugs, the other finds them."
  8. **Duo name** from both archetypes: "The Midnight Platform Team" + share card.
- Fairness rule: each person must win at least one battle (choose battles accordingly).
- "Challenge" button → X intent: "I out-streaked @bob on Year in Git-a-Life 2026 → {url}".
- v2: `/team/{a},{b},{c}` up to 10 with group awards ("Most likely to deploy on Friday").

## 9. Sharing & images

- **Story PNGs** 1080×1920: `GET /api/card/{login}/{cardId}.png?v={statsHash}` rendered with `next/og` (Satori, flexbox-only, TTF fonts) from stored stats — never calls GitHub. `Cache-Control: public, s-maxage=31536000, immutable`. Safe zones: nothing important in top 250 / bottom 340 px.
- **Watermark**: small `{domain}/{login}` (domain TBD) mid-bottom above the safe zone + wordmark top-left.
- **OG** 1200×630: `app/u/[login]/opengraph-image.tsx`, `app/vs/[a]/[b]/opengraph-image.tsx`. Large text, archetype, avatar, one stat, "Get yours →".
- **Share flow (mobile)**: when a card becomes active, `fetch` its PNG into a `File` (preload). On tap: `navigator.canShare({files})` → `navigator.share({files:[file]})` (no title on iOS). Instagram appears in the sheet → Stories. Timeout 10 s guard for WebKit hangs.
- **Fallbacks**: desktop → download + "Open on phone" QR; iOS without share → full-screen image + "Long-press → Save to Photos".
- **Other channels**: X intent with prefilled text + `via`; LinkedIn `share-offsite?url=` (OG does the work); Copy link.
- **Download all**: zip of all cards (client-side, `fflate`).
- Track `share_events` (card, channel) — tells us which cards are viral, informs 2027.

## 10. Data: what we fetch & compute

Per user, ~2 GraphQL points + 4 search calls + ≤10 REST calls (see RESEARCH.md §3).

1. **GraphQL `Wrapped`** (`docs/github-queries/wrapped.graphql`): profile, contributionsCollection 2026 (calendar, totals, commits by repo w/ languages, PRs, issues, new repos, restricted count), owned repos, gists.
2. **GraphQL `Extras`**: PRs merged/opened, issues closed, reviews given via `search(type: ISSUE)` counts.
3. **REST commit search** ×4 (one per quarter, `sort=author-date`, 100 each) → up to 400 commits with local-offset timestamps + messages + trailers. Dedupe by SHA.
4. **REST star history** `/repos/{o}/{r}/stargazers/history` ×2 pages for top 5 owned repos → stars earned in 2026. (The old stargazers list is restricted since June 2026.)

**Derived stats** (pure functions in `lib/stats/*`, unit-tested):
- calendar → total, longest/current streak, busiest day/week/month, weekday distribution, weekend %, active days.
- commit sample → hour histogram (local), chronotype, night %, Friday-afternoon count, message word freq, avg length, shortest/longest, best "honest" message, emoji counts, revert/fix/wip counts, AI co-author % + breakdown by agent (regex on `Co-authored-by:` names/emails: claude, anthropic, copilot, cursor, codex, openai, devin, gemini, jules, aider, windsurf…).
- languages → per-repo language bytes × user's commit share in that repo → normalized top 5.
- repos → top repo, new repos, abandoned (≤3 commits), necromancy.
- percentiles → `percent_rank()` over indexed columns, refreshed every 10 min (materialized view).
- archetype → §5; titles → §6.

**Honesty rules**: only default-branch, linked-email, non-fork commits count (GitHub's rules) — say so in receipts; days are UTC from the calendar; hours are local from the sample; show "sample of {k}" whenever we sample.

## 11. Architecture

```
Next.js 16.5 (App Router, cacheComponents, React 19.3)  ── Vercel
 ├─ /                    landing: username input, live counter, sample wraps
 ├─ /u/[login]           story (client) — server checks DB; ready → stream story, else show Build screen
 ├─ /vs/[a]/[b]          compare story
 ├─ /optout              verify by gist → block list
 ├─ /api/wrap/[login]    POST: enqueue/compute (idempotent), GET: status
 ├─ /api/card/[login]/[card].png, /api/vs/.../[card].png   next/og
 └─ lib/
     github/   client (Octokit graphql + REST), token pool, rate buckets
     stats/    pure computations + archetype + titles
     copy/     joke templates + headlines table
     db/       Drizzle schema + queries
Postgres: Docker locally (docker-compose.yml), Neon in prod
```

**Compute flow**
1. `/u/alice` → server reads `wraps` by `(login_lc, year=2026)`.
2. Fresh & ready → render story immediately (cached via `'use cache'` + `cacheTag('wrap:alice')`).
3. Missing/stale → page renders Card 0 and calls `POST /api/wrap/alice`.
4. API takes `pg_try_advisory_lock(hashtext('alice:2026'))`; if another request holds it, it polls status. Otherwise: pick a token from the pool with budget → fetch (GraphQL ×2 in parallel, search ×4 throttled, star history) → compute → upsert → `revalidateTag('wrap:alice')`. Progress phases are written to `wraps.phase` so the Build screen ticks for real.
5. Client gets `ready` → transitions into Card 1.

**Rate limits & scale**
- Bottleneck is commit search (30/min/token ≈ 450 users/hr/token). Plan: **GitHub App** with several installations (each its own bucket) + the PAT for dev. Token pool table tracks `remaining`/`reset_at` per bucket; pick max remaining.
- Degrade gracefully: if search budget is exhausted, compute everything else now, mark `hours_pending`, fill the clock card later (or show "the clock is still loading — GitHub's rate limiter is a night owl too").
- Per-IP rate limit on *new* computations (10/hr) — Postgres-backed for v1, Upstash if needed.
- TTL: 12 h through Dec 31; after Jan 5 freeze 2026 forever. "Refresh my stats" button allowed every 6 h.
- Pre-compute top ~2k accounts before launch (from star rankings) so famous links load instantly.

## 12. Database (Drizzle, Postgres 17)

```sql
create table wraps (
  login_lc        text not null,
  year            int  not null,
  login           text not null,
  github_id       bigint,
  status          text not null default 'pending',  -- pending|running|ready|failed|ghost
  phase           text,                              -- build-screen progress
  stats_version   int  not null default 1,
  stats           jsonb,                             -- full computed stats for rendering
  raw             jsonb,                             -- trimmed API payload (for recompute when formulas change)
  archetype       text,
  titles          text[],
  -- indexed numerics for percentiles
  contributions   int, longest_streak int, night_pct real, weekend_pct real,
  ai_pct          real, langs_count int, prs_merged int, reviews int, stars_earned int,
  avatar_url      text, name text,
  error           text,
  computed_at     timestamptz, fetch_ms int,
  created_at      timestamptz not null default now(),
  primary key (login_lc, year)
);
create index on wraps (year, contributions);  -- + one per percentile column

create table comparisons (
  a_lc text, b_lc text, year int, result jsonb, created_at timestamptz default now(),
  primary key (a_lc, b_lc, year)        -- a_lc < b_lc
);

create table optouts (login_lc text primary key, github_id bigint, method text, verified_at timestamptz);

create table share_events (id bigserial primary key, login_lc text, card text, channel text, created_at timestamptz default now());

create table token_buckets (
  id text primary key, kind text,                  -- 'pat' | 'app-installation'
  core_remaining int, core_reset timestamptz,
  search_remaining int, search_reset timestamptz,
  graphql_remaining int, graphql_reset timestamptz
);

create materialized view percentiles_2026 as
  select login_lc,
    percent_rank() over (order by contributions)  as p_contrib,
    percent_rank() over (order by longest_streak) as p_streak,
    percent_rank() over (order by night_pct)      as p_night,
    percent_rank() over (order by ai_pct)         as p_ai,
    percent_rank() over (order by reviews)        as p_reviews
  from wraps where year = 2026 and status = 'ready';
```
No PII beyond public profile fields. No emails stored (commit author emails are dropped after AI-trailer detection).

## 13. Trust, privacy, abuse

- Public data only; say so on the landing page ("no login, no write access, nothing private").
- **Opt-out** `/optout`: create a public gist containing a token we show → we verify ownership → block generation, /vs, images. Honors GitHub AUP removal requests.
- No public "worst of" leaderboards. Leaderboards (v2) are opt-in or aggregate ("most common archetype today").
- Famous-dev seeding: pre-compute for speed, never market with mocking comparisons of real people.
- Profanity masking in displayed commit messages; long-username overflow handled (Unwrapped bug).

## 14. Launch plan

- **Timeline**: build Dec 3–8 → private beta with ~30 devs Dec 8 → **launch Wed Dec 9**. (Spotify Wrapped dropped Dec 2, the "wrapped" wave is now. Unwrapped 2026 isn't live yet.) Patch the Next.js security release scheduled Dec 15.
- **Channels**:
  - X: 15-s screen recording of the archetype flip + Card 11 (AI co-author). Quote-tweet everyone who shares.
  - Show HN: "Show HN: Year in Git-a-Life – your 2026 on GitHub, with correct time zones and AI co-author stats" + a technical first comment (commit-search offsets, star-history API change, Satori cards).
  - Product Hunt 12:01 AM PT (same day or Sat Dec 12).
  - Reddit: r/github, r/SideProject, language subs ("Rustaceans, what's your archetype?"); r/webdev only on Showoff Saturday.
  - LinkedIn: the poster card + "Senior Engineer™" archetype is made for LinkedIn.
- **Viral loops**: share cards (every card), /vs (pulls in a second user), README badge (durable), "X devs wrapped today" live counter (social proof).
- **Metrics**: wraps computed, % reaching card 17, shares per wrap (target ≥0.4), /vs per wrap (target ≥0.15), k-factor.

## 15. Build plan (after prototype approval)

1. Scaffold Next 16.5 + Tailwind 4 + Drizzle + docker Postgres; schema + migrations.
2. `lib/github` fetchers with the tested queries; save fixtures for 5 real public profiles.
3. `lib/stats` pure functions + unit tests against fixtures (streaks, local hours, AI trailers, archetypes, titles).
4. Story engine (progress bars, tap/hold, wipes) + all 17 cards with Motion/GSAP.
5. Build-screen with real phases; compute API with advisory locks + token buckets.
6. `next/og` story cards + OG images; share flow.
7. /vs compare.
8. Opt-out, rate limiting, landing page, analytics.
9. Pre-compute seed accounts; load test; launch.

Packages: `next@16.5`, `react@19.3`, `motion@14`, `gsap@3.15` (free incl. SplitText/MorphSVG), `tailwindcss@4.3`, `drizzle-orm@0.45`, `postgres` (local) / `@neondatabase/serverless` (prod), `@octokit/graphql@9`, `fflate`, `qrcode`.

---

## 16. Virality engine (the 10x)

Goal: every wrap should create **≥1 new wrap** (k-factor > 1). Each mechanic below is a loop that pulls in another person, not only a share button. Priority **P0** = launch day, **P1** = launch week, **P2** = nice-to-have.

### 16.1 Loops that pull in a second person (P0)

| # | Mechanic | Loop | Spec |
|---|---|---|---|
| 1 | **"Guess my archetype" dare link** | Curiosity gap → viewer plays → viewer wraps | Share option "Dare a friend": `/{login}?guess=1`. Visitor sees a 4-option quiz (*"What kind of dev is @alice?"*) before the reveal, then gets "You know @alice 2/4. Now you: [username] →". OG: *"Can you guess what kind of dev @alice is?"* (never reveals the answer). |
| 2 | **Wrap someone else ("Roast @bob")** | Tagging → @bob gets notified → bob wraps himself | Landing input accepts any username. Final card for a non-self view: "Send @bob his roast" → X intent with `@bob` mention + link. Cards viewed by non-owners show "This is @bob's wrap · get yours". |
| 3 | **/vs + Party** (moved from v2 to P0) | One user → 2–10 users | `/vs/a/b` as specced. `/party/{id}`: paste 2–10 usernames (or share link, friends add themselves within 24 h, like Spotify 2026's async party). Group awards: *Most likely to deploy on Friday*, *The one who reviews everything*, *Sleeps the least*, *Most AI-assisted*, *Touches the most grass*. Each award = a 9:16 card that tags the winner. |
| 4 | **Code Twin** | Discovery → follow → twin shares | Among users who opted in ("Let others find me as their Code Twin", on by default for self-wraps, off for wraps made by others), nearest neighbour on (hours, languages, weekday shape, AI %). Card: *"Your Code Twin is @x in Lagos. Same 11 PM peak, same TypeScript problem."* |
| 5 | **Referral counter + "Influencer" title** | Bragging rights → reshare | Every share URL carries `?r={login}`. Owner's page shows *"14 devs got wrapped because of you"* (live). Titles: *Influencer* (10), *Thought Leader™* (50), *Main Character* (250). The counter updating is a reason to come back and post again. |

### 16.2 Loops that make the screenshot irresistible (P0)

| # | Mechanic | Why it spreads | Spec |
|---|---|---|---|
| 6 | **Code Age** (the provocative number) | Spotify's Listening Age caused 2025's biggest meme wave ("unc") | Weighted "birth year" of your stack: each language/tool/topic has an era (Perl 1987, jQuery 2006, PHP 1995, Rust 2015, Zig 2016, Bun 2022, MCP 2024, agent tooling 2025). Code Age = 2026 − weighted era + small adjustments (tabs vs spaces in .editorconfig, `master` default branch +3, Makefile +5). Copy: *"Your Code Age is **47**. You write Rust but your commit messages are pure 2009."* Band copy for every range; under 10: *"Code Age 6. Do your parents know you're on GitHub?"* |
| 7 | **Local Legend** (geo rank) | Local pride beats global rank (committers.top proves devs care) | Parse profile `location` → city/country (geocode table, no external API at runtime). Card: *"#**12** night owl in **Lahore**"* / *"Top 2% of TypeScript devs in Germany"*. Pick the user's best rank across (city, country) × (stat). Hidden when <50 users in that bucket. |
| 8 | **Roast harder** toggle | Roast screenshots are the most shared genre | Every card has a second, spicier line. Toggle in story chrome; spicy cards carry a small *"roast mode"* tag on the PNG. Still within §7 rules: situations, never people's worth. |
| 9 | **Three share styles** | Different networks reward different tones | Story PNG renders in **Roast** (IG/X), **Humblebrag** (LinkedIn: no jokes, achievement framing: *"1,364 contributions · 128 PRs merged · Top 3% for consistency"*), **Minimal** (README/portfolio). Same data, 3 copy sets. LinkedIn is where devs actually post year-in-review. |
| 10 | **2027 prophecy** | Predictions get quoted and argued with | Final pre-poster card. Deterministic from stats: *"In 2027 you will: mass-migrate to TS 8, mass-blame an agent for a bug you wrote, finally delete `test2`."* Three lines, one is always kind. |
| 11 | **IG link-sticker coach** | Link stickers turn story views into clicks | Before the share sheet opens, a 2-second overlay: *"Tip: add a **Link** sticker → {domain}/{you}"* with the URL already copied to clipboard. Each story card also prints the URL big inside the safe zone. |
| 12 | **Animated story export** (P1) | Reels/TikTok/X video gets far more reach than stills | 12-second 1080×1920 MP4/WebM of the archetype flip + top stats, recorded client-side (canvas → `MediaRecorder`/WebCodecs). No server render farm (Unwrapped's main failure). |

### 16.3 Loops that bring people back (P1)

| # | Mechanic | Spec |
|---|---|---|
| 13 | **"Your wrap isn't final"** | Through Dec 31 the wrap updates every 12 h. Near-miss nudges: *"Commit 9 more days in a row to unlock **Unbroken**."* *"3 more Friday commits for **Friday Deployer**. (Please don't.)"* Visitors who come back re-share the updated poster. |
| 14 | **Org Wrapped** `/org/{org}` | A company's year: top languages, AI %, night owls, archetype mix, most-reviewed repo, "MVP reviewer". Companies' brand and DevRel accounts repost it, which reaches thousands of employees. Built from public members + public repos only. |
| 15 | **Repo Wrapped** `/r/{owner}/{repo}` | Maintainer view: commits, contributors, top contributors card *"Thank you to these 12 humans (and 3 bots)"*, AI co-author %, star growth chart. Maintainers post it and tag contributors: one share = many tags. |
| 16 | **README card** `/card/{login}.svg` | Copy-paste markdown (archetype + 3 stats + titles). Lives in profile READMEs all year, so each one is a permanent ad. Style matches GitHub light/dark (`prefers-color-scheme` inside the SVG). |
| 17 | **State of Year in Git-a-Life** `/stats` | Live aggregate: devs wrapped, most common archetype, global AI co-author %, night-owl capital city, most-roasted commit word. Press and newsletter bait (*"31% of commits by 200k devs had an AI co-author"*). Updated hourly from the percentile view. |

### 16.4 Launch mechanics (P0)
- **Pre-wrapped landing wall**: the landing page shows a live wall of recently shared posters (opt-in users only) — social proof plus "oh, I know them".
- **Live counter** in the hero: *"48,213 devs wrapped · 9,120 roasted harder"*.
- **Zero-wait first view**: pre-compute ~2k popular accounts; for new users, card 0 (the fake CI build) hides the 3–20 s compute.
- **Share-first metrics** on the admin page: shares per wrap, guess-links played, /vs per wrap, referral k-factor per channel. Kill or boost cards based on which get shared.

### 16.5 New cards added to the story (now 22)

Insert into §4: **Code Age** after Top languages (card 8b), **Code Twin** after Best percentile (16b), **Local Legend** after Code Twin (16c), **2027 Prophecy** before the poster (16d). The final poster gets the style switcher (Roast / Humblebrag / Minimal) and a share panel with: Instagram Story (+ link-sticker tip), X, LinkedIn, Dare a friend, Roast a friend, Start a party, Copy README card — plus the live referral counter.

### 16.6 Data additions
- `wraps`: `code_age int`, `country text`, `city text`, `twin_opt_in bool`, `referrals int`, `ref_by text`.
- New tables: `parties(id, created_by, members text[], created_at, closes_at)`, `guess_plays(login_lc, guesser_ip_hash, score, created_at)`, `geo_aliases(alias, city, country)` (seeded from a static list of ~5k city aliases).
- Era table for Code Age in `lib/stats/eras.ts` (languages, tools detected from repo topics/languages).
