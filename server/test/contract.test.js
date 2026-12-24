const test = require('node:test');
const assert = require('node:assert/strict');
const WebSocket = require('ws');

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const WS = BASE.replace(/^http/, 'ws');
const email = `contract${Date.now()}@test.com`;
let token;

async function call(method, path, body, tok) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* empty */ }
  return { status: res.status, data };
}

test('GET /api/health returns {status:"ok"}', async () => {
  const r = await call('GET', '/api/health');
  assert.equal(r.status, 200);
  assert.deepEqual(r.data, { status: 'ok' });
});

test('signup returns token and user, role is fan, no password hash', async () => {
  const r = await call('POST', '/api/auth/signup', { email, password: 'pass1234', name: 'Contract' });
  assert.equal(r.status, 201);
  assert.ok(r.data.token);
  assert.equal(r.data.user.role, 'fan');
  assert.equal(r.data.user.pw_hash, undefined);
  token = r.data.token;
});

test('signup cannot grant itself the admin role', async () => {
  const r = await call('POST', '/api/auth/signup',
    { email: `x${email}`, password: 'pass1234', name: 'Sneaky', role: 'admin' });
  assert.equal(r.status, 201);
  assert.equal(r.data.user.role, 'fan');
});

test('duplicate signup gives 409', async () => {
  const r = await call('POST', '/api/auth/signup', { email, password: 'pass1234', name: 'Contract' });
  assert.equal(r.status, 409);
});

test('login: wrong password 401, right password returns token', async () => {
  const bad = await call('POST', '/api/auth/login', { email, password: 'nope' });
  assert.equal(bad.status, 401);
  const ok = await call('POST', '/api/auth/login', { email, password: 'pass1234' });
  assert.equal(ok.status, 200);
  assert.ok(ok.data.token);
});

test('GET /api/matches lists the demo match', async () => {
  const r = await call('GET', '/api/matches');
  assert.equal(r.status, 200);
  assert.ok(r.data.matches.some((m) => m.id === 'demo'));
});

test('GET balls?since returns only later balls, in increasing seq order', async () => {
  const all = (await call('GET', '/api/matches/demo/balls?since=0&limit=20')).data.balls;
  assert.ok(all.length > 5);
  const since = all[all.length - 4].seq;
  const r = await call('GET', `/api/matches/demo/balls?since=${since}`);
  assert.equal(r.status, 200);
  assert.ok(r.data.balls.length >= 3);
  assert.ok(r.data.balls.every((b) => b.seq > since));
  for (let i = 1; i < r.data.balls.length; i++) {
    assert.ok(r.data.balls[i].seq > r.data.balls[i - 1].seq);
  }
  for (const k of ['seq', 'innings', 'over', 'runs', 'is_wicket', 'is_legal']) {
    assert.ok(k in r.data.balls[0], `ball has ${k}`);
  }
});

test('simulate is admin only: no token 401, fan 403', async () => {
  assert.equal((await call('POST', '/api/matches/demo/simulate')).status, 401);
  assert.equal((await call('POST', '/api/matches/demo/simulate', null, token)).status, 403);
});

test('predictions require login and a valid bucket', async () => {
  const body = { innings: 1, over: 5, bucket: '6-10' };
  assert.equal((await call('POST', '/api/matches/demo/predictions', body)).status, 401);
  assert.equal(
    (await call('POST', '/api/matches/demo/predictions', { ...body, bucket: '7-9' }, token)).status, 400);
});

test('leaderboard returns a list', async () => {
  const r = await call('GET', '/api/matches/demo/leaderboard');
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.data.leaderboard));
});

test('chat requires login and non-empty text', async () => {
  assert.equal((await call('POST', '/api/matches/demo/chat', { text: 'hi' })).status, 401);
  assert.equal((await call('POST', '/api/matches/demo/chat', { text: '  ' }, token)).status, 400);
});

test('ask answers from data and refuses what it cannot answer', async () => {
  assert.equal((await call('POST', '/api/matches/demo/ask', { question: '' })).status, 400);
  const r = await call('POST', '/api/matches/demo/ask', { question: 'Who will win the next World Cup?' });
  assert.equal(r.status, 200);
  assert.match(r.data.answer, /can't answer/i);
});

test('websocket replays missed balls in order before going live', async () => {
  const all = (await call('GET', '/api/matches/demo/balls?since=0&limit=10')).data.balls;
  const since = all[all.length - 4].seq;
  const seqs = await new Promise((resolve, reject) => {
    const got = [];
    const ws = new WebSocket(`${WS}/ws?matchId=demo&since=${since}`);
    ws.on('message', (d) => {
      const m = JSON.parse(d);
      if (m.type === 'ball') { got.push(m.seq); if (got.length >= 3) { ws.close(); resolve(got); } }
    });
    ws.on('error', reject);
    setTimeout(() => { ws.close(); resolve(got); }, 8000);
  });
  assert.ok(seqs.length >= 3, 'received replayed balls');
  assert.equal(seqs[0], since + 1);
  for (let i = 1; i < seqs.length; i++) assert.equal(seqs[i], seqs[i - 1] + 1);
});