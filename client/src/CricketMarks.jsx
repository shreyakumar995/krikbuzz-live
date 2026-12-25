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
      <rect width="640" height="128" fill="#0E1A14" />
      <path d="M0 40 Q320 18 640 40 V70 Q320 50 0 70Z" fill="#1A211C" />
      <path d="M0 58 Q320 38 640 58 V84 Q320 66 0 84Z" fill="#161D18" />
      <path d="M0 40 Q320 18 640 40M0 58 Q320 38 640 58M0 70 Q320 50 0 70" fill="none" stroke="#2E3A31" strokeWidth="0.8" />
      <g fill="#56635A">
        {Array.from({ length: 44 }, (_, i) => (
          <circle key={`a${i}`} cx={8 + i * 14.4} cy={44 - Math.sin((i / 43) * Math.PI) * 18 + (i % 3)} r="1.8" />
        ))}
      </g>
      <g fill="#46524A">
        {Array.from({ length: 48 }, (_, i) => (
          <circle key={`b${i}`} cx={6 + i * 13.2} cy={63 - Math.sin((i / 47) * Math.PI) * 16 + (i % 2)} r="1.7" />
        ))}
      </g>
      <g fill="#E5B94F" fillOpacity="0.35">
        {[66, 148, 232, 318, 404, 488, 570].map((x) => (
          <circle key={x} cx={x} cy={80 - Math.sin((x / 640) * Math.PI) * 14} r="1.2" />
        ))}
      </g>
      <ellipse cx="320" cy="132" rx="300" ry="44" fill="#1A4A2F" />
      <ellipse cx="320" cy="132" rx="270" ry="36" fill="#21593A" />
      <ellipse cx="320" cy="132" rx="290" ry="40" fill="none" stroke="#F2F2F2" strokeOpacity="0.22" strokeDasharray="3 4" />
      <ellipse cx="320" cy="132" rx="150" ry="22" fill="none" stroke="#F2F2F2" strokeOpacity="0.14" />
      <rect x="306" y="112" width="28" height="20" rx="1" fill="#B89C6E" fillOpacity="0.55" />
      <path d="M306 117h28M306 127h28" stroke="#F2F2F2" strokeOpacity="0.35" />
      <polygon points="210,18 150,128 300,128" fill="url(#floodL)" opacity="0.35" />
      <polygon points="610,20 510,128 640,128" fill="url(#floodR)" opacity="0.5" />
      <ellipse cx="210" cy="8" rx="150" ry="70" fill="url(#floodL)" />
      <ellipse cx="610" cy="10" rx="160" ry="80" fill="url(#floodR)" />
      <g className="tower-inner">
        <rect x="208" y="14" width="3" height="26" fill="#3A433C" />
        <rect x="198" y="5" width="23" height="9" rx="1" fill="#3A433C" />
        {[202, 208, 214].map((x) => (
          <g key={x} fill="#FFF4CF">
            <circle cx={x} cy="8" r="1.5" />
            <circle cx={x} cy="11.5" r="1.5" />
          </g>
        ))}
      </g>
      <g fill="#3A433C">
        <rect x="608" y="16" width="4" height="40" />
        <rect x="596" y="8" width="28" height="10" rx="1" />
      </g>
      <g fill="#FFF4CF">
        {[600, 606, 612, 618].map((x) => (
          <g key={x}>
            <circle cx={x} cy="11" r="1.6" />
            <circle cx={x} cy="15" r="1.6" />
          </g>
        ))}
      </g>
      <rect width="640" height="128" fill="url(#nightFade)" />
    </svg>
  );
}

export function PitchLane({ event }) {
  return (
    <div className={`pitch-lane evt-${event}`} aria-hidden="true">
      <svg viewBox="0 0 640 48" preserveAspectRatio="none" focusable="false">
        <rect width="640" height="48" fill="#1E5536" />
        {Array.from({ length: 16 }, (_, i) => (
          <rect key={i} x={i * 40} width="20" height="48" fill="#24633F" />
        ))}
        <path d="M0 3h640M0 45h640" stroke="#F2F2F2" strokeOpacity="0.18" strokeDasharray="4 5" />
        <rect x="22" y="12" width="596" height="24" rx="2" fill="#B89A6A" />
        <rect x="22" y="12" width="596" height="24" rx="2" fill="#D2BC90" fillOpacity="0.45" />
        <path d="M22 16h596M22 32h596" stroke="#8E7550" strokeOpacity="0.25" />
        <path d="M54 9v30M586 9v30" stroke="#F4F1EA" strokeWidth="1.7" />
        <path d="M34 9v30M606 9v30" stroke="#F4F1EA" strokeOpacity="0.8" strokeWidth="1.2" />
        <path d="M34 12h20M34 36h20M586 12h20M586 36h20" stroke="#F4F1EA" strokeOpacity="0.8" strokeWidth="1.2" />
        <path d="M44 19v10M47 19v10M50 19v10M590 19v10M593 19v10M596 19v10" stroke="#F7F1E2" strokeWidth="1.3" />
        <path d="M43 18.5h8M589 18.5h8" stroke="#F7F1E2" strokeWidth="1" />
        <circle cx="320" cy="24" r="1.4" fill="#F4F1EA" fillOpacity="0.5" />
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
  return <span className="team-mark" data-team={code} aria-hidden="true">{code}</span>;
}
