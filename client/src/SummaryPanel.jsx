import { useEffect, useState } from 'react';
import { api } from './api';

export default function SummaryPanel() {
  const [items, setItems] = useState(null);

  useEffect(() => {
    let alive = true;
    async function load() {
      const r = await api('/api/matches/demo/summaries');
      if (alive && r.ok) setItems(r.data.summaries);
    }
    load();
    const t = setInterval(load, 10000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  if (!items || items.length === 0) return null;   // nothing until an innings has finished

  return (
    <section aria-label="Innings summaries" className="card pitch-panel" id="summary">
      <h2>Innings summary</h2>
      {items.map((s) => (
        <div key={`${s.game}-${s.innings}`} className="summary-block">
          <h3>Innings {s.innings}</h3>
          <ul className="summary-list">{s.highlights.map((h, i) => <li key={i}>{h}</li>)}</ul>
        </div>
      ))}
    </section>
  );
}