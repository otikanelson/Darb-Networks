import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { CustomNav } from '../../hooks/CustomNavigation';
import { useAuth } from '../../context/AuthContext';
import { useCountry } from '../../context/CountryContext';
import CampaignService from '../../services/CampaignService';
import { buildImageUrl } from '../../config/apiUrl';
import CountryFlag from '../ui/CountryFlag';
import { AFRICA_OUTLINE, AFRICA_VIEWBOX, COUNTRY_PINS } from './africaOutline';
import { fundingPercent, barWidth } from '../../utils/funding';

const { width: VW, height: VH } = AFRICA_VIEWBOX;

/* ── helpers (same fields as the search panel rows) ───────────────────── */
const imageOf = (c) => {
  const raw = c?.mainImageUrl || c?.main_image_url;
  if (!raw) return null;
  return /^(https?:|data:|blob:)/i.test(raw) ? raw : buildImageUrl(raw);
};
const pctOf = (c) => {
  const target = Number(c.targetAmount ?? c.target_amount) || 0;
  const raised = Number(c.currentAmount ?? c.current_amount) || 0;
  return fundingPercent(raised, target);
};
const founderOf = (c) => c.founderName || c.founder_name || c.founder?.fullName || c.fullName || '';

const AnimatedHeadline = ({ text, hasGradient = false, reduce }) => (
  <span
    className={
      hasGradient
        ? 'bg-gradient-to-r from-primary-400 via-secondary-400 to-tertiary-300 bg-clip-text text-transparent'
        : 'text-white'
    }
  >
    {text.split(' ').map((word, i) => (
      <motion.span
        key={i}
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: i * 0.06, ease: 'easeOut' }}
        className="mr-[0.25em] inline-block"
      >
        {word}
      </motion.span>
    ))}
  </span>
);

