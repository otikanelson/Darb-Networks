import React from 'react';

// Small flags drawn as SVG. Flag emojis render as plain letters ("NG") on Windows,
// so we can't rely on them. Simplified for ~20px display: no tiny emblems.
const FLAGS = {
  NG: (
    <>
      <rect width="30" height="20" fill="#fff" />
      <rect width="10" height="20" fill="#008751" />
      <rect x="20" width="10" height="20" fill="#008751" />
    </>
  ),
  GH: (
    <>
      <rect width="30" height="20" fill="#CE1126" />
      <rect y="6.67" width="30" height="6.67" fill="#FCD116" />
      <rect y="13.33" width="30" height="6.67" fill="#006B3F" />
      <polygon points="15,7.2 15.9,9.4 18.2,9.4 16.3,10.8 17,13 15,11.6 13,13 13.7,10.8 11.8,9.4 14.1,9.4" fill="#000" />
    </>
  ),
  KE: (
    <>
      <rect width="30" height="20" fill="#fff" />
      <rect width="30" height="6" fill="#000" />
      <rect y="7" width="30" height="6" fill="#BB0000" />
      <rect y="14" width="30" height="6" fill="#006600" />
      <ellipse cx="15" cy="10" rx="2.6" ry="5" fill="#BB0000" stroke="#000" strokeWidth="0.6" />
    </>
  ),
  ZA: (
    <>
      <rect width="30" height="10" fill="#E03C31" />
      <rect y="10" width="30" height="10" fill="#001489" />
      <polygon points="0,0 4,0 14,7.5 30,7.5 30,12.5 14,12.5 4,20 0,20" fill="#fff" />
      <polygon points="0,1.5 2.2,0 2.6,0 13.4,8.5 30,8.5 30,11.5 13.4,11.5 2.6,20 2.2,20 0,18.5" fill="#007749" />
      <polygon points="0,3.5 9,10 0,16.5" fill="#FFB81C" />
      <polygon points="0,5 7,10 0,15" fill="#000" />
    </>
  ),
  EG: (
    <>
      <rect width="30" height="6.67" fill="#CE1126" />
      <rect y="6.67" width="30" height="6.67" fill="#fff" />
      <rect y="13.33" width="30" height="6.67" fill="#000" />
      <circle cx="15" cy="10" r="1.6" fill="#C09300" />
    </>
  ),
  RW: (
    <>
      <rect width="30" height="20" fill="#00A1DE" />
      <rect y="10" width="30" height="5" fill="#FAD201" />
      <rect y="15" width="30" height="5" fill="#20603D" />
      <circle cx="24" cy="5" r="2.4" fill="#E5BE01" />
    </>
  ),
};

/**
 * <CountryFlag code="NG" wave />
 * `wave` adds a slow light sweep across the cloth plus a tiny sway, so it reads as a flag
 * moving in the wind without being distracting. Turned off for reduced-motion users.
 */
const CountryFlag = ({ code, wave = false, className = 'h-4 w-6', title }) => {
  const shapes = FLAGS[code];
  if (!shapes) return null;
  const id = `flag-${code}`;
  return (
    <span className={`relative inline-block overflow-hidden rounded-[3px] ring-1 ring-black/10 ${wave ? 'darb-flag-wave' : ''} ${className}`}>
      <svg viewBox="0 0 30 20" className="block h-full w-full" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
        <defs>
          <clipPath id={id}>
            <rect width="30" height="20" rx="1.5" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${id})`}>{shapes}</g>
      </svg>
      {wave && <span className="darb-flag-sheen pointer-events-none absolute inset-0" />}
      {wave && (
        <style>{`
          .darb-flag-wave { transform-origin: left center; animation: darbFlagSway 3.2s ease-in-out infinite; }
          .darb-flag-sheen {
            background: linear-gradient(100deg, transparent 20%, rgba(255,255,255,.45) 40%, rgba(0,0,0,.12) 55%, transparent 75%);
            background-size: 250% 100%;
            animation: darbFlagSheen 3.2s ease-in-out infinite;
          }
          @keyframes darbFlagSway { 0%,100% { transform: skewY(0deg) } 50% { transform: skewY(-3deg) } }
          @keyframes darbFlagSheen { 0% { background-position: 120% 0 } 100% { background-position: -120% 0 } }
          @media (prefers-reduced-motion: reduce) { .darb-flag-wave, .darb-flag-sheen { animation: none } }
        `}</style>
      )}
    </span>
  );
};

export default CountryFlag;