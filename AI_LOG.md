# AI usage log

| Day | Tool | What AI did | What I did myself |
|-----|------|-------------|-------------------|
| 1 (21-22 Dec) | Claude, Cursor | Suggested architecture, generated Express and Postgres scaffolding and the auth skeleton | Set up repo, database and deploy; tested all auth cases manually; debugged env and PowerShell issues |
| 2 (22-23 Dec) | Claude generated the simulator and the matches routes; I tested seq continuity and the scoreboard
I tested reconnect replay with a gap/order checker and a 50-client fan-out test, and fixed the join-before-query race.
|Day 3: Claude generated the predictions module; I tested locking, duplicates and scoring by hand.
Claude generated chat, rate limit and moderation; I tested the 422, 429, and WebSocket delivery with a script.
Claude designed the intent-then-SQL approach and generated commentary and ask; I tested grounding with an independent calculation and a prompt-injection attempt.
