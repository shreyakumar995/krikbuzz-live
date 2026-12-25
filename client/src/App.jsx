import { useEffect, useState } from 'react';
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

const NAV = [
  { id: 'scoreboard', label: 'Score' },
  { id: 'feed', label: 'Balls' },
  { id: 'predict', label: 'Predict' },
  { id: 'ask', label: 'Ask' },
  { id: 'chat', label: 'Chat' },
  { id: 'leaderboard', label: 'Table' },
  { id: 'summary', label: 'Summary' },
];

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
  const [section, setSection] = useState(() =>
    (typeof location !== 'undefined' && location.hash.slice(1)) || 'scoreboard');

  useEffect(() => {
    const sync = () => setSection(location.hash.slice(1) || 'scoreboard');
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  return (
    <div className="shell">
      <a href="#predict" className="skip">Skip to predictions</a>
      <header className="topbar">
        <div className="topbar-inner">
          <h1>Krikbuzz Live</h1>
          <p className={`status ${status}`} role="status" aria-live="polite">
            <span className="dot" aria-hidden="true" /> {STATUS[status]}
            {status === 'error' && <button onClick={retry}>Retry</button>}
          </p>
          <nav className="nav" aria-label="Match sections">
            {NAV.map((item) => (
              <a key={item.id} href={`#${item.id}`}
                 className={section === item.id ? 'active' : ''}
                 aria-current={section === item.id ? 'true' : undefined}>
                {item.label}
              </a>
            ))}
          </nav>
        </div>
        <p className="sr" role="status" aria-live="polite">
          {recent[0] ? `Over ${recent[0].over + 1}.${recent[0].ball_in_over}: ${commentaryFor(recent[0]) || recent[0].batter}` : ''}
        </p>
      </header>

      <main className="app">
        <div className="layout">
          <div className="col-main">
            <div className="match-strip" aria-label="Live matches">
              <article className="match-card">
                <div className="match-card-top">
                  <span className="match-name">Demo Match: India vs Australia</span>
                  {status === 'live' && <span className="live-tag">Live</span>}
                </div>
                {innings.length > 0 ? (
                  <p className="match-card-score">
                    {innings[innings.length - 1].runs}/{innings[innings.length - 1].wickets}
                    <span> ({innings[innings.length - 1].overs} ov)</span>
                  </p>
                ) : (
                  <p className="match-card-score muted">Score pending</p>
                )}
              </article>
            </div>

            <section aria-label="Scoreboard" className="card match-detail" id="scoreboard">
              <h2>Scoreboard</h2>
              <div className="match-detail-head">
                <p className="match-detail-name">Demo Match: India vs Australia</p>
                {status === 'live' && <span className="live-tag">Live</span>}
              </div>

              {!scoreboard && !sbError && status !== 'error' && <p>Loading score…</p>}
              {sbError && !scoreboard && <p role="alert">Could not load the score. It will retry with the next ball.</p>}
              {scoreboard && innings.length === 0 && <p>The match has not started yet.</p>}
              {innings.length > 0 && (
                <div className="table-wrap">
                  <table className="scorecard">
                    <thead>
                      <tr>
                        <th>Innings</th>
                        <th>Score</th>
                        <th>Overs</th>
                        <th>RR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {innings.map((i) => (
                        <tr key={i.innings}>
                          <td>{i.innings}</td>
                          <td className="score-cell">{i.runs}/{i.wickets}</td>
                          <td>{i.overs}</td>
                          <td>{i.runRate}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section aria-label="Ball by ball" className="card feed-card" id="feed">
              <h2>Ball by ball</h2>
              {recent.length === 0 && status !== 'error' && <p>No balls yet. The next one is coming up.</p>}
              <ol className="feed">
                {recent.slice(0, 40).map((b) => (
                  <li key={b.seq}>
                    <span className={`ball r${b.is_wicket ? 'w' : b.runs}`} aria-label={`${b.runs} runs${b.is_wicket ? ', wicket' : ''}${b.extra_type ? ', ' + b.extra_type : ''}`}>
                      {ballLabel(b)}
                    </span>
                    <span className="ov">{b.over + 1}.{b.ball_in_over}</span>
                    <span className="text">
                      {commentaryFor(b) || `${b.bowler} to ${b.batter}`}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <aside className="col-side">
            <AuthPanel auth={auth} />
            <PredictPanel auth={auth} balls={balls} />
            <AskPanel />
            <ChatPanel auth={auth} chat={chat} />
            <Leaderboard me={auth.user} />
            <SummaryPanel />
          </aside>
        </div>
      </main>
    </div>
  );
}