/* ── campaign row (search-panel format, on a light card) ───────────────── */
const CampaignRow = ({ c }) => {
  const p = pctOf(c);
  const img = imageOf(c);
  const founder = founderOf(c);
  return (
    <Link
      to={`/campaign/${c.id}`}
      className="group -mx-2 flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
    >
      <div className="h-11 w-14 flex-shrink-0 overflow-hidden rounded-lg bg-gray-100">
        {img && <img src={img} alt="" loading="lazy" className="h-full w-full object-cover" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-gray-900 group-hover:text-primary-700">{c.title}</p>
        <p className="truncate text-xs text-gray-500">
          {c.category}
          {founder ? ` · ${founder}` : ''}
        </p>
        <div className="mt-1.5 flex items-center gap-2">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-gray-200">
            <div className="h-full rounded-full bg-primary-500" style={{ width: `${barWidth(p)}%` }} />
          </div>
          <span className="text-[11px] font-medium text-gray-500">{p}%</span>
        </div>
      </div>
    </Link>
  );
};

/* ── the card that opens from a pin ────────────────────────────────────── */
const CountryCard = ({ code, name, campaigns, isSelected, onSelectCountry }) => (
  <div className="w-72 rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-black/5">
    <div className="mb-2 flex items-center gap-2">
      <CountryFlag code={code} className="h-3.5 w-5" />
      <p className="text-sm font-semibold text-gray-900">{name}</p>
      <span className="ml-auto text-xs text-gray-500">
        {campaigns.length} live
      </span>
    </div>
    {campaigns.length > 0 ? (
      <div className="space-y-1">
        {campaigns.slice(0, 2).map((c) => <CampaignRow key={c.id} c={c} />)}
      </div>
    ) : (
      <p className="py-2 text-sm text-gray-500">No live campaigns here yet.</p>
    )}
    {isSelected ? (
      campaigns.length > 2 && (
        <Link to="/campaigns?country=only" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:underline">
          See all {campaigns.length} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )
    ) : (
      <button
        onClick={() => onSelectCountry(code)}
        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:underline"
      >
        Browse {name} <ArrowRight className="h-3.5 w-3.5" />
      </button>
    )}
  </div>
);

/* ── dotted Africa with campaign pins ──────────────────────────────────── */
const AfricaMap = ({ byCountry, countries, selectedCode, onSelectCountry, reduce }) => {
  const [active, setActive] = useState(null); // pin being hovered/tapped
  const openCode = active || selectedCode;

  return (
    <div className="relative mx-auto w-full max-w-[520px]">
    <div className="relative w-full" style={{ aspectRatio: `${VW} / ${VH}` }}>
      <svg viewBox={`0 0 ${VW} ${VH}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
        {/* faint solid outline underneath, so the shape reads even between dots */}
        <path d={AFRICA_OUTLINE} fill="rgba(34,197,94,0.04)" stroke="rgba(74,222,128,0.12)" strokeWidth="1" />
        {/* the dotted coastline; dots drift slowly along the "path" (darb) */}
        <motion.path
          d={AFRICA_OUTLINE}
          fill="none"
          stroke="rgb(74,222,128)"
          strokeOpacity="0.75"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeDasharray="0 8"
          initial={{ opacity: 0 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, strokeDashoffset: [0, -16] }}
          transition={reduce ? { duration: 0.6 } : { opacity: { duration: 1 }, strokeDashoffset: { duration: 3, repeat: Infinity, ease: 'linear' } }}
        />
      </svg>

      {Object.entries(COUNTRY_PINS).map(([code, [x, y]], i) => {
        const list = byCountry[countries[code]?.name] || [];
        const isSelected = code === selectedCode;
        const isOpen = code === openCode;
        const hasLive = list.length > 0;
        const left = (x / VW) * 100;
        const top = (y / VH) * 100;
        return (
          <div
            key={code}
            className="absolute"
            // Centre the pin on its point. Done here, not on the button: framer-motion's scale
            // animation would overwrite a Tailwind translate on the button itself.
            style={{ left: `${left}%`, top: `${top}%`, zIndex: isOpen ? 20 : 10, transform: 'translate(-50%, -50%)' }}
            onMouseEnter={() => setActive(code)}
            onMouseLeave={() => setActive(null)}
          >
            <motion.button
              type="button"
              onClick={() => (isOpen && active ? onSelectCountry(code) : setActive(code))}
              onFocus={() => setActive(code)}
              aria-label={`${countries[code]?.name}: ${list.length} live campaign${list.length === 1 ? '' : 's'}`}
              aria-expanded={isOpen}
              initial={reduce ? false : { scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.8 + i * 0.1, type: 'spring', stiffness: 260, damping: 18 }}
              className={`relative flex items-center justify-center rounded-full transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                isSelected
                  ? `h-11 w-11 bg-primary-600 ring-4 ${isOpen ? 'ring-primary-300/60' : 'ring-primary-400/30'}`
                  : hasLive
                    ? `h-9 w-9 bg-white shadow-lg ${isOpen ? 'ring-4 ring-white/40' : 'hover:ring-4 hover:ring-white/20'}`
                    : 'h-7 w-7 bg-white/25 hover:bg-white/40'
              }`}
            >
              {/* a soft pulse on pins that have live campaigns */}
              {(isSelected || hasLive) && !reduce && (
                <span className={`absolute inset-0 animate-ping rounded-full ${isSelected ? 'bg-primary-400/40' : 'bg-white/30'}`} style={{ animationDuration: '2.4s' }} />
              )}
              <CountryFlag code={code} className={isSelected ? 'h-3.5 w-5' : hasLive ? 'h-3 w-4' : 'h-2.5 w-3.5 opacity-70'} />
            </motion.button>

          </div>
        );
      })}

    </div>

      {/* One card for whichever pin is open. Desktop: over the empty Atlantic at the map's
          bottom-left, so it never covers a pin. Phones: in the normal flow below the map. */}
      <div className="mt-4 flex justify-center md:absolute md:bottom-[4%] md:left-[-6%] md:mt-0 md:block">
        <AnimatePresence mode="wait">
          {openCode && (
            <motion.div
              key={openCode}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.18 }}
              onMouseEnter={() => setActive(openCode)}
              onMouseLeave={() => setActive(null)}
            >
              <CountryCard
                code={openCode}
                name={countries[openCode]?.name}
                campaigns={byCountry[countries[openCode]?.name] || []}
                isSelected={openCode === selectedCode}
                onSelectCountry={onSelectCountry}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

/* ── hero ──────────────────────────────────────────────────────────────── */
const HeroSection = () => {
  const navigate = CustomNav();
  const { user } = useAuth();
  const { country, countries, changeCountry } = useCountry();
  const reduce = useReducedMotion();
  const [campaigns, setCampaigns] = useState([]);

  useEffect(() => {
    let alive = true;
    // All live campaigns once; grouped by the country they operate in for the map pins
    CampaignService.getAllCampaigns({ limit: 60 })
      .then((data) => alive && setCampaigns(Array.isArray(data) ? data : data?.campaigns || []))
      .catch(() => alive && setCampaigns([]));
    return () => {
      alive = false;
    };
  }, []);

  const byCountry = useMemo(() => {
    const groups = {};
    campaigns
      .filter((c) => !c.status || c.status === 'approved')
      .forEach((c) => {
        const key = c.country || 'Nigeria';
        (groups[key] = groups[key] || []).push(c);
      });
    // Featured first, then most funded
    Object.values(groups).forEach((list) =>
      list.sort((a, b) => (Number(!!(b.isFeatured ?? b.is_featured)) - Number(!!(a.isFeatured ?? a.is_featured))) || (pctOf(b) - pctOf(a)))
    );
    return groups;
  }, [campaigns]);

  const handleCTAClick = () => {
    navigate(user?.userType?.toLowerCase() === 'founder' ? '/create-campaign' : '/register');
  };

  const liveHere = (byCountry[country?.name] || []).length;

  return (
    <section className="relative overflow-hidden bg-gray-950">
      {/* Original dark gradient background */}
      <div className="absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0 bg-gradient-to-br from-gray-950 via-gray-900 to-primary-950/60" />
        <div className="absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full bg-primary-500/10 blur-[120px]" />
        <div className="absolute -bottom-40 -left-40 h-[420px] w-[420px] rounded-full bg-secondary-500/10 blur-[120px]" />
      </div>

      <div className="relative z-10 mx-auto grid min-h-[85vh] w-full max-w-7xl grid-cols-1 items-center gap-12 px-4 pb-16 pt-16 sm:px-6 md:pb-20 lg:grid-cols-2 lg:gap-8 lg:px-8 lg:py-20">
        {/* Headline + CTAs */}
        <div>
          <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            <AnimatedHeadline text="Fund your startup" reduce={reduce} />
            <br />
            <AnimatedHeadline text="with confidence." hasGradient reduce={reduce} />
          </h1>
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-6 max-w-xl text-lg leading-relaxed text-gray-300"
          >
            Discover early-stage startups across Africa, back the ones you believe in, and follow
            their progress milestone by milestone.
          </motion.p>
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.45 }}
            className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <button
              onClick={handleCTAClick}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-600 px-6 py-3 font-semibold text-white shadow-lg shadow-primary-500/25 transition-colors hover:bg-primary-700"
            >
              Start your campaign <ChevronRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => navigate(liveHere > 0 ? '/campaigns?country=only' : '/campaigns')}
              className="inline-flex items-center justify-center gap-1 px-2 py-3 font-semibold text-primary-300 transition-colors hover:text-primary-200"
            >
              or explore {liveHere > 0 ? `${liveHere} live in ${country?.name}` : 'startups'} <ArrowRight className="h-4 w-4" />
            </button>
          </motion.div>
        </div>

        {/* Map */}
        <AfricaMap
          byCountry={byCountry}
          countries={countries}
          selectedCode={country?.code}
          onSelectCountry={changeCountry}
          reduce={reduce}
        />
      </div>
    </section>
  );
};

export default HeroSection;
