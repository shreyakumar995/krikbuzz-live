# Architecture

Krikbuzz Live is one Node process (Express API + WebSocket hub + ball simulator) in front of Postgres, with a React client served by the same process.

## Diagram

```mermaid
flowchart LR
  subgraph Client["React client (mobile-first)"]
    UI[Scoreboard, feed, predictions,<br/>leaderboard, chat, Ask]
    Hook["useMatchFeed<br/>keeps lastSeq, reconnects with ?since="]
  end

  subgraph Server["Node process (Express + ws)"]
    API[REST API<br/>auth, matches, predictions, chat, ask]
    Hub[WebSocket hub<br/>rooms per match]
    Sim[Ball simulator<br/>1 ball / 3 s, loops forever]
    Bus((In-process<br/>event bus))
    Com[Commentary worker]
    Score[Prediction scorer]
  end

  DB[(Postgres on Neon<br/>users, balls, predictions, chat)]
  LLM[Groq LLM<br/>commentary, intent, moderation]

  UI -->|HTTP| API
  Hook <-->|WebSocket /ws?matchId&since| Hub
  API --> DB
  Sim -->|1. save ball| DB
  Sim -->|2. announce| Bus
  Bus --> Hub
  Bus --> Com
  Bus -->|over_complete| Score
  Com --> LLM
  Com -->|save line| DB
  Com -->|commentary msg| Hub
  Score --> DB
  API -->|moderation, intent| LLM
```

## Data model

| Table | Key columns | Notes |
|---|---|---|
| `users` | id, email (unique), pw_hash, name, role | role is `fan` or `admin`, set by the server only |
| `matches` | id, name, status | one always-live match with id `demo` |
| `balls` | PK (match_id, seq); game, innings, over, ball_in_over, batter, bowler, runs, extra_type, extra_runs, is_wicket, is_legal, commentary | `seq` only ever increases; `is_legal` is false for wides and no-balls |
| `predictions` | user_id, match_id, game, innings, over, bucket, points, scored | unique index on (user_id, match_id, game, innings, over) |
| `chat` | id, match_id, user_id, text, created_at | blocked messages are never stored |

## How the important parts work

### Reconnecting fans get every missed ball
- Every ball is saved with an increasing `seq` before it is announced.
- The client remembers the last `seq` it saw and connects to `/ws?matchId=demo&since=<seq>`.
- The server first joins the socket to the match room and marks it as replaying, so live balls are buffered. It then replays `seq > since` from the database in order, then flushes the buffer. A per-socket `lastSent` check drops duplicates.
- Joining before querying is what closes the gap: a ball that arrives during the query is in the buffer, never lost.
- `seq` never resets when a new game starts, otherwise clients would ignore the new game.
- Dead connections that never fire a close event are caught by a 5 s server heartbeat and a 15 s silence watchdog on the client.

### Predictions
- The lock check and the insert are one SQL statement (insert only if no ball exists for that over), and a unique index enforces one prediction per fan per over.
- The simulator emits `over_complete`; the scorer sums that over's runs and awards 10 for the right bucket, 3 for a neighbouring bucket, 0 otherwise. On boot it scores any overs that finished while the server was down.

### AI never invents numbers
- **Commentary:** generated after the ball is saved and broadcast, so it never blocks the feed. The prompt contains only that ball's facts, and the output is rejected if it contains any number not in the ball data. If Groq is slow or down, a template line is used, so every ball gets a line.
- **Ask the match:** the LLM only classifies the question into a fixed intent. The answer is computed by SQL in our code and phrased by our code. Unsupported questions and unknown players get a refusal. The question is passed as data, so prompt injection cannot plant a number.

### Chat
- Order: auth, rate limit (5 messages per 10 s per user, in memory), validation, moderation, save, broadcast.
- Moderation checks a blocklist first (fast, free), then asks the LLM. Abuse returns HTTP 422 and is not saved.

## Trade-offs

| Decision | Why | Cost |
|---|---|---|
| One process with an in-process event bus | Simple, and fan-out is well under 1 s | Cannot scale past one instance without Redis |
| Postgres on Neon (not Render's disk) | Data survives redeploys; the link must stay up until 31 Jan | Network latency, and dropped connections (the simulator resyncs from the DB after any error) |
| Keep the last 30 games of balls | Bounded storage on the free tier | A client offline for more than about 3.5 hours cannot replay fully |
| LLM classifies, code answers | Answers can never contain invented stats | Only the supported intents can be answered |
| Moderation fails open if the LLM is down | Chat keeps working | Subtle abuse can pass during an LLM outage; the blocklist still applies |
| Commentary is a separate message type | Balls are never delayed by the LLM | Commentary appears a moment after the ball |
Service worker, network-first for scorecard data with a 4 s timeout, cache-first for hashed assets, and never caches POSTs or per-user routes. The trade-off is that offline data can be stale, so the UI says so.

## What breaks first at 100,000 fans
1. **One Node process fanning out to 100k sockets.** Serialising once helps, but CPU and memory on one box become the limit. Fix: several instances behind a load balancer, with Redis pub/sub so each instance forwards balls to its own sockets (this is G1; it is not implemented here).
2. **The scoreboard refetch.** Every client calls `/scoreboard` after every ball: 100k requests every 3 s. Fix: include the scoreboard in the ball message or compute it on the client.
3. **In-memory state** (chat rate limiter, event bus) is per instance. Fix: move both to Redis.
4. **Reconnect storm.** After a deploy, everyone reconnects and replays at once. Fix: jittered backoff on the client and a cap or cache on replay queries.
5. **The database is not the bottleneck**: one write every 3 seconds.

## Known limitations
- Wickets are credited to the bowler; run-outs are not modelled.
- "3 points for the next bucket" is read as either neighbouring bucket.
- Overs are zero-indexed internally and shown one-indexed in the UI.
- The Redis scale-out (G1) is not implemented.
The simulator keeps one batter at the crease until a wicket (no non-striker or strike rotation).