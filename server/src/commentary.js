const { bus } = require('./simulator');
const { pool } = require('./db');
const { groqChat } = require('./ai');
const { broadcast } = require('./hub');

let inflight = 0;
const MAX_INFLIGHT = 3;   // if Groq is slow, skip the LLM instead of piling up

function template(b) {
  const who = `${b.bowler} to ${b.batter}`;
  if (b.is_wicket) return `${who}: WICKET! ${b.batter} has to go.`;
  if (b.extra_type === 'wide') return `${who}: wide, one extra run.`;
  if (b.extra_type === 'noball') return `${who}: no-ball, one extra run.`;
  if (b.runs === 6) return `${who}: SIX! Maximum!`;
  if (b.runs === 4) return `${who}: FOUR! Cracked to the boundary.`;
  if (b.runs === 0) return `${who}: dot ball.`;
  return `${who}: ${b.runs} run${b.runs > 1 ? 's' : ''}.`;
}

// reject LLM lines that contain digits not present in the ball data
function numbersOk(text, b) {
  const allowed = new Set([b.runs, b.over + 1, b.ball_in_over, b.extra_runs].map(String));
  return (text.match(/\d+/g) || []).every((n) => allowed.has(n));
}

const SYSTEM = `You write ONE line of live cricket commentary, maximum 18 words.
Use ONLY the facts in the JSON. Do not mention scores, totals, averages, records, history, or any player not in the JSON.
Write numbers as words. Output the sentence only.`;

async function makeLine(b) {
  const fallback = template(b);
  if (inflight >= MAX_INFLIGHT) return fallback;
  inflight++;
  try {
    const facts = {
      over: b.over + 1, ball: b.ball_in_over, bowler: b.bowler, batter: b.batter,
      runs_off_bat: b.runs, extra: b.extra_type, extra_runs: b.extra_runs,
      wicket: b.is_wicket, legal_delivery: b.is_legal,
    };
    const out = await groqChat(
      [{ role: 'system', content: SYSTEM }, { role: 'user', content: JSON.stringify(facts) }],
      { maxTokens: 60, timeoutMs: 3000, temperature: 0.7 });
    const line = out.split('\n')[0].trim().replace(/^["']|["']$/g, '');
    if (!line || line.length > 160 || !numbersOk(line, b)) return fallback;
    return line;
  } catch (e) {
    return fallback;
  } finally {
    inflight--;
  }
}

bus.on('ball', (b) => {
  // fire and forget: the live feed has already been sent by now
  (async () => {
    const text = await makeLine(b);
    await pool.query('UPDATE balls SET commentary=$1 WHERE match_id=$2 AND seq=$3',
      [text, b.match_id, b.seq]);
    broadcast(b.match_id, { type: 'commentary', matchId: b.match_id, seq: b.seq, text });
  })().catch((e) => console.error('commentary error', e.message));
});