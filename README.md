# BEAT GPT

Do you know humanity better than a consensus of AIs?

BEAT GPT asks a question, puts it to a consensus of frontier AI models, and
challenges you to guess how they ranked the answers before you see the
result. This is a from-scratch rebuild of the original static drag-and-drop
prototype: same core scoring mechanic, now backed by a real full-stack app.

## What changed from v1

- **Multi-model AI consensus** instead of one frozen, hand-copied ChatGPT
  answer set. The server can poll Claude, GPT, and Gemini in parallel and
  combine their rankings via Borda count — the "consensus" in the game's
  premise is now literal. No API keys configured? The app falls back to a
  deterministic demo ranking so it's still fully playable.
- **80 seeded questions across 17 categories** (up from ~35, uncategorized),
  plus an admin endpoint that generates and ranks brand-new questions on
  demand via AI — the real scaling mechanism, since hand-authoring questions
  doesn't scale but AI generation does.
- **Accounts, streaks, an all-time leaderboard, and a Wordle-style daily
  challenge** (same question for everyone, once a day) — all backed by a
  real database, replacing the old no-persistence single-session game.
- **React + TypeScript + Vite** frontend, **Express + TypeScript + SQLite**
  backend, server-authoritative scoring (the client never sees answer ranks
  until it submits, so it can't cheat).

## Architecture

```
beatGPT/
├── server/         Express + TypeScript API, SQLite database
│   ├── src/ai/          AI provider adapters (Anthropic/OpenAI/Gemini) + consensus aggregation
│   ├── src/data/        Seed question bank (80 questions, 17 categories)
│   ├── src/db/          Schema + seed script
│   ├── src/routes/      auth, questions, game, leaderboard, daily, admin
│   └── src/scoring.ts   Server-authoritative scoring rules
└── web/             React + TypeScript + Vite frontend
    └── src/
        ├── api/          Typed fetch client
        ├── components/   Header, GameBoard (the click-to-place tile game)
        ├── pages/        Home, Play, Daily, Leaderboard, Auth, HowToPlay, Scoring
        └── state/        Auth context (JWT in localStorage)
```

## Running it locally

Requires Node 20+.

```bash
npm install                 # installs both workspaces
cp server/.env.example server/.env
cp web/.env.example web/.env
npm run seed                # seeds the SQLite question bank
npm run dev:server          # http://localhost:4000
npm run dev:web             # http://localhost:5173 (in another terminal)
```

Without any AI API keys set, the server runs in **demo consensus mode**: a
deterministic shuffle stands in for a live model ranking so the whole game
loop works out of the box. Add any of `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`,
or `GEMINI_API_KEY` to `server/.env` to make the *new-question generation*
path (`POST /api/admin/generate-question`, guarded by `ADMIN_KEY`) produce
real AI-ranked questions — the existing seeded questions already carry
real rankings from the original game and don't need an API key to serve.

## Scoring, unchanged from v1

Each round, the AI consensus answer becomes gold (rank 1) and the next
three become silver (ranks 2-4):

- Gold answer as your **Champion**: 12 points.
- Silver answer as Champion, or as a **Runner-Up**: 5 points each.
- A perfect round (gold Champion + all three silvers as Runners-Up): a flat
  **33 points** — a 6-point bonus over the usual 27.

Three perfect rounds in a row is exactly 99 points — the fastest way to
truly beat the consensus.

## Deploying

The frontend (`web`) builds to static assets (`npm run build --workspace
web`) deployable anywhere static hosting is available (Vercel, Netlify,
GitHub Pages). The backend (`server`) is a standard Node/Express process
(`npm run build --workspace server && npm start --workspace server`);
point `VITE_API_BASE_URL` at wherever it's hosted if it isn't same-origin.
SQLite is file-based and fine for small/medium traffic; swap
`server/src/db/index.ts` for a hosted Postgres (e.g. Supabase, Neon) if you
outgrow it.
