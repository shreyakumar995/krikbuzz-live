const WebSocket = require('ws');
const URL = process.argv[2] || 'ws://localhost:3000/ws?matchId=demo';
const N = 50;
const counts = new Map();

for (let i = 0; i < N; i++) {
  const ws = new WebSocket(URL);
  ws.on('error', (e) => console.log('error:', e.message));
  ws.on('message', (d) => {
    const m = JSON.parse(d);
    if (m.type === 'ball') counts.set(m.seq, (counts.get(m.seq) || 0) + 1);
  });
}

setInterval(() => {
  const last = [...counts.keys()].sort((a, b) => a - b).slice(-3);
  console.log(last.map((s) => `seq ${s}: ${counts.get(s)}/${N}`).join(' | '));
}, 3000);