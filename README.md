# Git a Life

**Your 2026 on GitHub, roasted with love.** A Spotify-Wrapped-style story of a developer's year, built from public GitHub data. No login, no signup: type a username and get the story.

- **22-card animated story**: contributions, busiest day, streaks, your real peak coding hour (from each commit's local time zone), weekend share, languages, code age, main-character repo, commit-message roasts, AI co-author share ("of course Claude did it"), PRs, Friday-after-3pm deploys, the 2027 prophecy
- **Dev archetype**: 16 archetypes from four axes (day/night, builder/maintainer, specialist/polyglot, solo/team), plus Ghost and Dark Matter
- **Titles** to unlock, a **Roast harder** toggle, and three poster styles (Roast / Humblebrag / Minimal)
- **Code twin**: your closest match by working hours, stack, weekdays and habits. Only shown at ≥85% similarity
- **Compare** any two devs at `/vs/a/b`, with battles, compatibility and a duo name
- **Sharing**: Instagram Story PNG (1080×1920), X image (1200×675) posted with your link, LinkedIn, copy link
- **Referrals**: every share link counts the devs it brings in; 10 unlocks *Influencer*
- **Opt out** at `/optout` by proving ownership with a public gist

Public data only. The token needs no scopes, and nothing is written to anyone's account.

## Stack

Next.js 16 (App Router, Cache Components), React 19, Tailwind 4, PostgreSQL via Drizzle, `next/og` for share images, Vitest.

Wraps are computed once per user and cached in Postgres (refreshed in the background after 12 h). A per-user advisory lock prevents duplicate work, and commit search is paced to GitHub's 30-requests-per-minute limit.

## Run locally

```bash
pnpm install
cp .env.example .env.local      # add a GitHub token (classic PAT, no scopes)
pnpm db:up                      # Postgres in Docker on :5433
pnpm db:migrate
pnpm dev                        # http://localhost:3000
```

Then open `http://localhost:3000/u/<github-username>`.

```bash
pnpm test        # unit tests
pnpm typecheck
pnpm lint
```

Several tokens can be comma-separated in `GITHUB_TOKEN`. They are pooled, which raises the commit-search rate limit.

## Deploy (Vercel + Neon)

1. Add the Neon integration in Vercel. It sets `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct).
2. Set `GITHUB_TOKEN`, `NEXT_PUBLIC_SITE_URL` (your domain) and `IP_SALT` in the Vercel project env.
3. Apply migrations once: `DATABASE_URL=<direct url> pnpm db:migrate`.

Queries go through the pooled URL with prepared statements off. The per-user advisory lock uses the direct URL, because session locks don't survive PgBouncer.

`pnpm db:sync-prod` copies wraps computed locally into production. It upserts, so it's safe to re-run, and newer rows win.

## Layout

| Path | What |
| --- | --- |
| `src/lib/github/fetch.ts` | GraphQL + REST fetching, token pool, rate-limit pacing |
| `src/lib/stats/` | stats, archetypes, titles, code age, twin matching |
| `src/lib/copy/` | all card copy, plus the 2026 headline jokes |
| `src/lib/wrap.ts` | compute/cache service, twin search, percentiles |
| `src/lib/og/render.tsx` | share images |
| `src/components/story/` | the story player, share sheet and build screen |
| `docs/DESIGN.md` | full product and design spec |
| `prototype/index.html` | the original standalone animated prototype |
