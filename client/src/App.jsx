import { useEffect, useState } from 'react';
import { useMatchFeed } from './useMatchFeed';
import { useAuth } from './useAuth';
import AuthPanel from './AuthPanel';
import PredictPanel from './PredictPanel';
import Leaderboard from './Leaderboard';
import AskPanel from './AskPanel';
import ChatPanel from './ChatPanel';
import SummaryPanel from './SummaryPanel';
import { CricketBall, EmptyPitch, PitchLane, StadiumNight, TeamMark } from './CricketMarks';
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

function ballEvent(b) {
  if (!b) return '0';
  if (b.is_wicket) return 'w';
  if (b.runs === 6) return '6';
  if (b.runs === 4) return '4';
  if (b.runs === 3) return '3';
  if (b.runs === 2) return '2';
  if (b.runs === 1) return '1';
  return '0';
}

export default function App() {
  const auth = useAuth();
  const { balls, status, scoreboard,sbError,chat, commentaryFor, retry } = useMatchFeed('demo');
  const innings = scoreboard?.innings ?? [];
  const current = innings.length ? innings[innings.length - 1] : null;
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
        <div className="band band-hero">
            <section aria-label="Scoreboard" className="card match-detail pitch-panel" id="scoreboard">
              <StadiumNight className="stadium-scene" />
              <h2>Scoreboard</h2>
              <p className="match-detail-kicker">Demo Match</p>
              <div className="match-detail-head">
                <p className="match-detail-name">
                  <TeamMark code="IND" />
                  India
                  <span className="vs">vs</span>
                  Australia
                  <TeamMark code="AUS" />
                </p>
                {status === 'live' && <span className="live-tag">Live</span>}
              </div>

              {!scoreboard && !sbError && status !== 'error' && <p>Loading score…</p>}
              {sbError && !scoreboard && <p role="alert">Could not load the score. It will retry with the next ball.</p>}
              {scoreboard && innings.length === 0 && (
                <p className="empty-state">
                  <EmptyPitch className="mark-pitch" />
                  <span>The match has not started yet.</span>
                </p>
              )}
              {current && (
                <div className="stadium-board">
                  <p className="stadium-kicker">Innings {current.innings}</p>
                  <p className="stadium-score" key={`${current.innings}-${current.runs}-${current.wickets}`}>
                    {current.runs}<span>/{current.wickets}</span>
                  </p>
                  <p className="stadium-meta">{current.overs} ov · RR {current.runRate}</p>
                  {recent[0] && <PitchLane key={recent[0].seq} event={ballEvent(recent[0])} />}
                </div>
              )}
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

          <div className="hero-side">
            <div className="match-strip" aria-label="Live matches">
              <article className="match-card">
                <div className="match-card-top">
                  <span className="match-name">Demo Match</span>
                  {status === 'live' && <span className="live-tag">Live</span>}
                </div>
                <div className="match-card-teams">
                  <span><TeamMark code="IND" /> India</span>
                  <span className="vs">vs</span>
                  <span>Australia <TeamMark code="AUS" /></span>
                </div>
                {current ? (
                  <p className="match-card-score" key={`${current.innings}-${current.runs}-${current.wickets}-${current.overs}`}>
                    {current.runs}/{current.wickets}
                    <span> ({current.overs} ov)</span>
                  </p>
                ) : (
                  <p className="match-card-score muted empty-inline">
                    <CricketBall className="mark-ball" />
                    Score pending
                  </p>
                )}
              </article>
            </div>
            <AuthPanel auth={auth} />
            <PredictPanel auth={auth} balls={balls} />
          </div>
        </div>

        <p className="band-label">Match tools</p>
        <div className="band band-two">
          <AskPanel />
          <Leaderboard me={auth.user} />
        </div>

        <p className="band-label">Ball by ball</p>
        <div className="band">
            <section aria-label="Ball by ball" className="card feed-card" id="feed">
              <h2>Ball by ball</h2>
              {recent.length === 0 && status !== 'error' && (
                <p className="empty-state">
                  <CricketBall className="mark-ball" />
                  <span>No balls yet. The next one is coming up.</span>
                </p>
              )}
              <ol className="feed">
                {recent.slice(0, 40).map((b, i) => (
                  <li key={b.seq} className={i === 0 ? `fresh evt-${ballEvent(b)}` : ''}>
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

        <p className="band-label">Fan zone and insights</p>
        <div className="band band-two">
          <ChatPanel auth={auth} chat={chat} />
          <SummaryPanel />
        </div>
      </main>
    </div>
  );
}
