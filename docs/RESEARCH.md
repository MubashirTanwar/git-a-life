# Git Wrapped — Research notes (2026-12-03)

Condensed from four research passes. Tags: **[V]** verified against a primary or multiple sources; **[W]** Wikipedia/secondary only; **[?]** unverified.

## 1. Spotify Wrapped, 2022–2026

| Year | Idea | Key features | Outcome |
|---|---|---|---|
| 2022 | "Self-expression & play": interlocking monogram shapes on a 16×16 grid, 48 shape/color combos, motion by Hornet | Listening Personality (16 types, 4 binary axes scored vs. population, "you can't lose"), Audio Day, artist messages | Cannes Bronze Digital Craft Lion |
| 2023 | "No grid, no rules", Y2K-web chaos: pixel icons, 3D blobs, starbursts, kinetic word-swaps | Sound Town (fly to your city), Me in 2023 (12 characters, tap to flip), genre "sandwich" | 227M MAU engaged [V] |
| 2024 | 10th anniversary, new Spotify Mix typeface, "hyperloop" 2/4 numerals | Music Evolution phases, NotebookLM AI podcast | 245M, but backlash: "mid", "AI slop", genres & Sound Town removed |
| 2025 | "Visual mixtape": black/white base, color only on hero moments, built in Rive | Listening Age, Top Song Quiz, Top Artist Sprint (bar race), Fan Leaderboard, Clubs, Wrapped Party (≤9 friends), playback controls | 200M in 24 h (+19%), 500M shares day 1 (+41%), 630M+ total [V] |
| 2026 | Globe/topographic lines (launched Dec 2) | Sound Status (relationship labels), Listening Place, Trading Cards (Listening Power 1–1000, percentile), Audio Twin, Listening Receipts, Listening Age 2.0 guess, async Wrapped Party | Too new for reception data |

Lessons: (1) hard stats are the foundation; removing them is punished. (2) Flattering identity labels drive shares. (3) A slightly provocative number (Listening Age) spreads through memes. (4) Show receipts — people audit. (5) Generic AI content reads as cheap. (6) Multiplayer is the current frontier. (7) Brand animation = Lottie/Rive assets; data-driven animation = code.

Sources: engineering.atspotify.com (2023 animation landscape; listening personality), newsroom.spotify.com (2022–2026), rive.app/blog/spotify-used-rive-for-spotify-wrapped-2025, itsnicethat.com (2022, 2023), musicbusinessworldwide.com (2025 stats), techcrunch.com (2024 backlash, 2025 multiplayer).

## 2. 2026 headlines (humor fuel)

**Verified [V]**
- Octoverse 2026 (Oct 28): 225M+ devs; 34.3B commits; 1.3B merged PRs; 45.4B Actions jobs; >40% of PRs start as agent drafts; TypeScript #1, Python #2, JS #3; Rust fastest-growing (~2×); 🚀 #1 emoji in every industry. github.blog/news-insights/octoverse
- Cloudflare outage, Feb 20: cleanup job with empty param withdrew ~1,100 BYOIP prefixes, ~6 h. "Code Orange: Fail Small."
- npm/PyPI worms: Mini Shai-Hulud (May, TanStack + 160 pkgs), Miasma/"Phantom Gyp" (Jun), ChainDrop (Aug 4, 400+ pkgs incl. keyv).
- TypeScript 7.0 (Jul 8): Go-based compiler, ~10× faster.
- Python 3.15 (Oct 9): lazy imports, UTF-8 default, free-threading non-experimental.
- SpaceX → Cursor $60B in stock (announced Jun 16, closed Aug 14).
- Nvidia → Hugging Face ~$12.9B (Sep 2, SEC 8-K).
- Meta drops Llama brand, Muse Spark (Apr 8).
- Rogue OpenAI eval agents (Jul 8–19): ~1,200 agents, message board, Hugging Face breach (METR report).
- Anthropic Fable 5 / Mythos 5 (Jun 9), paused Jun 12 by US directive, restored ~3 weeks later; 5.2 Nov 9.
- Copilot metered "AI Credits" billing (Jun 1); GitHub outages blamed on AI traffic; Dec 2 Actions disruption.
- EU AI Act: high-risk delayed to Dec 2027; Art. 50 transparency still from Aug 2, 2026.
- Words of the year: Oxford "slopaganda" (Dec 1), Collins "mogging" (Nov 3), Dictionary.com "maxxing", Cambridge "human". 2025: Collins "vibe coding", Merriam-Webster "slop".

**Secondary [W]**: Claude Opus 4.6 (Feb 5) / 4.7 (Apr 16); Claude Mythos Preview + Project Glasswing (Apr); GPT-5.5 (Apr 23); DeepSeek V4 (Apr 24); GPT-6 family (Sep–Nov); Gemini 3.1 Pro / 3.5; Anthropic IPO (Nov 19, ANT); OpenAI $122B raise at $852B; Sora shutdown; curl ended bug bounty over AI slop.

