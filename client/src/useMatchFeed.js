import { useCallback, useEffect, useRef, useState } from 'react';

const STALE_MS = 15000;   // no message (ball or heartbeat) for this long = dead connection

export function useMatchFeed(matchId = 'demo') {
  const [balls, setBalls] = useState([]);              // oldest first
  const [commentary, setCommentary] = useState({});    // seq -> text
  const [chat, setChat] = useState([]);
  const [scoreboard, setScoreboard] = useState(null);
  const [sbError, setSbError] = useState(false);
  const [status, setStatus] = useState('connecting');  // connecting | live | reconnecting | error
  
  
  const lastSeq = useRef(0);       // the ONLY thing replay needs
  const lastMsg = useRef(Date.now());
  const ws = useRef(null);
  const retry = useRef(0);
  const timer = useRef(null);
  const closed = useRef(false);
  const sbBusy = useRef(false);

  const loadScoreboard = useCallback(async () => {
    if (sbBusy.current) return;
    sbBusy.current = true;
    try {
      const r = await fetch(`/api/matches/${matchId}/scoreboard`);
      if (r.ok) {
        setScoreboard(await r.json());
        setSbError(false);
      } else {
        setSbError(true);
      }
    } catch {
      setSbError(true);
    }
    sbBusy.current = false;
  }, [matchId]);

  const connect = useCallback(() => {
    if (closed.current) return;
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    // the heart of M3: tell the server the last ball we have
    const url = `${proto}//${location.host}/ws?matchId=${matchId}&since=${lastSeq.current}`;
    const s = new WebSocket(url);
    ws.current = s;
    lastMsg.current = Date.now();

    s.onopen = () => { retry.current = 0; setStatus('live'); };

    s.onmessage = (ev) => {
      lastMsg.current = Date.now();
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.type === 'hb') return;
      if (m.type === 'ball') {
        if (m.seq <= lastSeq.current) return;          // already have it
        lastSeq.current = m.seq;
        setBalls((prev) => [...prev, m].slice(-200));
        loadScoreboard();
      } else if (m.type === 'commentary') {
        setCommentary((prev) => ({ ...prev, [m.seq]: m.text }));
      } else if (m.type === 'chat') {
        setChat((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m].slice(-100)));
      }
    };

    const lost = () => {
      if (closed.current || ws.current !== s) return;  // ignore events from old sockets
      ws.current = null;
      setStatus('reconnecting');
      const delay = Math.min(1000 * 2 ** retry.current, 10000);   // 1s, 2s, 4s ... 10s
      retry.current += 1;
      timer.current = setTimeout(connect, delay);
    };
    s.onclose = lost;
    s.onerror = () => s.close();
  }, [matchId, loadScoreboard]);

  // throw away a socket we no longer trust and reconnect quickly
  const drop = useCallback(() => {
    const s = ws.current;
    if (!s || closed.current) return;
    s.onopen = null; s.onmessage = null; s.onclose = null; s.onerror = null;
    try { s.close(); } catch { /* already dead */ }
    ws.current = null;
    setStatus('reconnecting');
    clearTimeout(timer.current);
    timer.current = setTimeout(connect, 500);
  }, [connect]);

  const start = useCallback(async () => {
    setStatus('connecting');
    try {
      const r = await fetch(`/api/matches/${matchId}/balls?since=0&limit=60`);
      if (!r.ok) throw new Error('bad response');
      const { balls: initial } = await r.json();
      setBalls(initial);
      lastSeq.current = initial.length ? initial[initial.length - 1].seq : 0;
      try {
        const h = await fetch(`/api/matches/${matchId}/chat`);
        if (h.ok) setChat((await h.json()).messages.map((x) => ({ ...x, type: 'chat' })));
      } catch { /* chat history is optional */ }
      loadScoreboard();
      connect();
    } catch {
      setStatus('error');
    }
  }, [matchId, connect, loadScoreboard]);

  useEffect(() => {
    closed.current = false;
    start();

    const wake = () => {
      if (closed.current) return;
      if (!ws.current || ws.current.readyState > 1) { clearTimeout(timer.current); connect(); }
    };
    const goOffline = () => drop();

    // the silence detector: catches dead connections that never fire "close"
    const watchdog = setInterval(() => {
      if (ws.current && Date.now() - lastMsg.current > STALE_MS) drop();
    }, 5000);

    window.addEventListener('online', wake);
    window.addEventListener('offline', goOffline);
    document.addEventListener('visibilitychange', wake);

    return () => {
      closed.current = true;
      clearTimeout(timer.current);
      clearInterval(watchdog);
      window.removeEventListener('online', wake);
      window.removeEventListener('offline', goOffline);
      document.removeEventListener('visibilitychange', wake);
      ws.current?.close();
    };
  }, [start, connect, drop]);

  const commentaryFor = (b) => commentary[b.seq] ?? b.commentary ?? '';
  return { balls, status, scoreboard, sbError, chat, commentaryFor, retry: start };
}