require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 10,
  keepAlive: true,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

// Neon (and other hosted Postgres) can drop idle clients. Without this
// listener, pg-pool emits an unhandled 'error' and the process crashes.
pool.on('error', (e) => console.error('postgres pool error', e.message));

async function init() {
    // M4 migration: rebuild predictions if it lacks the correct unique index
    const ptab = await pool.query(
      `SELECT 1 FROM information_schema.tables WHERE table_name='predictions'`);
    const pidx = await pool.query(
      `SELECT 1 FROM pg_indexes WHERE indexname='predictions_unique'`);
    if (ptab.rows.length && !pidx.rows.length) {
      await pool.query('DROP TABLE predictions CASCADE');
    }
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      pw_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'fan',
      created_at TIMESTAMPTZ DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS matches (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'live'
    );
    CREATE TABLE IF NOT EXISTS balls (
      match_id TEXT NOT NULL REFERENCES matches(id),
      seq INTEGER NOT NULL,
      innings INTEGER NOT NULL,
      over INTEGER NOT NULL,
      ball_in_over INTEGER NOT NULL,
      batter TEXT, bowler TEXT,
      runs INTEGER NOT NULL DEFAULT 0,
      extra_type TEXT,
      extra_runs INTEGER NOT NULL DEFAULT 0,
      is_wicket BOOLEAN NOT NULL DEFAULT false,
      is_legal BOOLEAN NOT NULL DEFAULT true,
      commentary TEXT,
      created_at TIMESTAMPTZ DEFAULT now(),
      PRIMARY KEY (match_id, seq)
    );
    CREATE TABLE IF NOT EXISTS predictions (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      match_id TEXT NOT NULL REFERENCES matches(id),
      game INTEGER NOT NULL,
      innings INTEGER NOT NULL,
      over INTEGER NOT NULL,
      bucket TEXT NOT NULL,
      points INTEGER,
      scored BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ DEFAULT now()
      
    );
    CREATE TABLE IF NOT EXISTS chat (
      id SERIAL PRIMARY KEY,
      match_id TEXT NOT NULL REFERENCES matches(id),
      user_id INTEGER NOT NULL REFERENCES users(id),
      text TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS innings_summaries (
      match_id TEXT NOT NULL REFERENCES matches(id),
      game INTEGER NOT NULL,
      innings INTEGER NOT NULL,
      highlights JSONB NOT NULL,
      created_at TIMESTAMPTZ DEFAULT now(),
      PRIMARY KEY (match_id, game, innings)
    );
  `);
  await pool.query(
    `CREATE UNIQUE INDEX IF NOT EXISTS predictions_unique
     ON predictions (user_id, match_id, game, innings, over)`);
  const col = await pool.query(
    `SELECT 1 FROM information_schema.columns WHERE table_name='balls' AND column_name='game'`);
  if (!col.rows.length) {
    await pool.query(`ALTER TABLE balls ADD COLUMN game INTEGER NOT NULL DEFAULT 1`);
    await pool.query(`DELETE FROM balls`);
  }

  await pool.query(
    `INSERT INTO matches (id, name) VALUES ('demo', 'Demo Match: India vs Australia')
     ON CONFLICT (id) DO NOTHING`
  );

  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);
    await pool.query(
      `INSERT INTO users (email, pw_hash, name, role) VALUES ($1,$2,'Admin','admin')
       ON CONFLICT (email) DO NOTHING`,
      [ADMIN_EMAIL, hash]
    );
  }
}

module.exports = { pool, init };