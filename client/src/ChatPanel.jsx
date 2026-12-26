import { useEffect, useRef, useState } from 'react';
import { api } from './api';
import { CricketBall } from './CricketMarks';

export default function ChatPanel({ auth, chat }) {
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const listRef = useRef(null);

  // keep the newest message in view
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chat.length]);

  async function send(e) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setBusy(true); setMsg('');
    const r = await api('/api/matches/demo/chat', { method: 'POST', token: auth.token, body: { text: t } });
    setBusy(false);
    if (r.ok) { setText(''); return; }                 // the message arrives over the WebSocket
    if (r.status === 429) setMsg(`Slow down. Try again in ${r.data?.retryAfter ?? 10} seconds.`);
    else if (r.status === 422) setMsg('That message was blocked. Please keep the chat friendly.');
    else if (r.status === 401) { setMsg('Your session expired. Please log in again.'); auth.logout(); }
    else setMsg(r.data?.error || 'Could not send your message.');
  }

  return (
    <section aria-label="Fan chat" className="card" id="chat">
      <h2>Fan chat</h2>
      <div ref={listRef} className="chatlist" role="log" aria-live="polite" aria-label="Chat messages" tabIndex={0}>
        {chat.length === 0 && (
          <p className="empty-state">
            <CricketBall className="mark-ball" />
            <span>No messages yet. Say something!</span>
          </p>
        )}
        {chat.map((m) => (
          <p key={m.id} className={m.userId === auth.user?.id ? 'mine' : ''}>
            <strong>{m.name}</strong> {m.text}
          </p>
        ))}
      </div>
      {auth.user ? (
        <form onSubmit={send} className="row chat-row">
          <label className="grow" htmlFor="chat-message">Message
            <input id="chat-message" name="message" value={text} onChange={(e) => setText(e.target.value)} maxLength={280}
                   placeholder="Cheer for your team…" autoComplete="off" />
          </label>
          <button type="submit" className="primary" disabled={busy || !text.trim()} aria-busy={busy}>
            {busy ? 'Sending…' : 'Send'}
          </button>
        </form>
      ) : (
        <p>Log in to join the chat.</p>
      )}
      <p role="status" aria-live="polite" className="error">{msg}</p>
    </section>
  );
}