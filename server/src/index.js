require('dotenv').config();

const express = require('express');
const http = require('http');
const cors = require('cors');
const { init } = require('./db');
const { router: authRouter } = require('./auth');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRouter);
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

init()
  .then(() => server.listen(process.env.PORT, () => console.log('listening on', process.env.PORT)))
  .catch((e) => { console.error('DB init failed', e); process.exit(1); });