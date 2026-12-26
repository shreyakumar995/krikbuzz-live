import { useEffect, useRef, useState } from 'react';
import { api } from './api';

const EXAMPLES = ['Who is the top scorer?', 'What is the run rate?', 'How many wickets have fallen?'];
const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

function speak(text) {
  try {
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  } catch { /* speech is optional */ }
}

export default function AskPanel() {
  const [q, setQ] = useState('');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef(null);

  useEffect(() => () => {
    rec.current?.abort();
    try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
  }, []);

  async function ask(question, fromVoice = false) {
    const text = (question ?? q).trim();
    if (!text) return;
    setQ(text); setBusy(true); setError(''); setAnswer('');
    const r = await api('/api/matches/demo/ask', { method: 'POST', body: { question: text } });
    setBusy(false);
    if (r.ok) { setAnswer(r.data.answer); if (fromVoice) speak(r.data.answer); }
    else if (r.status === 429) setError('Too many questions. Please wait a moment.');
    else setError(r.data?.error || 'Could not get an answer. Try again.');
  }

  function listen() {
    if (listening) { rec.current?.stop(); return; }
    const r = new SR();
    r.lang = 'en-IN';
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onstart = () => { setListening(true); setError(''); };
    r.onend = () => setListening(false);
    r.onerror = (e) => {
      setListening(false);
      setError(e.error === 'not-allowed' ? 'Microphone permission was denied.'
        : e.error === 'no-speech' ? "I didn't hear anything. Try again."
        : 'Voice input failed. You can type your question instead.');
    };
    r.onresult = (e) => ask(e.results[0][0].transcript, true);
    rec.current = r;
    r.start();
  }

  return (
    <section id="ask" aria-label="Ask the match" className="card">
      <h2>Ask the match</h2>
      <form onSubmit={(e) => { e.preventDefault(); ask(); }} className="row">
        <label className="grow">
          <span className="sr">Your question</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={300}
                 placeholder="e.g. Who is the top scorer?" />
        </label>
        {SR && (
          <button type="button" onClick={listen} aria-pressed={listening}>
            {listening ? 'Listening…' : 'Speak'}
          </button>
        )}
        <button type="submit" disabled={busy || !q.trim()}>{busy ? 'Thinking…' : 'Ask'}</button>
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