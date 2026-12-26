import { useState } from 'react';
import { api } from './api';

const EXAMPLES = ['Who is the top scorer?', 'What is the run rate?', 'How many wickets have fallen?'];

export default function AskPanel() {
  const [q, setQ] = useState('');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function ask(question) {
    const text = (question ?? q).trim();
    if (!text) return;
    setQ(text); setBusy(true); setError(''); setAnswer('');
    const r = await api('/api/matches/demo/ask', { method: 'POST', body: { question: text } });
    setBusy(false);
    if (r.ok) setAnswer(r.data.answer);
    else if (r.status === 429) setError('Too many questions. Please wait a moment.');
    else setError(r.data?.error || 'Could not get an answer. Try again.');
  }

  return (
    <section aria-label="Ask the match" className="card" id="ask">
      <h2>Ask the match</h2>
      <form onSubmit={(e) => { e.preventDefault(); ask(); }} className="row ask-row">
        <label className="grow" htmlFor="ask-question">Your question
          <input id="ask-question" name="question" value={q} onChange={(e) => setQ(e.target.value)} maxLength={300}
                 placeholder="e.g. Who is the top scorer?" />
        </label>
        <button type="submit" className="primary" disabled={busy || !q.trim()} aria-busy={busy}>
          {busy ? 'Thinking…' : 'Ask'}
        </button>
      </form>
      <div className="chips">
        {EXAMPLES.map((x) => <button key={x} type="button" className="chip" onClick={() => ask(x)}>{x}</button>)}
      </div>
      <div role="status" aria-live="polite">
        {answer && <p className="answer">{answer}</p>}
        {error && <p className="error">{error}</p>}
      </div>
    </section>
  );
}