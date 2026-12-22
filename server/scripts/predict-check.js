const BASE = process.argv[2] || 'http://localhost:3000';
const OVERS = 10;
const BUCKETS = ['0-5', '6-10', '11+'];
const bucketOf = (r) => (r <= 5 ? '0-5' : r <= 10 ? '6-10' : '11+');
const pointsFor = (p, a) => {
  const d = Math.abs(BUCKETS.indexOf(p) - BUCKETS.indexOf(a));
  return d === 0 ? 10 : d === 1 ? 3 : 0;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(method, path, body, token) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch {}
  return { status: res.status, data };
}

let fails = 0;
function check(name, ok, info) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  -> ' + JSON.stringify(info)}`);
  if (!ok) fails++;
}

(async () => {
  const email = `t${Date.now()}@test.com`;
  const su = await call('POST', '/api/auth/signup', { email, password: 'pass1234', name: 'Tester' });
  const token = su.data.token;
  const userId = su.data.user.id;

  const balls = (await call('GET', '/api/matches/demo/balls?since=0')).data.balls;
  const last = balls[balls.length - 1];
  const innings = last.innings;
  const over = last.over + 1;
  if (over >= OVERS) {
    console.log('This is the last over of the innings. Run the script again in a minute.');
    return;
  }

  const url = '/api/matches/demo/predictions';
  let r = await call('POST', url, { innings, over, bucket: '6-10' });
  check('no token gives 401', r.status === 401, r);

  r = await call('POST', url, { innings, over, bucket: '7-9' }, token);
  check('bad bucket gives 400', r.status === 400, r);

  r = await call('POST', url, { innings, over, bucket: '6-10' }, token);
  check('valid prediction gives 201', r.status === 201, r);

  r = await call('POST', url, { innings, over, bucket: '6-10' }, token);
  check('same over again gives 409 duplicate', r.status === 409 && r.data.code === 'duplicate', r);

  r = await call('POST', url, { innings: last.innings, over: last.over, bucket: '0-5' }, token);
  check('started over gives 409 locked', r.status === 409 && r.data.code === 'locked', r);

  console.log(`Now waiting for over ${over} to finish (up to ~90 seconds)...`);
  let overBalls = [];
  for (let i = 0; i < 30; i++) {
    await sleep(3000);
    const nb = (await call('GET', `/api/matches/demo/balls?since=${last.seq}`)).data.balls;
    overBalls = nb.filter((b) => b.game === last.game && b.innings === innings && b.over === over);
    if (overBalls.filter((b) => b.is_legal).length >= 6) break;
  }
  if (overBalls.filter((b) => b.is_legal).length < 6) {
    console.log('Over did not finish in time. Run the script again.');
    return;
  }
  await sleep(2000);

  const actualRuns = overBalls.reduce((s, b) => s + b.runs + b.extra_runs, 0);
  const expected = pointsFor('6-10', bucketOf(actualRuns));
  const lb = (await call('GET', '/api/matches/demo/leaderboard')).data.leaderboard;
  const me = lb.find((x) => x.userId === userId);
  console.log(`Over ${over} had ${actualRuns} runs (${bucketOf(actualRuns)}), predicted 6-10, expected ${expected} points`);
  check('scoring is correct on the leaderboard', me && me.points === expected, { me, expected });

  console.log(fails ? `\n${fails} check(s) FAILED` : '\nALL CHECKS PASSED');
})();