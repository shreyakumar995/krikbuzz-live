const router = require('express').Router();
const { pool } = require('./db');
const { requireAuth } = require('./auth');
const { moderate } = require('./ai');
const { broadcast } = require('./hub');

const LIMIT = 5;
const WINDOW_MS = 10000;
const MAX_LEN = 280;

// sliding window: userId -> timestamps of recent attempts
const hits = new Map();

function rateCheck(userId) {
  const now = Date.now();
  const arr = (hits.get(userId) || []).filter((t) => now - t < WINDOW_MS);
  if (arr.length >= LIMIT) {
    hits.set(userId, arr);
    return { ok: false, retryAfter: Math.ceil((WINDOW_MS - (now - arr[0])) / 1000) };
  }
  arr.push(now);
  hits.set(userId, arr);
  return { ok: true };
}

setInterval(() => {                       // stop the Map growing forever
  const now = Date.now();
  for (const [id, arr] of hits) {
    const fresh = arr.filter((t) => now - t < WINDOW_MS);
    if (fresh.length) hits.set(id, fresh); else hits.delete(id);
  }
}, 60000).unref();

router.post('/:id/chat', requireAuth, async (req, res) => {
  try {
    const matchId = req.params.id;

    const rl = rateCheck(req.user.id);
    if (!rl.ok) {
      res.set('Retry-After', String(rl.retryAfter));
      return res.status(429).json({ error: 'too many messages, slow down', code: 'rate_limited', retryAfter: rl.retryAfter });
    }

    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text || text.length > MAX_LEN) {
      return res.status(400).json({ error: `text must be 1 to ${MAX_LEN} characters` });
    }

    const m = await pool.query('SELECT 1 FROM matches WHERE id=$1', [matchId]);
    if (!m.rows.length) return res.status(404).json({ error: 'match not found' });

    const verdict = await moderate(text);
    if (!verdict.allowed) {
      return res.status(422).json({ error: 'message blocked by moderation', code: 'moderated' });
    }

    const u = await pool.query('SELECT name FROM users WHERE id=$1', [req.user.id]);
    const ins = await pool.query(
      `INSERT INTO chat (match_id, user_id, text) VALUES ($1,$2,$3)
       RETURNING id, created_at`, [matchId, req.user.id, text]);

    const msg = {
      type: 'chat',
      id: ins.rows[0].id,
      matchId,
      userId: req.user.id,
      name: u.rows[0]?.name || 'Fan',
      text,
      createdAt: ins.rows[0].created_at,
    };
    broadcast(matchId, msg);
    res.status(201).json({ message: msg });
  } catch (e) {
    console.error('chat error', e);
    res.status(500).json({ error: 'server error' });
  }
});

// recent history so a fan who opens the page sees earlier messages
router.get('/:id/chat', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT c.id, c.user_id AS "userId", u.name, c.text, c.created_at AS "createdAt"
       FROM chat c JOIN users u ON u.id = c.user_id
       WHERE c.match_id=$1 ORDER BY c.id DESC LIMIT 50`, [req.params.id]);
    res.json({ messages: r.rows.reverse() });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'server error' });
  }
});

module.exports = { router };