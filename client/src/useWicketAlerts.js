import { useEffect, useRef, useState } from 'react';

const KEY = 'krikbuzz_wicket_alerts';
const supported = typeof window !== 'undefined' && 'Notification' in window;

function remembered() {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}
function remember(on) {
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* private mode */ }
}

async function notify(b) {
  const title = 'WICKET!';
  const options = {
    body: `${b.bowler} gets ${b.batter} (over ${b.over + 1}.${b.ball_in_over})`,
    icon: '/icon-192.png',
    tag: `wicket-${b.seq}`,
  };
  try {
    // the service worker version also works on mobile and in the installed PWA
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) return reg.showNotification(title, options);
    new Notification(title, options);
  } catch { /* notifications are a bonus, never break the page */ }
}

export function useWicketAlerts(balls) {
  const [enabled, setEnabled] = useState(
    () => supported && Notification.permission === 'granted' && remembered());
  const [denied, setDenied] = useState(supported && Notification.permission === 'denied');
  const seen = useRef(null);                 // last ball seq we have already looked at

  const last = balls[balls.length - 1];
  useEffect(() => {
    if (!last) return;
    if (seen.current === null) { seen.current = last.seq; return; }   // first load: never alert
    if (last.seq <= seen.current) return;
    seen.current = last.seq;
    const fresh = Date.now() - new Date(last.created_at).getTime() < 30000;  // skip replayed old balls
    if (enabled && last.is_wicket && fresh) notify(last);
  }, [last?.seq]);   // eslint-disable-line react-hooks/exhaustive-deps

  async function toggle() {
    if (enabled) { setEnabled(false); remember(false); return; }
    const p = await Notification.requestPermission();
    if (p === 'granted') { setEnabled(true); remember(true); setDenied(false); }
    else if (p === 'denied') setDenied(true);
  }

  return { supported, enabled, denied, toggle };
}