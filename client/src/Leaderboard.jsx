import { useEffect, useState } from 'react';
import { api } from './api';
import { CricketBat } from './CricketMarks';

export default function Leaderboard({ me }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    async function load() {
      const r = await api('/api/matches/demo/leaderboard');
      if (!alive) return;
      if (r.ok) { setRows(r.data.leaderboard); setError(false); } else setError(true);
    }
    load();
    const t = setInterval(load, 8000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  return (
    <section aria-label="Leaderboard" className="card" id="leaderboard">
      <h2>Leaderboard</h2>
      {error && <p role="alert">Could not load the leaderboard. Retrying…</p>}
      {!rows && !error && (
        <div className="loading-state" aria-busy="true" aria-live="polite">
          <span className="sr">Loading leaderboard</span>
          <div>
            <span className="skeleton wide" />
            <span className="skeleton mid" />
          </div>
        </div>
      )}
      {rows && rows.length === 0 && (
        <p className="empty-state">
          <CricketBat className="mark-bat" />
          <span>No scored predictions yet. Be the first!</span>
        </p>
      )}
      {rows && rows.length > 0 && (
        <table className="board">
          <thead><tr><th>#</th><th>Fan</th><th>Points</th></tr></thead>
          <tbody>
            {rows.slice(0, 10).map((r) => (
              <tr key={r.userId} className={r.userId === me?.id ? 'me' : ''}>
                <td className="rank">{r.rank}</td><td>{r.name}</td><td>{r.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}