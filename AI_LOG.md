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
| 6 (26 Dec) | Claude | Generated the AI innings summary (G2) with a number guard on the highlights, and the first draft of the PWA (manifest, service worker, offline banner, icon generator script) | Debugged why the summary card did not appear (traced the event chain from the simulator to the API to the UI), created the fan test account and checked the 403 and 200 admin-only behaviour on the live link, filled in the README login table |
| 6 (26 Dec) | Claude | Generated the AI innings summary (G2) with a number guard, and the first PWA draft (manifest, service worker, offline banner, icon script) | Traced why the summary card did not appear (event chain from simulator to API to UI), created the test fan account and verified the 403 and 200 admin-only behaviour on the live link |
| 7 (27 Dec) | Claude | Drafted wicket alerts, voice "Ask the match", four extra Ask intents (current batter, bowler, over, last wicket), and the final documents | Fixed the icon script module error, tested notifications and voice in Chrome, found and reported that "who is batting now" was refused, fixed the in-page navigation anchors, ran the final live-link checks, rehearsed the walkthrough answers |
## What I wrote or reworked myself
- Auth routes and role middleware, and the decision that the role never comes from the request body
- The reconnect protocol (last `seq`, join room, replay, buffer, dedupe) and the client hook around it
- Debugging of every error listed above

## What AI generated that I reviewed and can explain
- Prediction locking in one SQL statement plus a unique index
- The intent-then-SQL design for "Ask the match", and the number guard on commentary and summaries
- The service worker caching strategy