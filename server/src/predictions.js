const router = require('express').Router();
const { pool } = require('./db');
const { requireAuth } = require('./auth');
const { bus, OVERS } = require('./simulator');

const BUCKETS = ['0-5', '6-10', '11+'];

function bucketOf(runs) {
  return runs <= 5 ? '0-5' : runs <= 10 ? '6-10' : '11+';
}

// 10 for the right bucket, 3 for a neighbouring bucket, else 0
function pointsFor(predicted, actual) {
  const d = Math.abs(BUCKETS.indexOf(predicted) - BUCKETS.indexOf(actual));
  return d === 0 ? 10 : d === 1 ? 3 : 0;
}

const toInt = (v) =>
  (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) && Number.isInteger(Number(v))
    ? Number(v) : NaN;

async function currentGame(matchId) {
  const r = await pool.query(
    'SELECT COALESCE(MAX(game), 1) AS g FROM balls WHERE match_id=$1', [matchId]);
  return Number(r.rows[0].g);
}

router.post('/:id/predictions', requireAuth, async (req, res) => {
  try {
    const matchId = req.params.id;
    const innings = toInt(req.body?.innings);
    const over = toInt(req.body?.over);
    const bucket = req.body?.bucket;

    if (!(innings >= 1 && innings <= 2) || !(over >= 0 && over < OVERS) || !BUCKETS.includes(bucket)) {
      return res.status(400).json({ error: 'invalid innings, over or bucket' });
    }
    const m = await pool.query('SELECT 1 FROM matches WHERE id=$1', [matchId]);
    if (!m.rows.length) return res.status(404).json({ error: 'match not found' });

    const game = await currentGame(matchId);

    // lock check + insert in ONE statement; UNIQUE catches duplicates
    const ins = await pool.query(
        `INSERT INTO predictions (user_id, match_id, game, innings, over, bucket)
         SELECT $1::int, $2::text, $3::int, $4::int, $5::int, $6::text
         WHERE NOT EXISTS (
           SELECT 1 FROM balls
           WHERE match_id=$2::text AND game=$3::int AND innings=$4::int AND over=$5::int)
         ON CONFLICT (user_id, match_id, game, innings, over) DO NOTHING
         RETURNING id, innings, over, bucket`,
      [req.user.id, matchId, game, innings, over, bucket]);

    if (ins.rows.length) return res.status(201).json({ prediction: ins.rows[0] });

    // nothing inserted: either the over already started, or a duplicate
    const started = await pool.query(
      'SELECT 1 FROM balls WHERE match_id=$1 AND game=$2 AND innings=$3 AND over=$4 LIMIT 1',
      [matchId, game, innings, over]);
    if (started.rows.length) {
      return res.status(409).json({ error: 'over already started, predictions are locked', code: 'locked' });
    }
    res.status(409).json({ error: 'you already predicted this over', code: 'duplicate' });
  } catch (e) {
    console.error('prediction error', e);
    res.status(500).json({ error: 'server error' });
  }
});

router.get('/:id/leaderboard', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT u.id AS user_id, u.name,
              COALESCE(SUM(p.points), 0)::int AS points,
              COUNT(*) FILTER (WHERE p.points = 10)::int AS correct,
              COUNT(*)::int AS total
       FROM predictions p JOIN users u ON u.id = p.user_id
       WHERE p.match_id=$1
       GROUP BY u.id, u.name
       ORDER BY points DESC, correct DESC, u.name ASC
       LIMIT 100`, [req.params.id]);
    res.json({
      leaderboard: r.rows.map((x, i) => ({
        rank: i + 1, userId: x.user_id, name: x.name,
        points: x.points, correct: x.correct, total: x.total,
      })),
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'server error' });
  }
});

async function scoreOver(matchId, game, innings, over) {
  const r = await pool.query(
    `SELECT COALESCE(SUM(runs + extra_runs), 0)::int AS runs FROM balls
     WHERE match_id=$1 AND game=$2 AND innings=$3 AND over=$4`,
    [matchId, game, innings, over]);
  const actual = bucketOf(r.rows[0].runs);
  for (const b of BUCKETS) {
    await pool.query(
      `UPDATE predictions SET scored=true, points=$6
       WHERE match_id=$1 AND game=$2 AND innings=$3 AND over=$4 AND bucket=$5 AND NOT scored`,
      [matchId, game, innings, over, b, pointsFor(b, actual)]);
  }
}

bus.on('over_complete', (e) => {
  scoreOver(e.matchId, e.game, e.innings, e.over)
    .catch((err) => console.error('score error', err.message));
});

// after a restart/deploy: score overs that finished while the server was down
async function scorePending() {
  const r = await pool.query(
    `SELECT DISTINCT p.match_id, p.game, p.innings, p.over FROM predictions p
     WHERE NOT p.scored AND (
       SELECT COUNT(*) FROM balls b
       WHERE b.match_id=p.match_id AND b.game=p.game AND b.innings=p.innings
         AND b.over=p.over AND b.is_legal) >= 6`);
  for (const x of r.rows) await scoreOver(x.match_id, x.game, x.innings, x.over);
}
router.get('/:id/predictions/mine', requireAuth, async (req, res) => {
    try {
      const g = await pool.query(
        'SELECT COALESCE(MAX(game), 1) AS g FROM balls WHERE match_id=$1', [req.params.id]);
      const r = await pool.query(
        `SELECT innings, over, bucket, points, scored FROM predictions
         WHERE user_id=$1 AND match_id=$2 AND game=$3 ORDER BY innings, over`,
        [req.user.id, req.params.id, Number(g.rows[0].g)]);
      res.json({ predictions: r.rows });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'server error' });
    }
  });

module.exports = { router, scorePending, pointsFor, bucketOf };