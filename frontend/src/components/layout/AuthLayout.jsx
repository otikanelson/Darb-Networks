import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform,
} from 'framer-motion';
import { DEVELOPER } from '../../config/developer';

/* ── The journey path ──────────────────────────────────────────────────────
   A marker travels along one SVG path (positions from getPointAtLength, so
   it works at any size). Milestones light up as the marker passes them.
   - activeStep given  → controlled: marker follows the form (Register)
   - activeStep absent → autoplay loop (Login)                              */

const PATH_D = 'M 16 160 C 80 160, 90 62, 160 78 S 250 168, 296 112 S 350 40, 384 40';
const NODE_AT = [0.34, 0.67, 1];
const START = { x: 16, y: 160 };

const DEFAULT_ITEMS = [
  { label: 'Publish', title: 'Founders publish a campaign', body: 'Story, goal and milestones in one guided editor.' },
  { label: 'Get backed', title: 'Backers discover and invest', body: 'Browse by category and country; payments verified server-side.' },
  { label: 'Track', title: 'Progress stays visible', body: 'Dashboards track funding and engagement for both sides.' },
];

const JourneyPath = ({ items, activeStep, chipLabel }) => {
  const reduce = useReducedMotion();
  const pathRef = useRef(null);
  const chipRef = useRef(null);
  const lenRef = useRef(0);
  const [nodes, setNodes] = useState([]);
  const [reached, setReached] = useState(0);
  const progress = useMotionValue(0);

  const pointAt = (v) =>
    pathRef.current && lenRef.current
      ? pathRef.current.getPointAtLength(lenRef.current * Math.min(Math.max(v, 0), 1))
      : START;

  const mx = useTransform(progress, (v) => pointAt(v).x);
  const my = useTransform(progress, (v) => pointAt(v).y);

  // Measure once
  useLayoutEffect(() => {
    const p = pathRef.current;
    if (!p) return;
    lenRef.current = p.getTotalLength();
    setNodes(NODE_AT.map((f) => p.getPointAtLength(lenRef.current * f)));
  }, []);

  // Milestones passed + live chip text (written directly: SVG text can't bind a motion value)
  useEffect(() => {
    const update = (v) => {
      const r = NODE_AT.filter((f) => v >= f - 0.002).length;
      setReached((prev) => (prev === r ? prev : r));
      if (chipRef.current) chipRef.current.textContent = `${Math.round(v * 100)}% ${chipLabel}`;
    };
    update(progress.get());
    return progress.on('change', update);
  }, [progress, chipLabel]);

  // Drive the marker
  useEffect(() => {
    if (!nodes.length) return undefined;

    if (activeStep != null) {
      // step 1 → start, step 2 → first milestone done, step 3 → second done
      const target = activeStep <= 1 ? 0 : NODE_AT[Math.min(activeStep, 3) - 2];
      if (reduce) { progress.set(target); return undefined; }
      const c = animate(progress, target, { type: 'spring', stiffness: 55, damping: 16 });
      return () => c.stop();
    }

    if (reduce) { progress.set(1); return undefined; }
    progress.set(0);
    const c = animate(progress, 1, {
      duration: 5.5, ease: [0.45, 0, 0.25, 1], repeat: Infinity, repeatDelay: 2.2,
    });
    return () => c.stop();
  }, [activeStep, nodes.length, reduce, progress]);

  const captionIndex = Math.max(0, Math.min(activeStep != null ? activeStep - 1 : reached, items.length - 1));
  const caption = items[captionIndex];

  return (
    <div>
      <svg
        viewBox="0 0 400 200"
        preserveAspectRatio="xMinYMid meet"
        className="h-auto max-h-[200px] w-full overflow-visible [@media(max-height:700px)]:max-h-[150px]"
        role="img"
        aria-label={`Progress: ${items.map((i) => i.label).join(', ')}`}
      >
        {/* road ahead */}
        <path ref={pathRef} d={PATH_D} fill="none" strokeWidth="3" strokeLinecap="round"
          strokeDasharray="1 9" className="stroke-primary-300" />
        {/* road travelled */}
        <motion.path d={PATH_D} fill="none" strokeWidth="3.5" strokeLinecap="round"
          className="stroke-primary-600" style={{ pathLength: progress }} />

        <circle cx={START.x} cy={START.y} r="5" className="fill-primary-600" />

        {/* milestones */}
        {nodes.map((pt, i) => {
          const on = i < reached;
          const isLast = i === nodes.length - 1;
          return (
            <g key={i} transform={`translate(${pt.x} ${pt.y})`}>
              {on && i === reached - 1 && !reduce && (
                <motion.circle key={`pulse-${reached}`} r="9" className="fill-primary-400"
                  initial={{ scale: 1, opacity: 0.6 }} animate={{ scale: 2.6, opacity: 0 }}
                  transition={{ duration: 0.9, ease: 'easeOut' }} />
              )}
              <circle r="9" strokeWidth="2.5"
                className={`transition-colors duration-300 ${on ? 'fill-primary-600 stroke-primary-600' : 'fill-white stroke-primary-300'}`} />
              {on && (
                <path d="M -3.5 0 L -1 2.6 L 3.8 -2.6" fill="none" stroke="white" strokeWidth="2"
                  strokeLinecap="round" strokeLinejoin="round" />
              )}
              <text y="28" fontSize="11" textAnchor={isLast ? 'end' : 'middle'} x={isLast ? 9 : 0}
                className={`font-semibold transition-colors duration-300 ${on ? 'fill-gray-900' : 'fill-gray-500'}`}>
                {items[i]?.label}
              </text>
            </g>
          );
        })}

        {/* traveller + live chip */}
        <motion.g style={{ x: mx, y: my }}>
          <circle r="14" className="fill-primary-500" opacity="0.18" />
          <circle r="6.5" strokeWidth="2.5" className="fill-primary-600" stroke="white" />
          <g transform="translate(0 -26)">
            <rect x="-38" y="-11" width="76" height="21" rx="10.5" className="fill-gray-900" />
            <text ref={chipRef} y="3.8" fontSize="10" textAnchor="middle" fill="white"
              className="font-mono font-bold">
              {`0% ${chipLabel}`}
            </text>
          </g>
        </motion.g>
      </svg>

      {/* caption follows the marker */}
      <div className="mt-5 h-14">
        <AnimatePresence mode="wait">
          <motion.div
            key={captionIndex}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? {} : { opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
            className="flex gap-3"
          >
            <span className="mt-0.5 font-mono text-xs font-bold text-primary-600">
              {String(captionIndex + 1).padStart(2, '0')}
            </span>
            <div>
              <p className="text-sm font-semibold text-gray-900">{caption.title}</p>
              <p className="mt-0.5 text-sm text-gray-600">{caption.body}</p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

/* ── Shared shell for Login / Register ─────────────────────────────────── */
const AuthLayout = ({
  heading,
  subheading,
  journey = DEFAULT_ITEMS,
  activeStep,
  chipLabel = 'funded',
  children,
}) => {
  const reduce = useReducedMotion();
  const enter = (delay = 0) =>
    reduce ? {} : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, delay } };

  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-2">
      {/* Brand panel (desktop). Three rows: logo corner / centred story / footer corner */}
      <aside className="relative hidden overflow-hidden border-r border-primary-100 bg-primary-50 lg:sticky lg:top-0 lg:grid lg:h-screen lg:grid-rows-[auto_1fr_auto] lg:px-10 lg:py-8 xl:px-14 xl:py-10">
        <div className="pointer-events-none absolute -bottom-40 -right-40 h-[28rem] w-[28rem] rounded-full bg-primary-100/70" />

        {/* top-left corner */}
        <Link to="/" className="relative z-10 inline-flex w-fit" aria-label="Darb Network home">
          <img src="/assets/Logo.png" alt="Darb Network" className="h-10 w-auto" />
        </Link>

        {/* centre — same width as the form column for a mirrored feel */}
        <div className="relative z-10 flex min-h-0 items-center justify-center py-6">
          <div className="w-full max-w-md">
            <motion.p {...enter(0)} className="font-mono text-xs uppercase tracking-[0.2em] text-primary-700">
              darb · درب · Arabic for “path”
            </motion.p>
            <motion.h1 {...enter(0.04)} className="mt-3 text-3xl font-bold tracking-tight text-gray-900 xl:text-4xl">
              {heading}
            </motion.h1>
            <motion.p
              {...enter(0.08)}
              className="mt-3 text-base leading-relaxed text-gray-600 [@media(max-height:700px)]:hidden"
            >
              {subheading}
            </motion.p>
            <motion.div {...enter(0.14)} className="mt-10 [@media(max-height:700px)]:mt-8">
              <JourneyPath items={journey} activeStep={activeStep} chipLabel={chipLabel} />
            </motion.div>
          </div>
        </div>

        {/* bottom corners */}
        <div className="relative z-10 flex items-center justify-between text-xs text-gray-500">
          <span>Demo project · payments run in test mode</span>
          <Link to="/about" className="font-medium text-gray-700 hover:text-primary-700">
            Built by {DEVELOPER.name}
          </Link>
        </div>
      </aside>

      {/* Form column */}
      <main className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-10 lg:px-12">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-10 flex justify-center lg:hidden" aria-label="Darb Network home">
            <img src="/assets/Logo.png" alt="Darb Network" className="h-12 w-auto" />
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
};

export default AuthLayout;