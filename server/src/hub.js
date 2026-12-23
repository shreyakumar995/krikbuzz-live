const { WebSocketServer } = require('ws');
const { pool } = require('./db');
const { bus } = require('./simulator');

const rooms = new Map(); // matchId -> Set of sockets

function sendBall(ws, ball, serialized) {
  if (ball.seq <= ws.lastSent) return;      // never send a ball twice
  if (ws.readyState !== 1) return;
  ws.send(serialized || JSON.stringify({ type: 'ball', ...ball }));
  ws.lastSent = ball.seq;
}

function attachHub(server) {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', async (ws, req) => {
    const params = new URL(req.url, 'http://localhost').searchParams;
    const matchId = params.get('matchId') || 'demo';
    const sinceParam = params.get('since');

    // ---- everything synchronous FIRST (no await before this block ends) ----
    ws.lastSent = 0;
    ws.replaying = true;      // live balls get buffered, not sent
    ws.buffer = [];
    ws.isAlive = true;
    ws.on('pong', () => { ws.isAlive = true; });
    ws.on('error', (e) => console.error('ws error', e.message));

    if (!rooms.has(matchId)) rooms.set(matchId, new Set());
    rooms.get(matchId).add(ws);                       // join BEFORE any query
    ws.on('close', () => rooms.get(matchId)?.delete(ws));

    try {
      // ---- now the async work ----
      let since;
      if (sinceParam === null) {
        // no since: start live from the latest ball
        const r = await pool.query(
          'SELECT COALESCE(MAX(seq), 0) AS m FROM balls WHERE match_id=$1', [matchId]);
        since = Number(r.rows[0].m);
      } else {
        since = parseInt(sinceParam, 10) || 0;        // since=0 replays everything
      }
      ws.lastSent = since;

      // replay what the client missed, in order
      const { rows } = await pool.query(
        'SELECT * FROM balls WHERE match_id=$1 AND seq > $2 ORDER BY seq ASC',
        [matchId, since]);
      for (const b of rows) sendBall(ws, b);

      // go live: flush balls that arrived meanwhile (sendBall drops duplicates)
      ws.replaying = false;
      for (const b of ws.buffer) sendBall(ws, b);
      ws.buffer = [];
    } catch (e) {
      console.error('replay error', e.message);
      ws.close();
    }
  });

  // simulator announces a ball -> fan out to everyone in that match
  bus.on('ball', (ball) => {
    const room = rooms.get(ball.match_id);
    if (!room) return;
    const serialized = JSON.stringify({ type: 'ball', ...ball }); // serialize ONCE
    for (const ws of room) {
      if (ws.replaying) ws.buffer.push(ball);
      else sendBall(ws, ball, serialized);
    }
  });
    // app-level heartbeat so clients can detect a dead connection
    setInterval(() => {
        const hb = JSON.stringify({ type: 'hb' });
        for (const ws of wss.clients) if (ws.readyState === 1) ws.send(hb);
      }, 5000);

  // keep connections alive through proxies, drop dead ones
  setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.isAlive) { ws.terminate(); continue; }
      ws.isAlive = false;
      ws.ping();
    }
  }, 30000);
}
function broadcast(matchId, payload) {
    const room = rooms.get(matchId);
    if (!room) return;
    const s = JSON.stringify(payload);
    for (const ws of room) if (ws.readyState === 1) ws.send(s);
  }
  
  

module.exports = { attachHub,broadcast };