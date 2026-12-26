import { useEffect, useMemo, useState } from 'react';
import { useMatchFeed } from './useMatchFeed';

import { useAuth } from './useAuth';
import AuthPanel from './AuthPanel';
import PredictPanel from './PredictPanel';
import Leaderboard from './Leaderboard';
import AskPanel from './AskPanel';
import ChatPanel from './ChatPanel';
import SummaryPanel from './SummaryPanel';
import { useOnline } from './useOnline'; 
import { useWicketAlerts } from './useWicketAlerts';
import { CricketBall, EmptyPitch, PitchLane, TeamMark } from './CricketMarks';
import './index.css';

const STATUS = {
  connecting: 'Connecting…',
  live: 'Live',
  reconnecting: 'Connection lost. Catching up…',
  error: 'Could not load the match.',
};

const NAV = [
  { id: 'scoreboard', label: 'Score' },
  { id: 'info', label: 'Match' },
  { id: 'ask', label: 'Ask' },
  { id: 'feed', label: 'Balls' },
  { id: 'chat', label: 'Chat' },
  { id: 'leaderboard', label: 'Table' },
  { id: 'summary', label: 'Summary' },
  { id: 'offline', label: 'Offline' },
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

function sidesFor(inningsNo) {
  return inningsNo % 2 === 1
    ? { batting: 'India', battingCode: 'IND', bowling: 'Australia', bowlingCode: 'AUS' }
    : { batting: 'Australia', battingCode: 'AUS', bowling: 'India', bowlingCode: 'IND' };
}

function oversFromLegal(legal) {
  return `${Math.floor(legal / 6)}.${legal % 6}`;
}

function legalFromOvers(overs) {
  const [whole, part] = String(overs).split('.');
  return Number(whole) * 6 + Number(part || 0);
}

function teamScore(inningsList, inningsNo) {
  const row = inningsList.find((i) => i.innings === inningsNo);
  return row ? `${row.runs}/${row.wickets}` : null;
}

function batterFigures(balls, inningsNo, name) {
  const faced = balls.filter((b) => b.innings === inningsNo && b.batter === name);
  return {
    runs: faced.reduce((sum, b) => sum + (b.runs || 0), 0),
    balls: faced.filter((b) => b.is_legal).length,
  };
}

function bowlerFigures(balls, inningsNo, name) {
  const spell = balls.filter((b) => b.innings === inningsNo && b.bowler === name);
  const legal = spell.filter((b) => b.is_legal).length;
  return {
    wickets: spell.filter((b) => b.is_wicket).length,
    runs: spell.reduce((sum, b) => sum + (b.runs || 0) + (b.extra_runs || 0), 0),
    overs: oversFromLegal(legal),
  };
}

function groupByOver(ballsNewestFirst) {
  const groups = [];
  for (const ball of ballsNewestFirst) {
    const key = `${ball.game}-${ball.innings}-${ball.over}`;
    const last = groups[groups.length - 1];
    if (!last || last.key !== key) {
      groups.push({
        key,
        game: ball.game,
        innings: ball.innings,
        over: ball.over,
        balls: [ball],
      });
    } else {
      last.balls.push(ball);
    }
  }
  return groups.map((group) => ({
    ...group,
    runs: group.balls.reduce((sum, b) => sum + (b.runs || 0) + (b.extra_runs || 0), 0),
  }));
}

export default function App() {
  const auth = useAuth();
  const online = useOnline();
  const { balls, status, scoreboard, sbError, chat, commentaryFor, retry } = useMatchFeed('demo');
  const wicket = useWicketAlerts(balls);
  const innings = scoreboard?.innings ?? [];
  const game = scoreboard?.game ?? null;
  const current = innings.length ? innings[innings.length - 1] : null;
  const currentInnings = current?.innings ?? null;
  const first = innings.find((i) => i.innings === 1) || null;
  const gameBalls = useMemo(
    () => (game == null ? balls : balls.filter((b) => b.game === game)),
    [balls, game],
  );
  const recent = useMemo(() => [...gameBalls].reverse(), [gameBalls]);
  const currentBalls = useMemo(
    () => (currentInnings ? gameBalls.filter((b) => b.innings === currentInnings) : []),
    [gameBalls, currentInnings],
  );
  const latest = currentBalls.length ? currentBalls[currentBalls.length - 1] : null;
  const sides = currentInnings ? sidesFor(currentInnings) : sidesFor(1);
  const batter = latest ? batterFigures(currentBalls, currentInnings, latest.batter) : null;
  const bowler = latest ? bowlerFigures(currentBalls, currentInnings, latest.bowler) : null;
  const thisOver = latest
    ? currentBalls.filter((b) => b.over === latest.over)
    : [];
  const overGroups = useMemo(() => groupByOver(recent.slice(0, 48)), [recent]);
  const indiaScore = teamScore(innings, 1);
  const australiaScore = teamScore(innings, 2);
  const chase = current?.innings === 2 && first
    ? {
        target: first.runs + 1,
        need: Math.max(0, first.runs + 1 - current.runs),
        ballsLeft: Math.max(0, 60 - legalFromOvers(current.overs)),
      }
    : null;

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
        <div className="wrap topbar-inner">
          <div className="brand">
            <h1>Krikbuzz Live</h1>
            <p className="brand-sub">Match centre</p>
          </div>
          <nav className="nav" aria-label="Match sections">
            {NAV.map((item) => (
              <a key={item.id} href={`#${item.id}`}
                 className={section === item.id ? 'active' : ''}
                 aria-current={section === item.id ? 'true' : undefined}>
                {item.label}
              </a>
            ))}
          </nav>
          <p className={`status ${status}`} role="status" aria-live="polite">
            <span className="dot" aria-hidden="true" /> {STATUS[status]}
            {status === 'error' && <button onClick={retry}>Retry</button>}
          </p>
        </div>
        <p className="sr" role="status" aria-live="polite">
          {latest ? `Over ${latest.over + 1}.${latest.ball_in_over}: ${commentaryFor(latest) || latest.batter}` : ''}
        </p>
      </header>

      <main className="wrap app">
        <section aria-label="Scoreboard" className="scoreboard" id="scoreboard">
          <div className="scoreboard-top">
            <h2>Demo Match</h2>
            <div className="scoreboard-actions">
              {wicket.supported && (
                <button type="button" className="alert-toggle" onClick={wicket.toggle}
                        aria-pressed={wicket.enabled} disabled={wicket.denied}>
                  {wicket.denied ? 'Alerts blocked in browser settings'
                    : wicket.enabled ? 'Wicket alerts: on' : 'Turn on wicket alerts'}
                </button>
              )}
              {status === 'live' && <span className="live-tag">Live</span>}
            </div>
          </div>

          {!scoreboard && !sbError && status !== 'error' && (
            <div className="loading-state" aria-busy="true" aria-live="polite">
              <span className="sr">Loading score</span>
              <div>
                <span className="skeleton wide" />
                <span className="skeleton mid" />
              </div>
            </div>
          )}
          {sbError && !scoreboard && <p role="alert">Could not load the score. It will retry with the next ball.</p>}
          {scoreboard && innings.length === 0 && (
            <p className="empty-state">
              <EmptyPitch className="mark-pitch" />
              <span>The match has not started yet.</span>
            </p>
          )}

          {current && (
            <>
              <div className="score-hero">
                <div className={`side ${current.innings === 1 ? 'batting' : ''}`}>
                  <TeamMark code="IND" />
                  <div>
                    <p className="side-name">India</p>
                    <p className="side-role">
                      {current.innings === 1 ? 'Batting' : `First innings ${indiaScore}`}
                    </p>
                  </div>
                </div>
                <div className="score-mid">
                  <p className="innings-label">{sides.batting} batting</p>
                  <p className="live-score" key={`${current.innings}-${current.runs}-${current.wickets}`}>
                    {current.runs}<span>/{current.wickets}</span>
                  </p>
                  <p className="live-meta">{current.overs} ov · RR {current.runRate}</p>
                </div>
                <div className={`side right ${current.innings === 2 ? 'batting' : ''}`}>
                  <div>
                    <p className="side-name">Australia</p>
                    <p className="side-role">
                      {current.innings === 2 ? 'Batting' : (australiaScore ? `Innings ${australiaScore}` : 'Yet to bat')}
                    </p>
                  </div>
                  <TeamMark code="AUS" />
                </div>
              </div>

              {latest && batter && bowler && (
                <div className="crease">
                  <div>
                    <p className="crease-label">Batting · {sides.batting}</p>
                    <p className="crease-name">{latest.batter}</p>
                    <p className="crease-fig">{batter.runs} ({batter.balls})</p>
                  </div>
                  <div>
                    <p className="crease-label">Bowling · {sides.bowling}</p>
                    <p className="crease-name">{latest.bowler}</p>
                    <p className="crease-fig">{bowler.wickets}/{bowler.runs} ({bowler.overs})</p>
                  </div>
                  <div className="this-over">
                    <p className="crease-label">This over</p>
                    <ol className="over-pips" aria-label={`Deliveries in over ${latest.over + 1}`}>
                      {thisOver.map((b) => (
                        <li key={b.seq}>
                          <span className={`ball r${b.is_wicket ? 'w' : b.runs}`}
                                aria-label={`${ballLabel(b)}, ${b.over + 1}.${b.ball_in_over}`}>
                            {ballLabel(b)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        <section className="grid-12 match-info" id="info" aria-label="Match information">
          <div className="span-8 panel">
            <h2>Match information</h2>
            {chase && (
              <p className="chase">
                {sides.batting} need {chase.need} off {chase.ballsLeft} balls. Target {chase.target}.
              </p>
            )}
            {latest && (
              <>
                <PitchLane key={latest.seq} event={ballEvent(latest)} />
                <p className="last-ball">
                  {commentaryFor(latest) || `${latest.bowler} to ${latest.batter}`}
                </p>
              </>
            )}
            {innings.length > 0 && (
              <div className="table-wrap">
                <table className="scorecard">
                  <thead>
                    <tr>
                      <th>Innings</th>
                      <th>Team</th>
                      <th>Score</th>
                      <th>Overs</th>
                      <th>RR</th>
                    </tr>
                  </thead>
                  <tbody>
                    {innings.map((i) => (
                      <tr key={i.innings}>
                        <td>{i.innings}</td>
                        <td>{sidesFor(i.innings).batting}</td>
                        <td className="score-cell">{i.runs}/{i.wickets}</td>
                        <td>{i.overs}</td>
                        <td>{i.runRate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <div className="span-4 stack">
            <AuthPanel auth={auth} />
            <PredictPanel auth={auth} balls={balls} />
          </div>
        </section>

        <section className="grid-12" aria-label="Ask and leaderboard">
          <div className="span-7"><AskPanel /></div>
          <div className="span-5"><Leaderboard me={auth.user} /></div>
        </section>

        <section aria-label="Ball by ball" className="panel feed-card" id="feed">
          <h2>Ball by ball</h2>
          {recent.length === 0 && status !== 'error' && (
            <p className="empty-state">
              <CricketBall className="mark-ball" />
              <span>No balls yet. The next one is coming up.</span>
            </p>
          )}
          <div className="overs">
            {overGroups.map((group, gi) => (
              <article key={group.key} className="over-block">
                <header className="over-head">
                  <h3>Over {group.over + 1}</h3>
                  <p>Innings {group.innings} · {group.runs} runs</p>
                </header>
                {!online && (
        <p className="offline" role="status">
          You're offline. Showing the last saved scorecard. Live updates resume when you reconnect.
        </p>
      )}
                <ol className="feed">
                  {group.balls.map((b, i) => (
                    <li key={b.seq}
                        className={[
                          gi === 0 && i === 0 ? 'fresh' : '',
                          b.runs === 4 || b.runs === 6 ? 'boundary' : '',
                          b.is_wicket ? 'wicket' : '',
                        ].filter(Boolean).join(' ')}>
                      <span className={`ball r${b.is_wicket ? 'w' : b.runs}`}
                            aria-label={`${b.runs} runs${b.is_wicket ? ', wicket' : ''}${b.extra_type ? ', ' + b.extra_type : ''}`}>
                        {ballLabel(b)}
                      </span>
                      <span className="ov">{b.over + 1}.{b.ball_in_over}</span>
                      <span className="text">
                        {commentaryFor(b) || `${b.bowler} to ${b.batter}`}
                      </span>
                    </li>
                  ))}
                </ol>
              </article>
            ))}
          </div>
        </section>

        <section className="grid-12" aria-label="Fan zone and insights">
          <div className="span-7"><ChatPanel auth={auth} chat={chat} /></div>
          <div className="span-5"><SummaryPanel /></div>
        </section>
      </main>
    </div>
  );
}
