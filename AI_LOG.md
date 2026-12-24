# AI usage log

| Day | Tool | What AI did | What I did myself |
|-----|------|-------------|-------------------|
| 1 (21-22 Dec) | Claude, Cursor | Suggested architecture, generated Express and Postgres scaffolding and the auth skeleton | Set up repo, database and deploy; tested all auth cases manually; debugged env and PowerShell issues |
| 2 (22-23 Dec) | Claude, Cursor |Claude generated the simulator and the matches routes| I tested seq continuity and the scoreboard I tested reconnect replay with a gap/order checker and a 50-client fan-out test, and fixed the join-before-query race.|
|Day 3|Claude, Cursor |Claude generated the predictions module| I tested locking, duplicates and scoring by hand.
|Day 3|Claude, Cursor |Claude generated chat, rate limit and moderation| I tested the 422, 429, and WebSocket delivery with a script.
|Day 3|Claude, Cursor |Claude designed the intent-then-SQL approach and generated commentary and ask| I tested grounding with an independent calculation and a prompt-injection attempt.
|Day 4: (24 Dec) | Claude, Cursor | Generated the React client: live feed hook, auth, predictions panel and leaderboard components, heartbeat and stale-connection detection | Created the Vite app, fixed the Render build and Node version, tested login persistence, prediction locking, scoring and offline recovery in the browser |
|Day 4: (24 Dec) | Claude, Cursor | Generated the chat panel and Ask-the-match panel components, and the AI-check and chat-check test scripts | Wired the panels into App.jsx, tested realtime chat across two browser windows, the 429 rate limit, the 422 moderation block and chat history after refresh, and checked that Ask the match refuses questions it cannot answer from the data |
|Day 5: (25 Dec) | Claude, Cursor |Claude suggested the error boundary and aria fixes | I ran Lighthouse and the keyboard-only test and fixed contrast issues.
|Day 5: (25 Dec) | Claude, Cursor | Claude wrote the unit and contract tests and found the false-positive bug in the moderation squash check | I ran them locally and on the live link|