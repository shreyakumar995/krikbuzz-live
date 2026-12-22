const EventEmitter = require('events');
const { pool } = require('./db');

const bus = new EventEmitter();           // the hub will listen to this on Day 3
const OVERS = parseInt(process.env.OVERS_PER_INNINGS || '10', 10);
const INTERVAL = parseInt(process.env.BALL_INTERVAL_MS || '3000', 10);

const TEAM_A = ['Rohit', 'Gill', 'Kohli', 'Pant', 'Hardik', 'Jadeja', 'Axar', 'Kuldeep', 'Bumrah', 'Siraj', 'Shami'];
const TEAM_B = ['Head', 'Warner', 'Smith', 'Labuschagne', 'Maxwell', 'Stoinis', 'Carey', 'Cummins', 'Starc', 'Zampa', 'Hazlewood'];

// weighted outcomes: [weight, outcome]
const OUTCOMES = [
  [30, { runs: 0 }],
  [30, { runs: 1 }],
  [10, { runs: 2 }],
  [2,  { runs: 3 }],
  [13, { runs: 4 }],
  [5,  { runs: 6 }],
  [4,  { runs: 0, wicket: true }],
  [3,  { runs: 0, extra: 'wide' }],
  [3,  { runs: 0, extra: 'noball' }],
];
const TOTAL_WEIGHT = OUTCOMES.reduce((s, [w]) => s + w, 0);

function pickOutcome() {
  let r = Math.random() * TOTAL_WEIGHT;
  for (const [w, o] of OUTCOMES) {
    if ((r -= w) < 0) return o;
  }
  return OUTCOMES[0][1];
}

// If the over or the innings is finished, move to the next one.
function normalize(st) {
  if (st.legalInOver >= 6) { st.over += 1; st.legalInOver = 0; }
  if (st.legalInInnings >= OVERS * 6 || st.wickets >= 10) {
    st.innings += 1; st.over = 0; st.legalInOver = 0;
    st.legalInInnings = 0; st.wickets = 0;
  }
  return st;
}

// Rebuild state from the DB so a server restart continues, not restarts.
async function loadState(matchId) {
  const last = await pool.query(
    'SELECT * FROM balls WHERE match_id=$1 ORDER BY seq DESC LIMIT 1', [matchId]);
  if (!last.rows.length) {
    return { seq: 0, innings: 1, over: 0, legalInOver: 0, legalInInnings: 0, wickets: 0 };
  }
  const b = last.rows[0];
  const agg = await pool.query(
    `SELECT COUNT(*) FILTER (WHERE is_legal) AS legal,
            COUNT(*) FILTER (WHERE is_wicket) AS wk
     FROM balls WHERE match_id=$1 AND innings=$2`, [matchId, b.innings]);
  return normalize({
    seq: b.seq, innings: b.innings, over: b.over,
    legalInOver: b.ball_in_over,
    legalInInnings: Number(agg.rows[0].legal),
    wickets: Number(agg.rows[0].wk),
  });
}

async function bowlOne(matchId, st) {
  const out = pickOutcome();
  const legal = !out.extra;
  const batting = st.innings % 2 === 1 ? TEAM_A : TEAM_B;
  const bowling = st.innings % 2 === 1 ? TEAM_B : TEAM_A;

  const ball = {
    seq: st.seq + 1,
    innings: st.innings,
    over: st.over,
    ball_in_over: st.legalInOver + (legal ? 1 : 0),
    batter: batting[Math.min(st.wickets, 10)],
    bowler: bowling[(bowling.length - 1) - (st.over % 5)],
    runs: out.runs,
    extra_type: out.extra || null,
    extra_runs: out.extra ? 1 : 0,
    is_wicket: !!out.wicket,
    is_legal: legal,
  };

  // 1) save first
  const res = await pool.query(
    `INSERT INTO balls (match_id, seq, innings, over, ball_in_over, batter, bowler,
                        runs, extra_type, extra_runs, is_wicket, is_legal)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
    [matchId, ball.seq, ball.innings, ball.over, ball.ball_in_over, ball.batter,
     ball.bowler, ball.runs, ball.extra_type, ball.extra_runs, ball.is_wicket, ball.is_legal]);

  // 2) update state
  st.seq = ball.seq;
  if (legal) { st.legalInOver += 1; st.legalInInnings += 1; }
  if (ball.is_wicket) st.wickets += 1;
  normalize(st);

  // 3) then announce
  bus.emit('ball', res.rows[0]);
}

const running = new Set();

async function startSimulator(matchId = 'demo') {
  if (running.has(matchId)) return false;   // already running
  running.add(matchId);
  const st = await loadState(matchId);

  const tick = async () => {
    try { await bowlOne(matchId, st); }
    catch (e) { console.error('simulator error', e.message); }
    setTimeout(tick, INTERVAL);              // next ball only after this one finished
  };
  tick();
  return true;
}

module.exports = { startSimulator, bus };