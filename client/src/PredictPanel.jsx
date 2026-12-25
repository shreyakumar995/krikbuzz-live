import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import { CricketBat, EmptyPitch } from './CricketMarks';

const BUCKETS = ['0-5', '6-10', '11+'];
const OVERS = 10;   // must match OVERS_PER_INNINGS on the server

export default function PredictPanel({ auth, balls }) {
  const last = balls[balls.length - 1];
  const target = last && last.over + 1 < OVERS
    ? { innings: last.innings, over: last.over + 1 } : null;

  const [mine, setMine] = useState([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!auth.token) return;
    const r = await api('/api/matches/demo/predictions/mine', { token: auth.token });
    if (r.ok) setMine(r.data.predictions);
  }, [auth.token]);

  // refresh when a new over starts (points for the finished over may have arrived)
  useEffect(() => { load(); }, [load, last?.over, last?.game]);

  async function predict(bucket) {
    setBusy(true); setMsg('');
    const r = await api('/api/matches/demo/predictions', {
      method: 'POST', token: auth.token, body: { ...target, bucket } });
    setBusy(false);
    if (r.ok) { setMsg(`Locked in: ${bucket} for over ${target.over + 1}.`); load(); }
    else if (r.data?.code === 'locked') setMsg('Too late, that over has already started.');
    else if (r.data?.code === 'duplicate') setMsg('You already predicted this over.');
    else setMsg(r.data?.error || 'Could not save your prediction.');
    if (r.status === 401) auth.logout();
  }

  const already = target && mine.find((p) => p.innings === target.innings && p.over === target.over);
  const history = [...mine].reverse().slice(0, 5);

  return (
    <section aria-label="Predictions" className="card" id="predict">
      <h2>Predict the next over</h2>
      {!auth.user && <p>Log in to make predictions.</p>}
      {auth.user && !last && (
        <p className="empty-state">
          <EmptyPitch className="mark-pitch" />
          <span>Waiting for the match to start…</span>
        </p>
      )}
      {auth.user && last && !target && (
        <p className="empty-state">
          <CricketBat className="mark-bat" />
          <span>Predictions reopen when the next innings starts.</span>
        </p>
      )}
      {auth.user && target && (
        <>
          <p className="predict-q">How many runs in over {target.over + 1}?</p>
          <div className="row buckets" role="group" aria-label="Runs bucket">
            {BUCKETS.map((b) => (
              <button key={b} disabled={busy || !!already}
                      aria-pressed={already?.bucket === b}
                      className={already?.bucket === b ? 'chosen' : ''}
                      onClick={() => predict(b)}>{b}</button>
            ))}
          </div>
          {already && <p>Your pick for over {target.over + 1}: <strong>{already.bucket}</strong></p>}
        </>
      )}
      <p role="status" aria-live="polite">{msg}</p>
      {auth.user && history.length > 0 && (
        <ul className="plain">
          {history.map((p) => (
            <li key={`${p.innings}-${p.over}`}>
              Over {p.over + 1}: {p.bucket} {p.scored ? `→ ${p.points} pts` : '(pending)'}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}