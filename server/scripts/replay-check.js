const WebSocket = require('ws');
const since = parseInt(process.argv[2] || '0', 10);
const ws = new WebSocket(`ws://localhost:3000/ws?matchId=demo&since=${since}`);
let prev = since, bad = 0, n = 0;

ws.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.type !== 'ball') return;
  n++;
  if (m.seq !== prev + 1) { bad++; console.log(`GAP/ORDER problem: expected ${prev + 1}, got ${m.seq}`); }
  prev = m.seq;
});

setTimeout(() => {
  console.log(`received ${n} balls, last seq ${prev}, problems: ${bad}`);
  process.exit(bad ? 1 : 0);
}, 10000);