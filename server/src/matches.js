const router = require('express').Router();
const { pool } = require('./db');
const { requireAuth, requireRole } = require('./auth');
const { startSimulator } = require('./simulator');

router.get('/', async (req, res) => {
  try {
    const r = await pool.query('SELECT id, name, status FROM matches ORDER BY id');
    res.json({ matches: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: 'server error' }); }
});

router.get('/:id/balls', async (req, res) => {
  try {
    const since = parseInt(req.query.since, 10);
    const r = await pool.query(
      'SELECT * FROM balls WHERE match_id=$1 AND seq > $2 ORDER BY seq ASC',
      [req.params.id, Number.isNaN(since) ? 0 : since]);
    res.json({ balls: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: 'server error' }); }
});

router.get('/:id/scoreboard', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT innings,
              SUM(runs + extra_runs) AS runs,
              COUNT(*) FILTER (WHERE is_wicket) AS wickets,
              COUNT(*) FILTER (WHERE is_legal) AS legal
       FROM balls WHERE match_id=$1 GROUP BY innings ORDER BY innings`,
      [req.params.id]);
    const innings = r.rows.map((x) => {
      const legal = Number(x.legal), runs = Number(x.runs);
      return {
        innings: x.innings,
        runs,
        wickets: Number(x.wickets),
        overs: `${Math.floor(legal / 6)}.${legal % 6}`,
        runRate: legal ? Number(((runs * 6) / legal).toFixed(2)) : 0,
      };
    });
    res.json({ innings });
  } catch (e) { console.error(e); res.status(500).json({ error: 'server error' }); }
});

router.post('/:id/simulate', requireAuth, requireRole('admin'), async (req, res) => {
  const started = await startSimulator(req.params.id);
  res.json({ status: started ? 'started' : 'already running' });
});

module.exports = { router };