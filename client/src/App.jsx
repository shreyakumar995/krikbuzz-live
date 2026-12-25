import { useMatchFeed } from './useMatchFeed';
import { useAuth } from './useAuth';
import AuthPanel from './AuthPanel';
import PredictPanel from './PredictPanel';
import Leaderboard from './Leaderboard';
import AskPanel from './AskPanel';
import ChatPanel from './ChatPanel';
import SummaryPanel from './SummaryPanel';
import './index.css';

const STATUS = {
  connecting: 'Connecting…',
  live: 'Live',
  reconnecting: 'Connection lost. Catching up…',
  error: 'Could not load the match.',
};

function ballLabel(b) {
  if (b.is_wicket) return 'W';
  if (b.extra_type === 'wide') return 'Wd';
  if (b.extra_type === 'noball') return 'Nb';
  return String(b.runs);
}

export default function App() {
  const auth = useAuth();
  const { balls, status, scoreboard,sbError,chat, commentaryFor, retry } = useMatchFeed('demo');
  const innings = scoreboard?.innings ?? [];
  const recent = [...balls].reverse();

  return (
    <main className="app">
      <header>
        <h1>Krikbuzz Live</h1>
        
        <p className={`status ${status}`} role="status" aria-live="polite">
          <span className="dot" aria-hidden="true" /> {STATUS[status]}
          {status === 'error' && <button onClick={retry}>Retry</button>}
          <a href="#predict" className="skip">Skip to predictions</a>
      <p className="sr" role="status" aria-live="polite">
        {recent[0] ? `Over ${recent[0].over + 1}.${recent[0].ball_in_over}: ${commentaryFor(recent[0]) || recent[0].batter}` : ''}
      </p>
        </p>
      </header>

      <AuthPanel auth={auth} />

      <section aria-label="Scoreboard" className="card">
        <h2>Scoreboard</h2>
        
        {!scoreboard && !sbError && status !== 'error' && <p>Loading score…</p>}
        {sbError && !scoreboard && <p role="alert">Could not load the score. It will retry with the next ball.</p>}
        {scoreboard && innings.length === 0 && <p>The match has not started yet.</p>}
        {innings.map((i) => (
          <p key={i.innings} className="score">
            <strong>Innings {i.innings}</strong>: {i.runs}/{i.wickets}
            <span> ({i.overs} ov, RR {i.runRate})</span>
          </p>
        ))}
      </section>

      <section aria-label="Ball by ball" className="card">
        <h2>Ball by ball</h2>
        {recent.length === 0 && status !== 'error' && <p>No balls yet. The next one is coming up.</p>}
        <ol className="feed">
          {recent.slice(0, 40).map((b) => (
            <li key={b.seq}>
              <span className={`ball r${b.is_wicket ? 'w' : b.runs}`} aria-label={`${b.runs} runs${b.is_wicket ? ', wicket' : ''}${b.extra_type ? ', ' + b.extra_type : ''}`}>
                {ballLabel(b)}
              </span>
              <span className="text">
                <small>Over {b.over + 1}.{b.ball_in_over}</small>
                {commentaryFor(b) || `${b.bowler} to ${b.batter}`}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <PredictPanel auth={auth} balls={balls} />
      <AskPanel />
      <ChatPanel auth={auth} chat={chat} />
      <Leaderboard me={auth.user} />
      <SummaryPanel />
    </main>
  );
}