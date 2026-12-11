import { useId, useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { getCampaignReadiness } from '../../utils/campaignReadiness';

/* ── deterministic helpers ─────────────────────────────────────────────── */
const hashString = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const mulberry32 = (a) => () => {
  let t = (a += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Calm, brand-adjacent palettes: soft paper + one ink colour
const PALETTES = [
  { paper: '#F2F8F4', ink: '#15803D' }, // brand green
  { paper: '#EFF7F6', ink: '#0F766E' }, // teal
  { paper: '#F1F5F9', ink: '#334155' }, // slate
  { paper: '#F7F5EF', ink: '#8A6A2F' }, // muted sand
  { paper: '#F3F6EF', ink: '#4D7C0F' }, // sage
  { paper: '#EEF4F8', ink: '#1E5A7A' }, // deep sky
];

// Smooth left→right path through 5 evenly spaced points (Catmull-Rom → cubic Bézier)
const buildPath = (seed) => {
  const rnd = mulberry32(seed);
  const xs = [40, 170, 300, 430, 560];
  const pts = xs.map((x, i) => ({
    x: i === 0 || i === xs.length - 1 ? x : x + (rnd() - 0.5) * 50,
    y: 160 + rnd() * 80, // stays inside the band that survives wide crops
  }));

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C ${c1.x.toFixed(1)} ${c1.y.toFixed(1)}, ${c2.x.toFixed(1)} ${c2.y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return { d, pts };
};

/**
 * Blueprint cover for campaigns without an image.
 * The path is drawn as far as the draft is complete; each campaign gets its own curve.
 *
 * Props: campaign, percent?, variant ('card' | 'hero'), showStamp?, hideTitle?, className
 */
const DraftCover = ({ campaign, percent, variant = 'card', showStamp, hideTitle = false, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const reduce = useReducedMotion();

  const pct = useMemo(() => {
    const p = percent ?? campaign?.readiness?.percent ?? (campaign ? getCampaignReadiness(campaign).percent : 0);
    return Math.max(0, Math.min(100, Math.round(p || 0)));
  }, [percent, campaign]);

  const isDraftLike = campaign?.status === 'draft' || campaign?.status === 'rejected';
  const stamp = showStamp ?? isDraftLike;

  const palette = PALETTES[hashString(String(campaign?.category || 'darb')) % PALETTES.length];
  const { d, pts } = useMemo(
    () => buildPath(hashString(String(campaign?.id ?? campaign?.title ?? 'darb'))),
    [campaign?.id, campaign?.title]
  );

  const isHero = variant === 'hero';
  const animate = isHero && !reduce;
  const title = campaign?.title?.trim() || 'Untitled campaign';
  const label = campaign?.status === 'rejected' ? 'Needs changes' : 'Draft';

  return (
    <div
      className={`relative h-full w-full overflow-hidden ${className}`}
      style={{ backgroundColor: palette.paper }}
      role="img"
      aria-label={stamp ? `${title}, draft cover, ${pct}% ready` : `${title}, cover`}
    >
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 600 400"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern id={`minor-${uid}`} width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke={palette.ink} strokeOpacity="0.06" strokeWidth="1" />
          </pattern>
          <pattern id={`major-${uid}`} width="100" height="100" patternUnits="userSpaceOnUse">
            <rect width="100" height="100" fill={`url(#minor-${uid})`} />
            <path d="M 100 0 L 0 0 0 100" fill="none" stroke={palette.ink} strokeOpacity="0.12" strokeWidth="1" />
          </pattern>
          <radialGradient id={`vignette-${uid}`} cx="50%" cy="50%" r="75%">
            <stop offset="60%" stopColor={palette.paper} stopOpacity="0" />
            <stop offset="100%" stopColor={palette.paper} stopOpacity="0.9" />
          </radialGradient>
        </defs>

        <rect width="600" height="400" fill={`url(#major-${uid})`} />
        <rect width="600" height="400" fill={`url(#vignette-${uid})`} />

        {/* road ahead */}
        <path d={d} fill="none" stroke={palette.ink} strokeOpacity="0.28" strokeWidth="3"
          strokeDasharray="1 9" strokeLinecap="round" />

        {/* road travelled */}
        {pct > 0 && (
          animate ? (
            <motion.path d={d} fill="none" stroke={palette.ink} strokeWidth="4.5" strokeLinecap="round"
              pathLength={100}
              initial={{ strokeDasharray: '0 100' }}
              animate={{ strokeDasharray: `${pct} 100` }}
              transition={{ duration: 1.1, ease: [0.45, 0, 0.25, 1] }} />
          ) : (
            <path d={d} fill="none" stroke={palette.ink} strokeWidth="4.5" strokeLinecap="round"
              pathLength={100} strokeDasharray={`${pct} 100`} />
          )
        )}

        {/* waypoints: filled once the path has passed them (approximate by position) */}
        {pts.map((p, i) => {
          const reached = pct >= (i / (pts.length - 1)) * 100 - 0.5 && (i === 0 || pct > 0);
          const isEnd = i === pts.length - 1;
          return (
            <circle key={i} cx={p.x} cy={p.y} r={isEnd ? 8 : i === 0 ? 6.5 : 5}
              fill={reached ? palette.ink : palette.paper}
              stroke={palette.ink} strokeOpacity={reached ? 1 : 0.45} strokeWidth="2" />
          );
        })}
      </svg>

      {/* status label (one element, top-right) */}
      {stamp && (
        <div className="absolute right-3 top-3 sm:right-4 sm:top-4">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border bg-white/85 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest backdrop-blur-sm sm:text-[11px]"
            style={{ color: palette.ink, borderColor: `${palette.ink}33` }}
          >
            {label}
            <span className="opacity-40">·</span>
            {pct}% ready
          </span>
        </div>
      )}

      {/* title */}
      {!hideTitle && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-white/90 via-white/60 to-transparent p-3 pt-10 sm:p-4 sm:pt-12">
          <p className={`line-clamp-2 font-semibold leading-snug text-gray-900 ${isHero ? 'text-xl sm:text-2xl' : 'text-sm sm:text-base'}`}>
            {title}
          </p>
        </div>
      )}
    </div>
  );
};

export default DraftCover;