const EventEmitter = require('events');
const { pool } = require('./db');

const bus = new EventEmitter();
const OVERS = parseInt(process.env.OVERS_PER_INNINGS || '10', 10);
const INTERVAL = parseInt(process.env.BALL_INTERVAL_MS || '3000', 10);
const BREAK_MS = parseInt(process.env.GAME_BREAK_MS || '10000', 10);
const KEEP_GAMES = 30;   // how many games of history to keep

const TEAM_A = ['Rohit', 'Gill', 'Kohli', 'Pant', 'Hardik', 'Jadeja', 'Axar', 'Kuldeep', 'Bumrah', 'Siraj', 'Shami'];
const TEAM_B = ['Head', 'Warner', 'Smith', 'Labuschagne', 'Maxwell', 'Stoinis', 'Carey', 'Cummins', 'Starc', 'Zampa', 'Hazlewood'];

const OUTCOMES = [
  [30, { runs: 0 }], [30, { runs: 1 }], [10, { runs: 2 }], [2, { runs: 3 }],
  [13, { runs: 4 }], [5, { runs: 6 }], [4, { runs: 0, wicket: true }],
  [3, { runs: 0, extra: 'wide' }], [3, { runs: 0, extra: 'noball' }],
];
const TOTAL_WEIGHT = OUTCOMES.reduce((s, [w]) => s + w, 0);

function pickOutcome() {
  let r = Math.random() * TOTAL_WEIGHT;
  for (const [w, o] of OUTCOMES) if ((r -= w) < 0) return o;
  return OUTCOMES[0][1];
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// move to next over / next innings, or mark the game finished after innings 2
function advance(st) {
  if (st.legalInOver >= 6) { st.over += 1; st.legalInOver = 0; }
  const inningsDone = st.legalInInnings >= OVERS * 6 || st.wickets >= 10;
  if (inningsDone) {
    if (st.innings >= 2) {
      st.finished = true;
    } else {
      st.innings += 1; st.over = 0; st.legalInOver = 0;
      st.legalInInnings = 0; st.wickets = 0;
    }
  }
}

function freshState(seq, game) {
  return { seq, game, innings: 1, over: 0, legalInOver: 0, legalInInnings: 0, wickets: 0, finished: false };
}

// rebuild state from the DB so a restart continues instead of starting over
async function loadState(matchId) {
  const last = await pool.query(
    'SELECT * FROM balls WHERE match_id=$1 ORDER BY seq DESC LIMIT 1', [matchId]);
  if (!last.rows.length) return freshState(0, 1);
  const b = last.rows[0];
  const agg = await pool.query(
    `SELECT COUNT(*) FILTER (WHERE is_legal) AS legal,
            COUNT(*) FILTER (WHERE is_wicket) AS wk
     FROM balls WHERE match_id=$1 AND game=$2 AND innings=$3`,
    [matchId, b.game, b.innings]);
  const st = {
    seq: b.seq, game: b.game, innings: b.innings, over: b.over,
    legalInOver: b.ball_in_over,
    legalInInnings: Number(agg.rows[0].legal),
    wickets: Number(agg.rows[0].wk),
    finished: false,
  };
  advance(st);
  return st;
}

async function startNewGame(matchId, st) {
  bus.emit('gameover', { matchId, game: st.game });
  await sleep(BREAK_MS);
  st.game += 1;
  Object.assign(st, freshState(st.seq, st.game));   // seq is NOT reset
  await pool.query('DELETE FROM balls WHERE match_id=$1 AND game <= $2',
    [matchId, st.game - KEEP_GAMES]);
  await pool.query('DELETE FROM innings_summaries WHERE match_id=$1 AND game <= $2',
    [matchId, st.game - KEEP_GAMES]);
}

async function bowlOne(matchId, st) {
  const out = pickOutcome();
  const legal = !out.extra;
  const batting = st.innings % 2 === 1 ? TEAM_A : TEAM_B;
  const bowling = st.innings % 2 === 1 ? TEAM_B : TEAM_A;

  const ball = {
    seq: st.seq + 1,
    game: st.game,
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
    `INSERT INTO balls (match_id, seq, game, innings, over, ball_in_over, batter, bowler,
                        runs, extra_type, extra_runs, is_wicket, is_legal)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
    [matchId, ball.seq, ball.game, ball.innings, ball.over, ball.ball_in_over, ball.batter,
     ball.bowler, ball.runs, ball.extra_type, ball.extra_runs, ball.is_wicket, ball.is_legal]);

  // 2) update state
  st.seq = ball.seq;
  if (legal) { st.legalInOver += 1; st.legalInInnings += 1; }
  if (ball.is_wicket) st.wickets += 1;
  const inningsDone = st.wickets >= 10 || st.legalInInnings >= OVERS * 6;
  const overDone = (legal && st.legalInOver >= 6) || inningsDone;
  advance(st);

  // 3) then announce
  bus.emit('ball', res.rows[0]);
  if (inningsDone) {
    bus.emit('innings_complete', { matchId, game: ball.game, innings: ball.innings });
  }
  if (overDone) {
    bus.emit('over_complete', { matchId, game: ball.game, innings: ball.innings, over: ball.over });
  }
}

const running = new Set();
// after a failed tick, trust the database, not our memory
async function resync(matchId, st) {
  const prevSeq = st.seq;
  const fresh = await loadState(matchId);
  const missed = await pool.query(
    'SELECT * FROM balls WHERE match_id=$1 AND seq > $2 ORDER BY seq ASC',
    [matchId, prevSeq]);
  Object.assign(st, fresh);
  // balls that were saved but never announced: announce them now
  for (const b of missed.rows) bus.emit('ball', b);
}

async function startSimulator(matchId = 'demo') {
  if (running.has(matchId)) return false;
  running.add(matchId);
  const st = await loadState(matchId);

  const tick = async () => {
    try {
      if (st.finished) await startNewGame(matchId, st);
      await bowlOne(matchId, st);
    } catch (e) {
      console.error('simulator error', e.message);
      try { await resync(matchId, st); }
      catch (e2) { console.error('resync failed', e2.message); }
    }
    setTimeout(tick, INTERVAL);
  };
  tick();
  return true;
}

module.exports = { startSimulator, bus, OVERS };