require('dotenv').config();
require('./commentary');

const express = require('express');
const http = require('http');
const cors = require('cors');
const { init } = require('./db');
const { router: authRouter } = require('./auth');
const { router: matchesRouter } = require('./matches');
const { startSimulator } = require('./simulator');  
const { attachHub } = require('./hub');
const { router: predictionsRouter, scorePending } = require('./predictions');
const { router: chatRouter } = require('./chat');
const { router: askRouter } = require('./ask');
const { router: summaryRouter } = require('./summary');
const app = express();
app.set('trust proxy', 1);   // behind Render's proxy: use the real client IP
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRouter);
app.use('/api/matches', matchesRouter);
app.use('/api/matches', predictionsRouter);
app.use('/api/matches', chatRouter);
app.use('/api/matches', askRouter);
app.use('/api/matches', summaryRouter);
const path = require('path');
const dist = path.join(__dirname, '../../client/dist');
app.use(express.static(dist));
app.get(/^\/(?!api|ws).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
const server = http.createServer(app);
attachHub(server);
const PORT = process.env.PORT || 3000;

init()
  .then(() => {
    server.listen(PORT, () => console.log('listening on', PORT));
    scorePending().catch((e) => console.error('scorePending', e.message));
    startSimulator('demo');
  
  })
  .catch((e) => { console.error('DB init failed', e); process.exit(1); });