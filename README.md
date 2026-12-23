# Krikbuzz Live

Real-time cricket match centre with AI commentary, predictions, fan chat and "Ask the match".

**Live link:** https://krikbuzz-live-5e0c.onrender.com/

## Setup

```bash
git clone https://github.com/shreyakumar995/krikbuzz-live.git
cd krikbuzz-live/server
npm install
cp .env.example .env   # fill in the values
npm run dev
```

## Test logins

| Role | Email | Password |
|------|-------|----------|
| Fan | fan@krikbuzz.test | (set when you create it) |
| Admin | (your ADMIN_EMAIL) | (your ADMIN_PASSWORD) |

## Feature status

| ID | Feature | Status |
|----|---------|--------|
| M1 | Auth and roles | Done |
| M2 | Live feed and scoreboard | Done |
| M3 | Realtime and reconnect replay | Done |
| M4 | Predictions and leaderboard | Done |overs are 0-indexed, and "3 points for the adjacent bucket" is how I read the rule.
| M5 | Fan chat with rate limit and moderation | Done |
| M6 | AI commentary and Ask the match | Done |wickets are credited to the bowler (run-outs aren't modelled), batter runs exclude extras, answers cover the current game unless an innings is mentioned.
| M7 | Product quality (UI, states, a11y) | Not started |
| G1 | Redis pub/sub, 2 instances | Not started |
| G2 | AI innings summary | Not started |

## AI usage log

See [AI_LOG.md](./AI_LOG.md).