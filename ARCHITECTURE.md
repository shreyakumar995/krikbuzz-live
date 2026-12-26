# Architecture

Krikbuzz Live is one Node process (Express API, WebSocket hub, ball simulator and AI workers) in front of Postgres, with a React client served by the same process.

## Diagram

```mermaid
flowchart LR
  subgraph Client["React client (mobile-first PWA)"]
    UI[Scoreboard, feed, predictions, leaderboard,<br/>chat, Ask, summaries]
    Hook["useMatchFeed<br/>keeps lastSeq, reconnects with ?since="]
    SW[Service worker<br/>offline scorecard]
  end

  subgraph Server["Node process (Express + ws)"]
    API[REST API<br/>auth, matches, predictions, chat, ask]
    Hub[WebSocket hub<br/>rooms per match, 5 s heartbeat]
    Sim[Ball simulator<br/>1 ball / 3 s, loops forever]
    Bus((In-process<br/>event bus))
    Com[Commentary worker]
    Sum[Innings summary worker]
    Score[Prediction scorer]
  end

  DB[(Postgres on Neon<br/>users, balls, predictions,<br/>chat, innings_summaries)]
  LLM[Groq LLM<br/>commentary, intent, moderation, summaries]

  UI -->|HTTP| API
  Hook <-->|WebSocket /ws?matchId&since| Hub
  SW -.caches public reads.- UI
  API --> DB
  Sim -->|1. save ball| DB
  Sim -->|2. announce| Bus
  Bus --> Hub
  Bus --> Com
  Bus -->|over_complete| Score
  Bus -->|innings_complete| Sum
  Com --> LLM
  Sum --> LLM
  Com -->|save line| DB
  Sum --> DB
  Com -->|commentary msg| Hub
  Sum -->|summary msg| Hub
  Score --> DB
  API -->|moderation, intent| LLM
```

## Data model

| Table | Key columns | Notes |
|---|---|---|
| `users` | id, email (unique), pw_hash, name, role | role is `fan` or `admin`, set by the server only |
| `matches` | id, name, status | one always-live match with id `demo` |
| `balls` | PK (match_id, seq); game, innings, over, ball_in_over, batter, bowler, runs, extra_type, extra_runs, is_wicket, is_legal, commentary | `seq` only ever increases and never resets across games; `is_legal` is false for wides and no-balls |
| `predictions` | user_id, match_id, game, innings, over, bucket, points, scored | unique index on (user_id, match_id, game, innings, over) |
| `chat` | id, match_id, user_id, text, created_at | blocked messages are never stored |
| `innings_summaries` | PK (match_id, game, innings); highlights (JSON) | created once per finished innings |

## How the important parts work

### Reconnecting fans get every missed ball
- Every ball is saved with an increasing `seq` before it is announced.
- The client remembers the last `seq` and connects to `/ws?matchId=demo&since=<seq>`.
- The server joins the socket to the match room and marks it as replaying, so live balls are buffered. It then replays `seq > since` from the database in order, flushes the buffer, and drops duplicates using a per-socket `lastSent`.
- Joining the room before the query closes the gap: a ball that arrives during the query is in the buffer, never lost.
- `seq` never resets when a new game starts, otherwise clients would ignore the new game.
- Dead connections that never fire a close event are caught by a 5 s server heartbeat and a 15 s silence watchdog on the client, plus the browser's online/offline events.

### Predictions
- The lock check and the insert are one SQL statement (insert only if no ball exists for that over), and a unique index enforces one prediction per fan per over.
- The simulator emits `over_complete`. The scorer sums that over's runs and awards 10 for the right bucket, 3 for a neighbouring bucket, 0 otherwise. On boot it scores any overs that finished while the server was down.

### AI never invents numbers
- **Commentary:** generated after the ball is saved and broadcast, so it never blocks the feed. The prompt contains only that ball's facts, and the output is rejected if it contains any number not in the ball data. If Groq is slow or down, a template line is used, so every ball gets a line.
- **Ask the match:** the LLM only classifies the question into one of 14 fixed intents (top scorer, top wicket taker, team score, run rate, wickets, boundaries, extras, player runs, player wickets, last ball, current batter, current bowler, current over, last wicket). The answer is computed by SQL in our code and phrased by our code. Anything else, or an unknown player, gets a refusal. The question is passed as data, so prompt injection cannot plant a number.
- **Innings summary:** facts are computed by SQL, the LLM rephrases them as three highlights, and any highlight containing a number that is not in the facts is rejected in favour of a template.

### Chat
- Order: auth, rate limit (5 messages per 10 s per user, in memory), validation (1 to 280 characters), moderation, save, broadcast.
- Moderation checks a blocklist first (fast and free), then asks the LLM. Abuse returns HTTP 422 and is not saved.

### Offline and alerts (bonus)
- The service worker uses network-first with a 4 s timeout for public scorecard data and cache-first for hashed build files. It never caches POSTs, login, WebSockets or per-user routes.
- Wicket alerts use the browser Notification API while the app is open. Voice "Ask the match" uses the browser's speech recognition and speech synthesis.

## Trade-offs

| Decision | Why | Cost |
|---|---|---|
| One process with an in-process event bus | Simple, and fan-out is well under 1 s | Cannot scale past one instance without Redis |
| Postgres on Neon, not Render's disk | Data survives redeploys, and the link must stay up until 31 Jan | Network latency and dropped connections (the simulator resyncs from the DB after any error) |
| Keep the last 30 games of balls | Bounded storage on the free tier | A client offline for more than about 3.5 hours cannot replay fully |
| LLM classifies, code answers | Answers can never contain invented stats | Only the supported intents can be answered |
| Moderation fails open if the LLM is down | Chat keeps working | Subtle abuse can pass during an outage; the blocklist still applies |
| Commentary is a separate message type | Balls are never delayed by the LLM | Commentary appears a moment after the ball |
| Offline data can be stale | The scorecard is readable without a network | The UI shows an offline banner so the user knows |

## What breaks first at 100,000 fans
1. **One Node process fanning out to 100k sockets.** Serialising once helps, but CPU and memory on one box become the limit. Fix: several instances behind a load balancer, with Redis pub/sub so each instance forwards balls to its own sockets (G1, not implemented).
2. **The scoreboard refetch.** Every client calls `/scoreboard` after every ball: 100k requests every 3 s. Fix: include the scoreboard in the ball message or compute it on the client.
3. **In-memory state** (chat rate limiter, event bus) is per instance. Fix: move both to Redis.
4. **Reconnect storm.** After a deploy, everyone reconnects and replays at once. Fix: jittered backoff on the client and a cap or cache on replay queries.
5. **The database is not the bottleneck**: one write every 3 seconds.

## Known limitations
- The simulator keeps one batter at the crease until a wicket (no non-striker or strike rotation).
- Wickets are credited to the bowler; run-outs are not modelled.
- "3 points for the next bucket" is read as either neighbouring bucket.
- Overs are zero-indexed in the data and shown one-indexed in the UI.
- Wicket alerts are in-page notifications, not server push. Voice recognition in Chrome sends audio to the browser vendor's service.
- Redis scale-out (G1) is not implemented.