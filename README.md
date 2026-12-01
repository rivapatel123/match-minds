# Match Minds

A word-association party game for 3–8 players. Each round everyone fills in
the blank on a word prompt (e.g. `FIRE ___`), trying to land on the same word
as someone else at the table — without picking something so obvious that
*everyone* writes it.

One player hosts (gets a 4-letter game code), everyone else joins from their
own phone with that code and a name.

## Scoring

- Match with exactly one other player: **5 points** (the max).
- Match with more people than that: fewer points each — down 1 per extra
  person in the group.
- Match with nobody: **0 points**.
- If your word is so obvious that everyone (or everyone-but-one) picked it,
  that whole group scores **0** instead — except a 2-person match always
  scores the full 5, even in a 3-player game where that technically *is*
  "everyone but one." Matching one other person is the explicit ideal outcome
  in the rules, so it's never zeroed out. See the comment in
  [`lib/scoring.ts`](lib/scoring.ts) if you want the stricter reading instead.

The host picks before the game starts whether it ends after a fixed number of
rounds, or whenever someone crosses a target score.

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:3000. The app works out of the box with no setup:
without `UPSTASH_REDIS_REST_URL`/`PUSHER_*` env vars it falls back to an
in-memory store and plain polling (every ~4s) instead of instant push
updates. That's fine for trying it out on one machine, but **not** fine for
a real deploy — see below.

## Setting up for a real deploy

Two free third-party services are needed so the game works across Vercel's
serverless functions (which don't share memory) and so updates feel instant:

1. **Upstash Redis** (stores game state) — go to
   https://console.upstash.com, create a free database, and copy the
   "REST URL" and "REST Token" from its dashboard.
2. **Pusher Channels** (pushes live updates to players) — go to
   https://dashboard.pusher.com, create a free app, and copy the App ID,
   Key, Secret, and Cluster from its "App Keys" page.

Copy `.env.local.example` to `.env.local` and fill in the values from both.
Restart `npm run dev` afterwards — you should see realtime updates (no more
few-second delay) and the "Pusher env vars not set" console warning should
be gone.

## Deploying to Vercel

1. Push this project to a GitHub repo.
2. In Vercel, "Add New Project" → import that repo (it auto-detects Next.js).
3. Before the first deploy (or in Project Settings → Environment Variables
   afterwards), add the same variables from `.env.local`:
   `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `PUSHER_APP_ID`,
   `PUSHER_KEY`, `PUSHER_SECRET`, `PUSHER_CLUSTER`, `NEXT_PUBLIC_PUSHER_KEY`,
   `NEXT_PUBLIC_PUSHER_CLUSTER`.
4. Deploy. Share the URL — whoever hosts opens it and taps "Host a Game" to
   get a code everyone else types into "Join a Game".

## How it's built

- Next.js (App Router) + TypeScript + Tailwind.
- Game state lives in Redis (`lib/store.ts`), one game per 4-letter code.
- Pusher pushes `player-joined` / `round-started` / `player-answered` /
  `round-revealed` events; clients also poll `/api/games/[code]/state` every
  4s as a resync safety net, so a missed push event never leaves anyone stuck.
- The host's own browser tab drives round timing: it watches the clock and
  answer count and calls the reveal/next-round endpoints. If the host closes
  their tab mid-game, the game pauses until they come back.
- `lib/deck.ts` has ~190 original word prompts (not copied from any
  commercial game).
