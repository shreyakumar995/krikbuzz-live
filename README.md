# Krikbuzz Live

A real-time cricket match centre: live scoreboard, ball-by-ball feed with AI commentary, over predictions with a leaderboard, fan chat with AI moderation, "Ask the match", and AI innings summaries. Built solo for the Round 2 challenge.

**Live link:** https://krikbuzz-live-5e0c.onrender.com
**Architecture:** see [ARCHITECTURE.md](./ARCHITECTURE.md) | **AI usage log:** [AI_LOG.md](./AI_LOG.md)

> The demo match (`demo`) is always live: one ball every 3 seconds, 10-over innings, looping forever. The first load can take up to a minute if the free host was asleep.

## Test logins

| Role | Email | Password |
|------|-------|----------|
| Fan | <fan email> | <fan password> |
| Admin | <admin email> | <admin password> |

(Throwaway demo accounts. You can also sign up as a new fan.)

## Stack
React (Vite) client, Node + Express API, `ws` WebSocket hub, Postgres (Neon), Groq (Llama) for commentary, moderation, intent detection and summaries. Deployed on Render.

## Run locally
```bash
git clone https://github.com/shreyakumar995/krikbuzz-live.git
cd krikbuzz-live
cd server && npm install && cp .env.example .env   # fill in the values
npm run dev                                        # API + WebSocket on :3000
# in another terminal
cd client && npm install && npm run dev            # UI on :5173 (proxies /api and /ws)
```

## Environment variables (`server/.env.example`)
| Name | Purpose |
|------|---------|
| `DATABASE_URL` | Postgres connection string |
| `JWT_SECRET` | Signs login tokens |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin account created on startup |
| `GROQ_API_KEY` | AI features (the app falls back to templates and keyword rules without it) |
| `OVERS_PER_INNINGS`, `BALL_INTERVAL_MS`, `GAME_BREAK_MS` | Optional simulator speed settings for testing |

## Tests
```bash
cd server
npm test                  # unit tests (scoring, buckets, run rate, AI guards, moderation)
npm run test:contract     # API contract tests against BASE_URL (default http://localhost:3000)
node scripts/ws-test.js "wss://<host>/ws?matchId=demo"   # 50 clients, every ball to every client
node scripts/replay-check.js <since> wss://<host>        # reconnect replay: no gaps, in order
```

## API contract
`GET /api/health` | `POST /api/auth/signup`, `/login` | `GET /api/matches` | `GET /api/matches/:id/balls?since=` | `WS /ws?matchId=&since=` | `POST /api/matches/:id/predictions` | `GET /api/matches/:id/leaderboard` | `POST /api/matches/:id/chat` | `POST /api/matches/:id/ask` | `POST /api/matches/:id/simulate` (admin only). Extras: `/scoreboard`, `/summaries`, `/predictions/mine`, `GET /chat`.

## Feature status
| ID | Feature | Status |
|----|---------|--------|
| M1 | Auth and roles (fan/admin enforced on the server) | Done |
| M2 | Sequenced balls, correct scoreboard (legal balls only) | Done |
| M3 | WebSocket fan-out and reconnect replay | Done |
| M4 | Predictions, locking, scoring, leaderboard | Done |
| M5 | Fan chat, rate limit (5 per 10 s), AI moderation (422) | Done |
| M6 | AI commentary per ball, grounded "Ask the match" | Done |
| M7 | Responsive UI, loading/empty/error states, keyboard and screen-reader basics | Done |
| G1 | Redis pub/sub across 2 instances | Not done |
| G2 | AI innings summary | Done |
| Bonus | PWA offline scorecard, wicket notifications, voice ask | Done, it caches only public read-only data |

## Assumptions
- "3 points for the next bucket" means a neighbouring bucket (0-5 and 6-10, or 6-10 and 11+).
- Overs are zero-indexed in the data and shown one-indexed in the UI.
- Wickets are credited to the bowler; run-outs are not modelled.
- Answers from "Ask the match" cover the current game unless an innings is named.
- The rate limiter and event bus are in memory, so they work per instance.

## AI usage
I used Claude and Cursor for scaffolding and drafting, and wrote, tested and debugged the core logic myself. The per-session log is in [AI_LOG.md](./AI_LOG.md).