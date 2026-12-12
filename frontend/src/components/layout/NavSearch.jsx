import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Search, X, ArrowRight, Clock, SearchX } from 'lucide-react';
import CampaignService from '../../services/CampaignService';
import { buildImageUrl } from '../../config/apiUrl';

/* ── tiny in-memory cache so reopening the panel is instant ─────────────── */
const CACHE_MS = 60_000;
let cache = { at: 0, data: null, pending: null };

const loadCampaigns = () => {
  if (cache.data && Date.now() - cache.at < CACHE_MS) return Promise.resolve(cache.data);
  if (cache.pending) return cache.pending;
  cache.pending = CampaignService.getAllCampaigns()
    .then((data) => {
      cache = { at: Date.now(), data, pending: null };
      return data;
    })
    .catch((err) => {
      cache.pending = null;
      throw err;
    });
  return cache.pending;
};

/* ── recent searches (best-effort, never throws) ────────────────────────── */
const RECENT_KEY = 'darb:recentSearches';
const readRecent = () => {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch { return []; }
};
const pushRecent = (q) => {
  try {
    const next = [q, ...readRecent().filter((r) => r.toLowerCase() !== q.toLowerCase())].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch { /* storage unavailable */ }
};
const clearRecent = () => {
  try { localStorage.removeItem(RECENT_KEY); } catch { /* noop */ }
};

/* ── helpers ────────────────────────────────────────────────────────────── */
const imgSrc = (url) => {
  if (!url) return '/assets/placeholder-campaign.jpg';
  return /^https?:\/\//.test(url) ? url : buildImageUrl(url);
};

const pct = (c) => {
  const target = Number(c.target_amount) || 0;
  const raised = Number(c.current_amount) || 0;
  return target > 0 ? Math.min(100, Math.round((raised / target) * 100)) : 0;
};

const matches = (c, q) =>
  [c.title, c.description, c.founder_name, c.founder_company, c.location, c.category]
    .some((v) => v && String(v).toLowerCase().includes(q));

const MAX_RESULTS = 4;

/* ── result card ────────────────────────────────────────────────────────── */
const ResultCard = ({ c, onPick }) => {
  const p = pct(c);
  return (
    <Link
      to={`/campaign/${c.id}`}
      onClick={onPick}
      className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
    >
      <div className="aspect-[16/10] overflow-hidden rounded-xl bg-gray-100">
        <img
          src={imgSrc(c.main_image_url)}
          alt=""
          loading="lazy"
          onError={(e) => { e.currentTarget.src = '/assets/placeholder-campaign.jpg'; }}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <h4 className="mt-3 line-clamp-2 text-sm font-bold uppercase leading-snug text-gray-900 group-hover:text-primary-700">
        {c.title}
      </h4>
      {c.founder_name && <p className="mt-0.5 truncate text-xs text-gray-500">by {c.founder_name}</p>}
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-200" aria-label={`${p}% funded`}>
        <div className="h-full rounded-full bg-primary-500" style={{ width: `${Math.max(p, 3)}%` }} />
      </div>
      <p className="mt-1 text-[11px] font-medium text-gray-500">{p}% funded</p>
    </Link>
  );
};

const SkeletonCard = () => (
  <div className="animate-pulse">
    <div className="aspect-[16/10] rounded-xl bg-gray-200" />
    <div className="mt-3 h-3 w-4/5 rounded bg-gray-200" />
    <div className="mt-2 h-2.5 w-1/2 rounded bg-gray-100" />
    <div className="mt-3 h-1.5 w-full rounded-full bg-gray-100" />
  </div>
);

/* ── panel ──────────────────────────────────────────────────────────────── */
const SearchPanel = ({ onClose }) => {
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const inputRef = useRef(null);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [campaigns, setCampaigns] = useState(cache.data || []);
  const [status, setStatus] = useState(cache.data ? 'ready' : 'loading');
  const [recent, setRecent] = useState(readRecent);

  useEffect(() => {
    inputRef.current?.focus();
    let alive = true;
    loadCampaigns()
      .then((d) => { if (alive) { setCampaigns(d || []); setStatus('ready'); } })
      .catch(() => { if (alive) setStatus('error'); });
    return () => { alive = false; };
  }, []);

  // Esc closes, body doesn't scroll behind the panel
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  // Chips come from the data itself, so they never point at an empty category
  const categories = useMemo(() => {
    const counts = {};
    campaigns.forEach((c) => { if (c.category) counts[c.category] = (counts[c.category] || 0) + 1; });
    return ['All', ...Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, 6)];
  }, [campaigns]);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    let list = campaigns;
    if (category !== 'All') list = list.filter((c) => c.category === category);
    if (q) list = list.filter((c) => matches(c, q));
    return list;
  }, [campaigns, category, q]);

  const goToResults = () => {
    const params = new URLSearchParams();
    if (query.trim()) { params.set('search', query.trim()); pushRecent(query.trim()); }
    if (category !== 'All') params.set('category', category);
    onClose();
    navigate(`/campaigns${params.toString() ? `?${params}` : ''}`);
  };

  const onPickCard = () => {
    if (query.trim()) pushRecent(query.trim());
    onClose();
  };

  const heading = q
    ? `${filtered.length} result${filtered.length === 1 ? '' : 's'} for “${query.trim()}”`
    : category === 'All' ? 'Latest campaigns' : category;

  return (
    <>
      <motion.div
        className="fixed inset-0 z-40 bg-gray-950/50 backdrop-blur-sm"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
      />

      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Search campaigns"
        className="fixed inset-x-0 top-0 z-50 max-h-[100dvh] overflow-y-auto bg-white shadow-2xl sm:max-h-[85vh] sm:rounded-b-2xl"
        initial={reduce ? { opacity: 0 } : { y: -24, opacity: 0 }}
        animate={reduce ? { opacity: 1 } : { y: 0, opacity: 1 }}
        exit={reduce ? { opacity: 0 } : { y: -24, opacity: 0 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
      >
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-4 sm:px-8 sm:pt-6">
          {/* Search field */}
          <form
            onSubmit={(e) => { e.preventDefault(); goToResults(); }}
            className="flex items-center gap-3"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find campaigns, founders, and places"
                className="w-full rounded-full border-0 bg-gray-100 py-3.5 pl-12 pr-10 text-base text-gray-900 placeholder-gray-500 focus:bg-white focus:ring-2 focus:ring-primary-500"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => { setQuery(''); inputRef.current?.focus(); }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-2.5 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
              aria-label="Close search"
            >
              <X className="h-5 w-5" />
            </button>
          </form>

          {/* Category chips */}
          {categories.length > 1 && (
            <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  aria-pressed={category === cat}
                  className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
                    category === cat
                      ? 'border-gray-900 bg-gray-900 text-white'
                      : 'border-gray-300 text-gray-800 hover:border-gray-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {/* Recent searches (only before typing) */}
          {!q && recent.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">Recent</span>
              {recent.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setQuery(r)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-700 hover:bg-gray-200"
                >
                  <Clock className="h-3 w-3" /> {r}
                </button>
              ))}
              <button
                type="button"
                onClick={() => { clearRecent(); setRecent([]); }}
                className="text-xs text-gray-400 underline-offset-2 hover:text-gray-700 hover:underline"
              >
                Clear
              </button>
            </div>
          )}

          {/* Results */}
          <div className="mt-6 flex items-end justify-between">
            <h3 className="text-xl font-bold text-gray-900 sm:text-2xl">{status === 'ready' ? heading : 'Campaigns'}</h3>
            {status === 'ready' && filtered.length > 0 && (
              <button
                type="button"
                onClick={goToResults}
                className="hidden items-center gap-1 text-sm font-semibold text-primary-700 hover:text-primary-800 sm:inline-flex"
              >
                See all <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="mt-4">
            {status === 'loading' && (
              <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
                {Array.from({ length: MAX_RESULTS }).map((_, i) => <SkeletonCard key={i} />)}
              </div>
            )}

            {status === 'error' && (
              <div className="rounded-xl bg-gray-50 px-6 py-10 text-center">
                <p className="text-sm text-gray-600">Couldn't load campaigns right now.</p>
                <button
                  type="button"
                  onClick={goToResults}
                  className="mt-3 text-sm font-semibold text-primary-700 hover:underline"
                >
                  Open the Discover Startups page instead
                </button>
              </div>
            )}

            {status === 'ready' && filtered.length === 0 && (
              <div className="rounded-xl bg-gray-50 px-6 py-10 text-center">
                <SearchX className="mx-auto h-8 w-8 text-gray-300" />
                <p className="mt-3 text-sm text-gray-600">
                  Nothing matches {q ? <>“{query.trim()}”</> : 'this category'} yet.
                </p>
                <button
                  type="button"
                  onClick={() => { setQuery(''); setCategory('All'); }}
                  className="mt-3 text-sm font-semibold text-primary-700 hover:underline"
                >
                  Reset search
                </button>
              </div>
            )}

            {status === 'ready' && filtered.length > 0 && (
              <div className="grid grid-cols-2 gap-x-5 gap-y-7 lg:grid-cols-4">
                {filtered.slice(0, MAX_RESULTS).map((c) => (
                  <ResultCard key={c.id} c={c} onPick={onPickCard} />
                ))}
              </div>
            )}
          </div>

          {status === 'ready' && filtered.length > 0 && (
            <button
              type="button"
              onClick={goToResults}
              className="mt-8 flex w-full items-center justify-center gap-2 rounded-full border border-gray-300 py-3 text-sm font-semibold text-gray-900 transition hover:border-gray-900"
            >
              See all {filtered.length} result{filtered.length === 1 ? '' : 's'}
              <ArrowRight className="h-4 w-4" />
            </button>
          )}

          <p className="mt-4 hidden text-center text-[11px] text-gray-400 sm:block">
            <kbd className="rounded border border-gray-200 px-1.5 font-mono">Enter</kbd> for full results ·{' '}
            <kbd className="rounded border border-gray-200 px-1.5 font-mono">Esc</kbd> to close
          </p>
        </div>
      </motion.div>
    </>
  );
};

/* ── trigger + panel (drop this in the navbar) ──────────────────────────── */
const NavSearch = ({ className = '' }) => {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const location = useLocation();

  // Close when the route changes
  useEffect(() => { setOpen(false); }, [location.pathname, location.search]);

  // "/" or Ctrl/Cmd+K opens search from anywhere (ignored while typing in a field)
  useEffect(() => {
    const onKey = (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
      if ((e.key === '/' && !typing) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        setOpen(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-bold text-gray-500 transition-colors hover:bg-gray-100 hover:text-primary-700 ${className}`}
      >
        <Search className="h-4 w-4" />
        <span className="hidden sm:inline">Search</span>
      </button>

      {createPortal(
        <AnimatePresence>{open && <SearchPanel onClose={close} />}</AnimatePresence>,
        document.body
      )}
    </>
  );
};

export default NavSearch;