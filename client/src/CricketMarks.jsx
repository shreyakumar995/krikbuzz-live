export function StadiumSilhouette({ className }) {
  return (
    <svg className={className} viewBox="0 0 640 72" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M0 72V46c28-4 46-16 78-18 22-1 36 8 58 8 18 0 30-10 52-10 24 0 34 12 58 12 20 0 32-11 54-11 26 0 38 13 62 13 22 0 34-9 56-9 30 0 42 14 72 14 28 0 44-12 74-13 26-1 48 8 76 10v30H0z" />
      <path fill="currentColor" d="M86 28h6v18h-6zm456 2h6v16h-6zM118 18h4v12h-4zm400 1h4v11h-4z" />
      <path fill="none" stroke="currentColor" strokeWidth="1.4" d="M90 18c18-10 36-10 54 0M496 19c18-10 36-10 54 0" />
    </svg>
  );
}

export function CricketBall({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <circle cx="24" cy="24" r="16" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path fill="none" stroke="currentColor" strokeWidth="1.2" d="M14 12c6 8 6 16 0 24M34 12c-6 8-6 16 0 24" />
      <path fill="none" stroke="currentColor" strokeWidth="1" d="M16 16h3M16 20h3M16 24h3M16 28h3M16 32h3M29 16h3M29 20h3M29 24h3M29 28h3M29 32h3" />
    </svg>
  );
}

export function CricketBat({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="none" stroke="currentColor" strokeWidth="1.6" d="M28 6l6 6-16 22-6-2 16-26z" />
      <path fill="none" stroke="currentColor" strokeWidth="1.6" d="M12 32l-4 8 6 2 4-8" />
    </svg>
  );
}

export function EmptyPitch({ className }) {
  return (
    <svg className={className} viewBox="0 0 64 40" aria-hidden="true" focusable="false">
      <ellipse cx="32" cy="22" rx="28" ry="14" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <rect x="28" y="12" width="8" height="20" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path stroke="currentColor" strokeWidth="1.2" d="M28 16h8M28 28h8" />
    </svg>
  );
}

export function TeamMark({ code }) {
  return <span className="team-mark" aria-hidden="true">{code}</span>;
}
