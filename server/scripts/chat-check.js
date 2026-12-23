const WebSocket = require('ws');
const BASE = process.argv[2] || 'http://localhost:3000';
const WS = BASE.replace(/^http/, 'ws');
let fails = 0;
const check = (name, ok, info) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  -> ' + JSON.stringify(info)}`);
  if (!ok) fails++;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(method, path, body, token) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null; try { data = await res.json(); } catch {}
  return { status: res.status, data };
}
async function newUser(tag) {
  const r = await call('POST', '/api/auth/signup',
    { email: `${tag}${Date.now()}@test.com`, password: 'pass1234', name: tag });
  return r.data.token;
}

(async () => {
  const url = '/api/matches/demo/chat';

  let r = await call('POST', url, { text: 'hello' });
  check('no token gives 401', r.status === 401, r);

  const t1 = await newUser('chat1');
  r = await call('POST', url, { text: '   ' }, t1);
  check('empty text gives 400', r.status === 400, r);

  // realtime: a listener must receive the message over WebSocket
  const ws = new WebSocket(`${WS}/ws?matchId=demo`);
  const got = new Promise((resolve) => {
    ws.on('message', (d) => { const m = JSON.parse(d); if (m.type === 'chat') resolve(m); });
    setTimeout(() => resolve(null), 6000);
  });
  await new Promise((r2) => ws.on('open', r2));
  await sleep(300);
  r = await call('POST', url, { text: 'What a shot! Kohli is on fire' }, t1);
  check('clean message gives 201', r.status === 201, r);
  const m = await got;
  check('message arrives over WebSocket', m && m.text.includes('Kohli'), m);
  ws.close();

  const t2 = await newUser('chat2');
  r = await call('POST', url, { text: 'you are a f u c k i n g idiot' }, t2);
  check('abusive message gives 422', r.status === 422, r);
  r = await call('GET', url);
  check('blocked message was NOT saved', !r.data.messages.some((x) => x.text.includes('idiot')), r.data);

  const t3 = await newUser('chat3');
  const codes = [];
  for (let i = 0; i < 6; i++) codes.push((await call('POST', url, { text: `msg ${i}` }, t3)).status);
  check('first 5 allowed, 6th gives 429', codes.slice(0, 5).every((c) => c === 201) && codes[5] === 429, codes);
  await sleep(10500);
  r = await call('POST', url, { text: 'after the wait' }, t3);
  check('allowed again after 10 seconds', r.status === 201, r);

  console.log(fails ? `\n${fails} check(s) FAILED` : '\nALL CHECKS PASSED');
  process.exit(fails ? 1 : 0);
})();