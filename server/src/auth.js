const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const {pool} = require('./db');
const router = require('express').Router();
function signToken(user) {
    return jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
  }
  
  function publicUser(u) {
    return { id: u.id, email: u.email, name: u.name, role: u.role };
  }
function requireAuth(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'missing token' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'invalid token' });
  }
}

function requireRole(role) {
  return (req, res, next) =>
    req.user && req.user.role === role
      ? next()
      : res.status(403).json({ error: 'forbidden' });
}
router.post('/signup', async (req, res) => {
    try {
      const { email, password, name } = req.body || {};
      if (!email || !password || !name) {
        return res.status(400).json({ error: 'email, password and name are required' });
      }
      if (typeof email !== 'string' || typeof password !== 'string' || typeof name !== 'string') {
        return res.status(400).json({ error: 'invalid input' });
      }
      if (password.length < 6) {
        return res.status(400).json({ error: 'password must be at least 6 characters' });
      }
  
      const cleanEmail = email.trim().toLowerCase();
  
      const existing = await pool.query('SELECT id FROM users WHERE email=$1', [cleanEmail]);
      if (existing.rows.length > 0) {
        return res.status(409).json({ error: 'email already registered' });
      }
  
      const hash = await bcrypt.hash(password, 10);
  
      // role is never read from req.body; the DB default is 'fan'
      const result = await pool.query(
        `INSERT INTO users (email, pw_hash, name)
         VALUES ($1, $2, $3)
         RETURNING id, email, name, role`,
        [cleanEmail, hash, name.trim()]
      );
  
      const user = result.rows[0];
      res.status(201).json({ token: signToken(user), user: publicUser(user) });
    } catch (e) {
      // 23505 = unique violation (two signups racing with the same email)
      if (e.code === '23505') {
        return res.status(409).json({ error: 'email already registered' });
      }
      console.error('signup error', e);
      res.status(500).json({ error: 'server error' });
    }
  });
  
  router.post('/login', async (req, res) => {
    try {
      const { email, password } = req.body || {};
      if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).json({ error: 'email and password are required' });
      }
  
      const result = await pool.query('SELECT * FROM users WHERE email=$1', [
        email.trim().toLowerCase(),
      ]);
      const user = result.rows[0];
  
      // same message for unknown email and wrong password
      const ok = user && (await bcrypt.compare(password, user.pw_hash));
      if (!ok) return res.status(401).json({ error: 'invalid credentials' });
  
      res.json({ token: signToken(user), user: publicUser(user) });
    } catch (e) {
      console.error('login error', e);
      res.status(500).json({ error: 'server error' });
    }
  });
  
  module.exports = { router, requireAuth, requireRole };