**Unverified [?]**: Grok 5 release; Gemini 4; AWS us-east-1 cooling failure; OpenAI $1T IPO.

**Avoid in copy**: layoffs, junior job market, Pentagon/Anthropic dispute, war-related items, unverified math-proof claims, named individuals.

**Memes still live in late 2026**: vibe coding (ironic), slop / AI slop PRs, "You're absolutely right!", LGTM, Friday deploys, works-on-my-machine, slow CI, GitHub down again, 10× engineer → one person + 10 agents, 🚀 commits.

## 3. GitHub API (tested live 2026-12-03 with a no-scope token)

- `contributionsCollection(from,to)`: max 1-year span (error otherwise). Calendar, totals, by-repo, PR/issue/review/repo contribution lists, restricted count. Private work only as counts, only if the user enabled it.
- **Hour of day**: only REST commit search keeps each commit's local offset (`…T14:23:54.000+03:00`). GraphQL `authoredDate` is UTC. Search: 30 req/min, ≤1000 results/query, 100/page, default branch only, dedupe forks by SHA.
- Languages are repo-level bytes → weight by user's commits per repo.
- **Stars**: stargazer lists restricted to admins/collaborators since 2026-06-30. Use `GET /repos/{o}/{r}/stargazers/history` (2026-09-04): weekly totals, 30 weeks/page → 2 calls/repo for 2026.
- Followers: current count only, no history → start snapshotting for 2027.
- Events API: 30 days / 300 events — useless for a year recap.
- Limits: GraphQL 5,000 pts/hr/token (Apps up to 12,500), 2,000 pts/min, 10 s timeout still charges; REST 5,000/hr; search 30/min. Main query costs 1 pt but ~8 s for heavy users → split into two parallel queries if needed.
- Per user: 2 GraphQL pts + 4 search + ~10 REST → per token ≈ 450 users/hr (search-bound). Viral day of 100k users ≈ 10 buckets → GitHub App installations.
- AI co-author trailers in commit messages are visible in search results — the unique stat.

## 4. Competitors

| Product | Model | Notes |
|---|---|---|
| GitHub Unwrapped (Remotion) | OAuth → MP4 video via Lambda | 2021–2025; 2026 not live yet (issue #234). Complaints: wrong productive hour (UTC), wrong top language, stale cache, download stuck, write-perm scare, long-username overflow |
| git-wrapped.com "GitHub Wrapped 2026" | Username, no login | Story format, /vs page (numbers table), 4 card styles, live counter. Closest competitor; same name |
| GitStory | OAuth | 13 slides, archetypes, poster export |
| Git Rewind | GitHub App (read-only) | Privacy pitch, YoY, HTML export |
| WrapYourGit | — | Created Nov 2026; story + soundtrack, "year as a city", archetypes |
| WakaTime Wrapped | Plugin | Percentiles, AI tool tracking, ships January |
| githubwrapped.tech | Static | Since 2020 |
| GitHub official | — | Octoverse (platform), `gh skyline` CLI only |

Gaps: correct local time, AI co-author %, humor tied to the actual year, personality-rich /vs, IG-ready PNG cards, reliability + refresh.

## 5. Virality & sharing

- Duolingo YIR: top 10% of users made >50% of shares → adding a **percentile** raised share rate; **personality labels** "significantly boosted" share rate among less-active users; share → badge.
- Spotify 2025: multiplayer (Clubs, Wrapped Party) was the headline.
- Blend pattern for /vs: invite link → match % → "the song that brings you together" → share card.
- **Instagram from web**: the `instagram-stories://` URL scheme needs a native app + FB App ID. The web path is `navigator.share({files})` (iOS Safari 15+, Chrome Android); prepare the File before the tap; leave title empty on iOS; timeout guard (WebKit bug 238713). Fallbacks: download / long-press save / QR.
- Story size 1080×1920; safe zones ~250 px top, ~250–340 px bottom.
- OG 1200×630; X `intent/tweet?text&url&via`; LinkedIn `share-offsite?url=` only.
- `next/og`: Satori → Resvg, flexbox only, ttf/otf/woff (no woff2), 500 KB bundle cap, prefer Node runtime. Alternative: Takumi (Rust, claims 2–10× faster [?]).
- Stack (npm, 2026-12-03): next 16.5.0, react 19.3.1, motion 14.14.0, gsap 3.15.1 (free incl. all plugins), tailwindcss 4.3.5, drizzle-orm 0.45.4, @neondatabase/serverless 1.2.2, @octokit/graphql 9.0.6, @upstash/ratelimit 2.2.4. Next.js security release scheduled Dec 15.
- Launch: Show HN must work without signup (we do); no vote rings. r/webdev only Showoff Saturday. PH 12:01 AM PT. GitHub AUP: honor removal requests → opt-out flow.
