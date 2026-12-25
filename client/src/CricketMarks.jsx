export function StadiumNight({ className }) {
  return (
    <svg className={className} viewBox="0 0 640 128" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="floodL" cx="0%" cy="0%" r="78%">
          <stop offset="0%" stopColor="#F6F1D8" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#F6F1D8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="floodR" cx="100%" cy="0%" r="78%">
          <stop offset="0%" stopColor="#F6F1D8" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#F6F1D8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="nightFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#131313" stopOpacity="0" />
          <stop offset="70%" stopColor="#131313" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#131313" stopOpacity="0.72" />
        </linearGradient>
      </defs>
      <rect width="640" height="128" fill="#102018" />
      <ellipse cx="48" cy="0" rx="150" ry="78" fill="url(#floodL)" />
      <ellipse cx="592" cy="0" rx="150" ry="78" fill="url(#floodR)" />
      <g fill="#3A433C">
        <rect x="28" y="16" width="5" height="46" />
        <rect x="607" y="16" width="5" height="46" />
        <rect x="18" y="12" width="26" height="7" rx="1" />
        <rect x="596" y="12" width="26" height="7" rx="1" />
      </g>
      <g fill="#F2E7B0" fillOpacity="0.85">
        <circle cx="24" cy="15.5" r="1.5" />
        <circle cx="31" cy="15.5" r="1.5" />
        <circle cx="38" cy="15.5" r="1.5" />
        <circle cx="602" cy="15.5" r="1.5" />
        <circle cx="609" cy="15.5" r="1.5" />
        <circle cx="616" cy="15.5" r="1.5" />
      </g>
      <g fill="#4A564C">
        {Array.from({ length: 36 }, (_, i) => (
          <circle key={i} cx={16 + i * 17.5} cy={54 + (i % 4)} r="2.2" />
        ))}
      </g>
      <ellipse cx="320" cy="128" rx="286" ry="42" fill="#163524" fillOpacity="0.7" />
      <ellipse cx="320" cy="128" rx="248" ry="32" fill="#1B4330" fillOpacity="0.55" />
      <ellipse cx="320" cy="128" rx="198" ry="24" fill="none" stroke="#218C52" strokeOpacity="0.38" />
      <rect x="300" y="108" width="40" height="22" rx="1" fill="#C4B08A" fillOpacity="0.28" />
      <path d="M300 114h40M300 124h40" stroke="#F2F2F2" strokeOpacity="0.18" />
      <rect width="640" height="128" fill="url(#nightFade)" />
    </svg>
  );
}

export function PitchLane({ event }) {
  return (
    <div className={`pitch-lane evt-${event}`} aria-hidden="true">
      <svg viewBox="0 0 640 48" preserveAspectRatio="none" focusable="false">
        <rect width="640" height="48" fill="#1B4330" />
        <rect y="6" width="640" height="36" fill="#246B42" />
        <rect x="22" y="13" width="596" height="22" rx="2" fill="#C4B08A" />
        <path d="M54 13v22M586 13v22" stroke="#F4F1EA" strokeWidth="1.7" />
        <path d="M46 19v10M50 19v10M54 19v10M586 19v10M590 19v10M594 19v10" stroke="#EDE6D6" strokeWidth="1.15" />
        <path d="M62 24h18M560 24h18" stroke="#F4F1EA" strokeOpacity="0.55" />
      </svg>
      <span className="bowl-trail" />
      <span className="bowl-ball" />
    </div>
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
