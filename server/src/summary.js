const router = require('express').Router();
const { pool } = require('./db');
const { bus } = require('./simulator');
const { groqChat } = require('./ai');
const { broadcast } = require('./hub');
const { legalOvers, runRate } = require('./logic');

async function gatherFacts(matchId, game, innings) {
  const P = [matchId, game, innings];
  const W = 'match_id=$1 AND game=$2 AND innings=$3';
  const tot = (await pool.query(
    `SELECT COALESCE(SUM(runs + extra_runs),0)::int AS runs,
            COUNT(*) FILTER (WHERE is_wicket)::int AS wk,
            COUNT(*) FILTER (WHERE is_legal)::int AS legal,
            COUNT(*) FILTER (WHERE runs=4)::int AS fours,
            COUNT(*) FILTER (WHERE runs=6)::int AS sixes
     FROM balls WHERE ${W}`, P)).rows[0];
  const bat = (await pool.query(
    `SELECT batter, SUM(runs)::int AS runs, COUNT(*) FILTER (WHERE is_legal)::int AS balls
     FROM balls WHERE ${W} GROUP BY batter ORDER BY runs DESC, batter ASC LIMIT 1`, P)).rows[0];
  const ov = (await pool.query(
    `SELECT over, SUM(runs + extra_runs)::int AS runs
     FROM balls WHERE ${W} GROUP BY over ORDER BY runs DESC, over ASC LIMIT 1`, P)).rows[0];
  const bowl = (await pool.query(
    `SELECT bowler, COUNT(*) FILTER (WHERE is_wicket)::int AS w
     FROM balls WHERE ${W} GROUP BY bowler ORDER BY w DESC, bowler ASC LIMIT 1`, P)).rows[0];

  return {
    innings,
    runs: tot.runs,
    wickets: tot.wk,
    overs: legalOvers(tot.legal),
    runRate: runRate(tot.runs, tot.legal),
    fours: tot.fours,
    sixes: tot.sixes,
    topScorer: bat ? { name: bat.batter, runs: bat.runs, balls: bat.balls } : null,
    bestOver: ov ? { over: ov.over + 1, runs: ov.runs } : null,
    topBowler: bowl && bowl.w > 0 ? { name: bowl.bowler, wickets: bowl.w } : null,
  };
}

function templateHighlights(f) {
  const h = [`Innings ${f.innings} ended on ${f.runs}/${f.wickets} in ${f.overs} overs, a run rate of ${f.runRate}.`];
  if (f.topScorer) h.push(`${f.topScorer.name} top-scored with ${f.topScorer.runs} off ${f.topScorer.balls} balls.`);
  h.push(f.bestOver
    ? `Over ${f.bestOver.over} was the most productive with ${f.bestOver.runs} runs. The innings had ${f.fours} fours and ${f.sixes} sixes.`
    : `The innings had ${f.fours} fours and ${f.sixes} sixes.`);
  return h.slice(0, 3);
}

const SYSTEM = `You write exactly 3 short highlights of a finished cricket innings, each at most 20 words.
Use ONLY the facts in the JSON. Copy numbers exactly as given. Do not add any other statistic, record, comparison or player.
Reply with JSON only: {"highlights": ["...", "...", "..."]}`;

async function makeHighlights(f) {
  const allowed = new Set(JSON.stringify(f).match(/\d+/g) || []);
  try {
    const out = await groqChat(
      [{ role: 'system', content: SYSTEM }, { role: 'user', content: JSON.stringify(f) }],
      { json: true, maxTokens: 250, timeoutMs: 6000, temperature: 0.3 });
    const h = JSON.parse(out).highlights;
    const ok = Array.isArray(h) && h.length === 3 &&
      h.every((x) => typeof x === 'string' && x.length > 0 && x.length <= 200 &&
        (x.match(/\d+/g) || []).every((n) => allowed.has(n)));
    return ok ? h : templateHighlights(f);
  } catch {
    return templateHighlights(f);
  }
}

async function generate(matchId, game, innings) {
  const facts = await gatherFacts(matchId, game, innings);
  const highlights = await makeHighlights(facts);
  const r = await pool.query(
    `INSERT INTO innings_summaries (match_id, game, innings, highlights)
     VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING *`,
    [matchId, game, innings, JSON.stringify(highlights)]);
  if (r.rows.length) {
    broadcast(matchId, { type: 'summary', matchId, game, innings, highlights });
  }
}

bus.on('innings_complete', (e) => {
  generate(e.matchId, e.game, e.innings).catch((err) => console.error('summary error', err.message));
});

router.get('/:id/summaries', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT game, innings, highlights FROM innings_summaries
       WHERE match_id=$1 AND game = (SELECT MAX(game) FROM innings_summaries WHERE match_id=$1)
       ORDER BY innings`, [req.params.id]);
    res.json({ summaries: r.rows });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'server error' });
  }
});

module.exports = { router };