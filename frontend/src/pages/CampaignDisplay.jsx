// CampaignDisplay: one scrolling page. Media + sections on the left,
// a sticky funding/founder column on the right (desktop).

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import DOMPurify from 'dompurify';
import {
  AlertTriangle, ArrowLeft, BookOpen, Briefcase, Building, Check, ChevronDown, ChevronLeft, ChevronRight,
  Clock, Edit, ExternalLink, FileText, Flag, Lightbulb, Link2, Linkedin, MapPin, MessageCircle, PieChart,
  Play, Share2, ShieldAlert, ShieldCheck, Sparkles, Target, TrendingUp, Trophy, Twitter, Users, Wallet, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTransition } from '../context/TransitionContext';
import { buildApiUrl, buildImageUrl } from '../config/apiUrl';
import ApiService from '../services/apiService';
import UnifiedNavbar from '../components/layout/Navbars';
import Footer from '../components/layout/Footer';
import CampaignCard from '../components/ui/CampaignCard';
import CampaignImage from '../components/ui/CampaignImage';
import InvestmentModal from '../components/ui/InvestmentModal';
import MilestoneTrail from '../components/campaign/MilestoneTrail';
import TagButton from '../components/campaign/TagButton';
import WordsOfSupport from '../components/campaign/WordsOfSupport';

// ─── helpers ──────────────────────────────────────────────────────────────────
const fmt = (n) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(n || 0);

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : null;

const timeAgo = (date) => {
  const s = Math.max(0, (Date.now() - new Date(date).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min${s < 120 ? '' : 's'} ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return fmtDate(date);
};

// Icon + colour per section. Gives a long page visual anchors so it isn't a wall of text.
const SECTION_META = {
  overview: { icon: BookOpen, tone: 'bg-sky-50 text-sky-600' },
  problem: { icon: Target, tone: 'bg-rose-50 text-rose-600' },
  solution: { icon: Lightbulb, tone: 'bg-amber-50 text-amber-600' },
  market: { icon: PieChart, tone: 'bg-violet-50 text-violet-600' },
  business: { icon: Briefcase, tone: 'bg-emerald-50 text-emerald-600' },
  team: { icon: Users, tone: 'bg-indigo-50 text-indigo-600' },
  risks: { icon: ShieldAlert, tone: 'bg-orange-50 text-orange-600' },
  milestones: { icon: Flag, tone: 'bg-primary-50 text-primary-600' },
  documents: { icon: FileText, tone: 'bg-gray-100 text-gray-600' },
  support: { icon: MessageCircle, tone: 'bg-pink-50 text-pink-600' },
};

const textOf = (html) => (html ? String(html).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').trim() : '');
const has = (html) => textOf(html).length > 0;

const toUrl = (u) => (!u ? null : /^(https?:|data:|blob:)/i.test(u) ? u : buildImageUrl(u));

const STATUS_BADGE = {
  draft: { label: 'Draft', cls: 'bg-gray-100 text-gray-700' },
  submitted: { label: 'Submitted', cls: 'bg-amber-50 text-amber-700' },
  under_review: { label: 'In review', cls: 'bg-amber-50 text-amber-700' },
  approved: { label: 'Live', cls: 'bg-primary-50 text-primary-700' },
  rejected: { label: 'Needs changes', cls: 'bg-red-50 text-red-700' },
  paused: { label: 'Paused', cls: 'bg-gray-100 text-gray-700' },
  completed: { label: 'Completed', cls: 'bg-primary-50 text-primary-700' },
  cancelled: { label: 'Cancelled', cls: 'bg-gray-100 text-gray-700' },
};

// Which sections exist for this campaign (empty ones are skipped)
const getSections = (c, videoCount) => {
  if (!c) return [];
  const list = [];
  if (videoCount > 0 || has(c.description)) list.push({ key: 'overview', label: 'Overview' });
  if (has(c.problemStatement)) list.push({ key: 'problem', label: 'Problem' });
  if (has(c.solution)) list.push({ key: 'solution', label: 'Solution' });
  if (has(c.marketAnalysis) || has(c.competitiveAdvantage)) list.push({ key: 'market', label: 'Market' });
  if (has(c.businessPlan) || has(c.financialProjections)) list.push({ key: 'business', label: 'Business' });
  if (has(c.teamInformation)) list.push({ key: 'team', label: 'Team' });
  if (has(c.risksAndChallenges)) list.push({ key: 'risks', label: 'Risks' });
  if (c.milestones?.length) list.push({ key: 'milestones', label: 'Milestones' });
  if (c.documents?.length) list.push({ key: 'documents', label: 'Documents' });
  if (c.status === 'approved') list.push({ key: 'support', label: 'Support' });
  return list;
};

// ─── small components ─────────────────────────────────────────────────────────
const RichContent = ({ html }) => {
  if (!has(html)) return null;
  const isHtml = /<[a-z][\s\S]*>/i.test(html);
  return isHtml ? (
    <div
      className="prose prose-gray max-w-none prose-headings:text-gray-900 prose-a:text-primary-700"
      dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }}
    />
  ) : (
    <p className="whitespace-pre-wrap leading-relaxed text-gray-700">{html}</p>
  );
};

const SectionCard = ({ id, title, aside, children }) => {
  const meta = SECTION_META[id];
  const Icon = meta?.icon;
  return (
    <section id={`sec-${id}`} className="scroll-mt-32 rounded-2xl border border-gray-100 bg-white p-6 md:p-8">
      <div className="mb-5 flex items-center gap-3">
        {Icon && (
          <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${meta.tone}`}>
            <Icon className="h-5 w-5" />
          </span>
        )}
        <h2 className="text-xl font-bold text-gray-900">{title}</h2>
        {aside && <span className="ml-auto">{aside}</span>}
      </div>
      {children}
    </section>
  );
};

// Long sections start collapsed with a fade and "Read more" (like GoFundMe's story)
const Collapsible = ({ children, maxHeight = 320 }) => {
  const ref = useRef(null);
  const [open, setOpen] = useState(false);
  const [tall, setTall] = useState(false);
  useEffect(() => {
    if (ref.current) setTall(ref.current.scrollHeight > maxHeight + 80);
  }, [children, maxHeight]);
  return (
    <div>
      <div
        ref={ref}
        className="relative overflow-hidden transition-[max-height] duration-500"
        style={{ maxHeight: tall && !open ? maxHeight : 'none' }}
      >
        {children}
        {tall && !open && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white to-transparent" />}
      </div>
      {tall && (
        <button
          onClick={() => setOpen((v) => !v)}
          className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-gray-900 underline decoration-gray-300 underline-offset-4 hover:decoration-gray-900"
        >
          {open ? 'Show less' : 'Read more'}
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      )}
    </div>
  );
};

// Circular progress like GoFundMe's ring, in Darb green
const ProgressRing = ({ percent, size = 64, stroke = 6, reduce }) => {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, percent));
  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-gray-100" />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
          className="stroke-primary-600"
          strokeDasharray={circ}
          initial={reduce ? false : { strokeDashoffset: circ }}
          whileInView={{ strokeDashoffset: circ * (1 - pct / 100) }}
          viewport={{ once: true }}
          transition={{ duration: 1, ease: 'easeOut' }}
          style={reduce ? { strokeDashoffset: circ * (1 - pct / 100) } : undefined}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-gray-900">{Math.round(pct)}%</span>
    </div>
  );
};

// Share card: the cheapest way to help a campaign is to pass it on
const ShareCard = ({ campaign, title, url, image, onCopy, copied }) => {
  const text = encodeURIComponent(`Check out "${title}" on Darb`);
  const u = encodeURIComponent(url);
  const links = [
    { label: 'WhatsApp', href: `https://wa.me/?text=${text}%20${u}`, icon: MessageCircle, cls: 'hover:border-green-300 hover:bg-green-50 hover:text-green-700' },
    { label: 'X', href: `https://twitter.com/intent/tweet?text=${text}&url=${u}`, icon: Twitter, cls: 'hover:border-gray-400 hover:bg-gray-50 hover:text-gray-900' },
    { label: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, icon: Linkedin, cls: 'hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700' },
  ];
  return (
    <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white">
      <div className="grid gap-0 sm:grid-cols-5">
        <div className="p-6 sm:col-span-3 md:p-8">
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700">
            <Sparkles className="h-3.5 w-3.5" /> Sharing helps more than you think
          </span>
          <h2 className="text-xl font-bold text-gray-900">Know someone who should see this?</h2>
          <p className="mt-1 text-sm text-gray-500">Most early backers find a startup through someone they trust. A share costs nothing.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {links.map(({ label, href, icon: Icon, cls }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer"
                className={`inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-700 transition ${cls}`}>
                <Icon className="h-4 w-4" /> {label}
              </a>
            ))}
            <button onClick={onCopy}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition ${copied ? 'border-green-200 bg-green-50 text-green-700' : 'border-gray-200 text-gray-700 hover:bg-gray-50'}`}>
              {copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />} {copied ? 'Copied' : 'Copy link'}
            </button>
          </div>
        </div>
        <div className="relative hidden bg-gradient-to-br from-primary-50 to-white p-6 sm:col-span-2 sm:flex sm:items-center sm:justify-center">
          <div className="w-full max-w-[13rem] rotate-2 overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-black/5">
            <div className="aspect-[4/3] bg-gray-100">
              {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : <CampaignImage campaign={campaign} variant="card" hideTitle showStamp={false} className="h-full w-full" />}
            </div>
            <p className="line-clamp-2 p-3 text-xs font-semibold text-gray-900">{title}</p>
          </div>
        </div>
      </div>
    </section>
  );
};

const SubHeading = ({ children }) => (
  <h3 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wider text-gray-500">{children}</h3>
);

const VideoEmbed = ({ url }) => {
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/);
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  const src = yt ? `https://www.youtube.com/embed/${yt[1]}` : vimeo ? `https://player.vimeo.com/video/${vimeo[1]}` : null;
  if (src) {
    return (
      <div className="aspect-video overflow-hidden rounded-xl bg-black">
        <iframe src={src} className="h-full w-full" allowFullScreen title="Campaign video" />
      </div>
    );
  }
  return (
    <a href={url} target="_blank" rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800">
      <Play className="h-4 w-4" /> Watch video <ExternalLink className="h-3.5 w-3.5" />
    </a>
  );
};

const Lightbox = ({ images, index, onClose, onIndex }) => {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onIndex((index - 1 + images.length) % images.length);
      if (e.key === 'ArrowRight') onIndex((index + 1) % images.length);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [index, images.length, onClose, onIndex]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4" onClick={onClose}>
      <img src={images[index]} alt="" className="max-h-[85vh] max-w-[90vw] rounded-xl object-contain"
        onClick={(e) => e.stopPropagation()} />
      {images.length > 1 && (
        <>
          <button onClick={(e) => { e.stopPropagation(); onIndex((index - 1 + images.length) % images.length); }}
            className="absolute left-4 top-1/2 -translate-y-1/2 rounded-lg bg-white/15 p-3 text-white hover:bg-white/25" aria-label="Previous image">
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button onClick={(e) => { e.stopPropagation(); onIndex((index + 1) % images.length); }}
            className="absolute right-4 top-1/2 -translate-y-1/2 rounded-lg bg-white/15 p-3 text-white hover:bg-white/25" aria-label="Next image">
            <ChevronRight className="h-6 w-6" />
          </button>
        </>
      )}
      <button onClick={onClose} className="absolute right-4 top-4 rounded-lg bg-white/15 p-2 text-white hover:bg-white/25" aria-label="Close">
        <X className="h-5 w-5" />
      </button>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-sm text-white/70">{index + 1} / {images.length}</div>
    </div>
  );
};

const Skeleton = () => (
  <div className="mx-auto max-w-7xl animate-pulse px-4 py-10 sm:px-6 lg:px-8">
    <div className="mb-3 h-4 w-32 rounded bg-gray-200" />
    <div className="mb-3 h-9 w-2/3 rounded bg-gray-200" />
    <div className="mb-8 h-4 w-1/3 rounded bg-gray-100" />
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        <div className="aspect-[16/10] rounded-2xl bg-gray-200" />
        <div className="h-48 rounded-2xl bg-gray-100" />
      </div>
      <div className="lg:col-span-4">
        <div className="h-80 rounded-2xl bg-gray-100" />
      </div>
    </div>
  </div>
);

// Admin review bar: approve/reject while looking at the full campaign, exactly as investors will see it
const AdminReviewBar = ({ campaign, onDone }) => {
  const [busy, setBusy] = useState(null);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState(null);
  const reviewable = ['submitted', 'under_review'].includes(campaign.status);

  const act = async (kind) => {
    setBusy(kind);
    setMessage(null);
    try {
      if (kind === 'reject') {
        await ApiService.put(buildApiUrl(`/admin/campaigns/${campaign.id}/reject`), { comments: reason.trim() });
      } else {
        await ApiService.put(buildApiUrl(`/admin/campaigns/${campaign.id}/approve`), { comments: '', isFeatured: kind === 'feature' });
      }
      // ApiService throws on non-2xx, so reaching here means it worked
      setMessage({ ok: true, text: kind === 'reject' ? 'Rejected. The founder will see your feedback.' : 'Approved. The campaign is live.' });
      setRejecting(false);
      setReason('');
      onDone?.();
    } catch (err) {
      setMessage({ ok: false, text: err.response?.data?.message || 'Action failed' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mb-6 rounded-xl border border-indigo-200 bg-indigo-50 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white">
          <ShieldCheck className="h-3.5 w-3.5" /> Admin review
        </span>
        <span className="text-sm text-indigo-900">
          {reviewable ? 'Read the full campaign below, then decide.' : `Status: ${STATUS_BADGE[campaign.status]?.label || campaign.status}`}
        </span>
        <div className="ml-auto flex flex-wrap gap-2">
          <Link to="/admin" className="rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm font-medium text-indigo-800 hover:bg-indigo-100">
            Back to admin
          </Link>
          {reviewable && (
            <>
              <button onClick={() => act('approve')} disabled={!!busy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50">
                <Check className="h-4 w-4" /> {busy === 'approve' ? 'Approving…' : 'Approve'}
              </button>
              <button onClick={() => act('feature')} disabled={!!busy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-50">
                <Sparkles className="h-4 w-4" /> {busy === 'feature' ? 'Approving…' : 'Approve & feature'}
              </button>
              <button onClick={() => setRejecting((v) => !v)} disabled={!!busy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">
                <X className="h-4 w-4" /> Reject
              </button>
            </>
          )}
        </div>
      </div>

      {rejecting && (
        <div className="mt-4">
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3}
            placeholder="What should the founder change? They will see this exactly as written."
            className="w-full rounded-lg border border-red-200 bg-white p-3 text-sm focus:border-red-400 focus:outline-none focus:ring-1 focus:ring-red-400" />
          <div className="mt-2 flex justify-end gap-2">
            <button onClick={() => { setRejecting(false); setReason(''); }} className="rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-white">Cancel</button>
            <button onClick={() => act('reject')} disabled={!reason.trim() || !!busy}
              className="rounded-lg bg-red-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">
              {busy === 'reject' ? 'Rejecting…' : 'Send feedback & reject'}
            </button>
          </div>
        </div>
      )}

      {message && (
        <p className={`mt-3 text-sm font-medium ${message.ok ? 'text-green-700' : 'text-red-700'}`}>{message.text}</p>
      )}
    </div>
  );
};

// ─── page ─────────────────────────────────────────────────────────────────────
const CampaignDisplay = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const reduce = useReducedMotion();
  const { user, isAuthenticated } = useAuth();
  const { transitionState, endTransition } = useTransition();

  const [campaign, setCampaign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [related, setRelated] = useState([]);
  const [imgIndex, setImgIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showInvest, setShowInvest] = useState(false);
  const [active, setActive] = useState(null);
  const [supportCount, setSupportCount] = useState(0);
  const pillRefs = useRef({});

  const { ref: fundingRef, inView: fundingInView } = useInView({ threshold: 0.1 });
  const { ref: footerRef, inView: footerInView } = useInView({ threshold: 0.05 });

  // Any card → page transition just needs to be closed out
  useEffect(() => {
    if (transitionState?.isTransitioning) {
      const t = setTimeout(() => endTransition(), 300);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [transitionState?.isTransitioning, endTransition]);

  const loadCampaign = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await ApiService.get(buildApiUrl(`/campaigns/${id}`));
      if (!data || !data.id) throw new Error('Campaign not found');
      setCampaign(data);
    } catch (e) {
      setError(e.response?.status === 404 ? "This campaign doesn't exist or isn't public." : e.response?.data?.message || e.message);
    } finally {
      setLoading(false);
    }
  };

  const loadRelated = async () => {
    try {
      const data = await ApiService.get(buildApiUrl(`/campaigns/${id}/related?limit=4`));
      setRelated(Array.isArray(data) ? data.slice(0, 4) : []);
    } catch {
      setRelated([]);
    }
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setImgIndex(0);
    setActive(null);
    loadCampaign();
    loadRelated();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Derived data (safe when campaign is null; hooks below must not be conditional)
  const videoUrls = useMemo(
    () => (campaign?.videoUrl ? campaign.videoUrl.split(',').map((v) => v.trim()).filter(Boolean) : []),
    [campaign?.videoUrl]
  );

  const images = useMemo(() => {
    if (!campaign) return [];
    const list = [];
    const main = toUrl(campaign.mainImageUrl || campaign.main_image_url);
    if (main) list.push(main);
    (campaign.galleryImages || []).forEach((g) => {
      const u = toUrl(typeof g === 'string' ? g : g?.image_url);
      if (u && !list.includes(u)) list.push(u);
    });
    return list;
  }, [campaign]);

  const sections = useMemo(() => getSections(campaign, videoUrls.length), [campaign, videoUrls.length]);
  const sectionKeys = sections.map((s) => s.key).join(',');

  // Scroll-spy
  useEffect(() => {
    if (!sectionKeys) return undefined;
    const els = sectionKeys.split(',').map((k) => document.getElementById(`sec-${k}`)).filter(Boolean);
    if (!els.length) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id.replace('sec-', ''));
      },
      { rootMargin: '-30% 0px -60% 0px' }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sectionKeys]);

  // Keep the active pill visible inside the horizontal nav
  useEffect(() => {
    if (active) pillRefs.current[active]?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  }, [active, reduce]);

  const goToSection = (key) => {
    document.getElementById(`sec-${key}`)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/campaign/${id}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard blocked */ }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/campaign/${id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: campaign?.title || 'Campaign on Darb', url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch { /* user cancelled share */ }
  };

  // ── early returns (after all hooks) ──────────────────────────────────────
  if (loading && !campaign) {
    return (
      <div className="min-h-screen bg-gray-50">
        <UnifiedNavbar variant="display" />
        <Skeleton />
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="min-h-screen bg-gray-50">
        <UnifiedNavbar variant="display" />
        <div className="mx-auto max-w-xl px-4 py-24 text-center">
          <AlertTriangle className="mx-auto mb-4 h-12 w-12 text-amber-500" />
          <h1 className="mb-2 text-2xl font-bold text-gray-900">Campaign unavailable</h1>
          <p className="mb-8 text-gray-500">{error || 'Something went wrong.'}</p>
          <div className="flex justify-center gap-3">
            <button onClick={loadCampaign} className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-white">
              Try again
            </button>
            <Link to="/campaigns" className="rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700">
              Browse campaigns
            </Link>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  // ── derived values ───────────────────────────────────────────────────────
  const c = campaign;
  const target = Number(c.targetAmount ?? c.target_amount) || 0;
  const raised = Number(c.currentAmount ?? c.current_amount) || 0;
  const progress = target > 0 ? Math.min(100, (raised / target) * 100) : 0;
  const daysLeft = c.daysLeft ?? null;
  const founder = c.founder || {};
  const founderName = founder.fullName || 'Founder';
  const avatar = toUrl(founder.profileImageUrl);
  const badge = STATUS_BADGE[c.status] || STATUS_BADGE.draft;
  const isEditable = ['draft', 'rejected'].includes(c.status);

  const canInvest =
    isAuthenticated() &&
    user?.userType === 'investor' &&
    !c.isOwner &&
    c.status === 'approved' &&
    progress < 100 &&
    daysLeft > 0;

  const blockedReason = (() => {
    if (!isAuthenticated()) return 'login';
    if (c.isOwner) return 'This is your campaign';
    if (user?.userType === 'founder') return 'Investor accounts only';
    if (user?.userType === 'admin') return "Admins can't invest";
    if (c.status !== 'approved') return 'Not open for investment yet';
    if (progress >= 100) return 'Fully funded';
    if (daysLeft === 0) return 'Campaign ended';
    return 'Not available';
  })();

  const showInvestBar = canInvest && !fundingInView && !footerInView;

  const renderSection = ({ key }) => {
    switch (key) {
      case 'overview':
        return (
          <SectionCard key={key} id={key} title="Overview">
            {videoUrls.length > 0 && (
              <div className="mb-6 space-y-4">{videoUrls.map((u) => <VideoEmbed key={u} url={u} />)}</div>
            )}
            <Collapsible maxHeight={360}><RichContent html={c.description} /></Collapsible>
          </SectionCard>
        );
      case 'problem':
        return <SectionCard key={key} id={key} title="The problem"><Collapsible><RichContent html={c.problemStatement} /></Collapsible></SectionCard>;
      case 'solution':
        return <SectionCard key={key} id={key} title="The solution"><Collapsible><RichContent html={c.solution} /></Collapsible></SectionCard>;
      case 'market':
        return (
          <SectionCard key={key} id={key} title="Market">
            <Collapsible>
              <RichContent html={c.marketAnalysis} />
              {has(c.competitiveAdvantage) && (
                <>
                  <SubHeading>Competitive advantage</SubHeading>
                  <RichContent html={c.competitiveAdvantage} />
                </>
              )}
            </Collapsible>
          </SectionCard>
        );
      case 'business':
        return (
          <SectionCard key={key} id={key} title="Business & financials">
            <Collapsible>
              <RichContent html={c.businessPlan} />
              {has(c.financialProjections) && (
                <>
                  <SubHeading>Financial projections</SubHeading>
                  <RichContent html={c.financialProjections} />
                </>
              )}
            </Collapsible>
          </SectionCard>
        );
      case 'team':
        return <SectionCard key={key} id={key} title="Team"><Collapsible><RichContent html={c.teamInformation} /></Collapsible></SectionCard>;
      case 'risks':
        return <SectionCard key={key} id={key} title="Risks & challenges"><Collapsible><RichContent html={c.risksAndChallenges} /></Collapsible></SectionCard>;
      case 'milestones':
        return <SectionCard key={key} id={key} title="Milestones"><MilestoneTrail milestones={c.milestones} /></SectionCard>;
      case 'documents':
        return (
          <SectionCard key={key} id={key} title="Documents">
            <ul className="divide-y divide-gray-100">
              {c.documents.map((doc, i) => (
                <li key={doc.url || i}>
                  <a href={doc.url} target="_blank" rel="noopener noreferrer"
                    className="group flex items-center gap-3 py-3 hover:text-primary-700">
                    <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-gray-50 group-hover:bg-primary-50">
                      {doc.type === 'link'
                        ? <Link2 className="h-4 w-4 text-gray-500 group-hover:text-primary-600" />
                        : <FileText className="h-4 w-4 text-gray-500 group-hover:text-primary-600" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-gray-900 group-hover:text-primary-700">
                        {doc.name || doc.filename || `Document ${i + 1}`}
                      </span>
                      <span className="text-xs text-gray-500">{doc.type === 'link' ? 'External link' : 'File'}</span>
                    </span>
                    <ExternalLink className="h-4 w-4 text-gray-300 group-hover:text-primary-600" />
                  </a>
                </li>
              ))}
            </ul>
          </SectionCard>
        );
      case 'support':
        return (
          <SectionCard
            key={key}
            id={key}
            title="Words of support"
            aside={supportCount > 0 ? <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">{supportCount}</span> : null}
          >
            <WordsOfSupport campaignId={c.id} isOwner={c.isOwner} onCount={setSupportCount} />
          </SectionCard>
        );
      default:
        return null;
    }
  };

  // ── render ───────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50">
      <UnifiedNavbar variant="display" />

      <main className={`mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8 ${showInvestBar ? 'pb-28' : ''}`}>
        <Link to="/campaigns" className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-900">
          <ArrowLeft className="h-4 w-4" /> Back to campaigns
        </Link>

        {user?.userType === 'admin' && !c.isOwner && (
          <AdminReviewBar campaign={c} onDone={loadCampaign} />
        )}

        {/* Owner strip */}
        {c.isOwner && (
          <div className="mb-6">
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3">
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badge.cls}`}>{badge.label}</span>
              {isEditable && c.readiness && (
                <span className="text-sm text-gray-600">
                  <span className="font-semibold text-gray-900">{c.readiness.percent}%</span> ready
                </span>
              )}
              <span className="text-sm text-gray-500">You're viewing your campaign as investors will see it.</span>
              {isEditable && (
                <button onClick={() => navigate(`/edit-campaign/${c.id}`)}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-gray-800">
                  <Edit className="h-4 w-4" /> Continue editing
                </button>
              )}
            </div>
            {c.status === 'rejected' && c.adminComments && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
                <p className="mb-1 font-semibold text-amber-900">Admin feedback</p>
                <p className="leading-relaxed text-amber-800">{c.adminComments}</p>
              </div>
            )}
          </div>
        )}

        {/* Title block */}
        <div className="mb-6 sm:mb-8">
          <div className="mb-3 flex flex-wrap gap-2">
            {c.category && (
              <span className="rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-700">{c.category}</span>
            )}
            {c.isFeatured && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Featured</span>
            )}
          </div>
          <h1 className="max-w-4xl text-3xl font-bold leading-tight tracking-tight text-gray-900 sm:text-4xl">{c.title}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-500">
            {c.location && <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" />{c.location}</span>}
            <span>by <span className="font-medium text-gray-700">{founderName}</span></span>
            {c.createdAt && <span>Posted {fmtDate(c.createdAt)}</span>}
          </p>
          {c.status === 'approved' && (
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700">
                <ShieldCheck className="h-3.5 w-3.5" /> Reviewed by Darb
              </span>
              {c.milestones?.length > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-700">
                  <Flag className="h-3.5 w-3.5 text-gray-400" /> {c.milestones.length} milestone{c.milestones.length === 1 ? '' : 's'}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-700">
                <Users className="h-3.5 w-3.5 text-gray-400" /> {Number(c.investorCount) || 0} investor{Number(c.investorCount) === 1 ? '' : 's'}
              </span>
              {daysLeft !== null && (
                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${daysLeft > 0 && daysLeft <= 7 ? 'bg-amber-50 text-amber-800' : 'border border-gray-200 bg-white text-gray-700'}`}>
                  <Clock className="h-3.5 w-3.5" /> {daysLeft === 0 ? 'Ended' : `${daysLeft} day${daysLeft === 1 ? '' : 's'} left`}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* ── LEFT ── */}
          <div className="min-w-0 space-y-6 lg:col-span-8">
            {/* Media */}
            <div>
              <div className="group relative aspect-[16/10] overflow-hidden rounded-2xl bg-gray-100">
                {images.length > 0 ? (
                  <>
                    <button className="absolute inset-0 h-full w-full" onClick={() => setLightbox(true)} aria-label="Open image">
                      <motion.img
                        key={images[imgIndex]}
                        src={images[imgIndex]}
                        alt={c.title}
                        className="h-full w-full object-cover"
                        initial={reduce ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.25 }}
                      />
                    </button>
                    {images.length > 1 && (
                      <>
                        <button onClick={() => setImgIndex((imgIndex - 1 + images.length) % images.length)}
                          className="absolute left-3 top-1/2 -translate-y-1/2 rounded-lg bg-black/40 p-2 text-white backdrop-blur-sm transition hover:bg-black/60 lg:opacity-0 lg:group-hover:opacity-100"
                          aria-label="Previous image">
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button onClick={() => setImgIndex((imgIndex + 1) % images.length)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg bg-black/40 p-2 text-white backdrop-blur-sm transition hover:bg-black/60 lg:opacity-0 lg:group-hover:opacity-100"
                          aria-label="Next image">
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      </>
                    )}
                  </>
                ) : (
                  <CampaignImage campaign={c} variant="hero" hideTitle />
                )}
              </div>

              {images.length > 1 && (
                <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                  {images.slice(0, 6).map((src, i) => (
                    <button key={src} onClick={() => setImgIndex(i)}
                      className={`h-16 w-24 flex-shrink-0 overflow-hidden rounded-lg ${i === imgIndex ? 'ring-2 ring-primary-500 ring-offset-2' : 'opacity-70 hover:opacity-100'}`}
                      aria-label={`Show image ${i + 1}`}>
                      <img src={src} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Founder (organizer) row */}
            <div className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white px-4 py-3">
              <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-50 text-base font-bold text-primary-700">
                {avatar ? <img src={avatar} alt={founderName} className="h-full w-full object-cover" /> : founderName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-gray-500"><span className="font-semibold text-gray-900">{founderName}</span> is raising for this startup</p>
                {founder.companyName && (
                  <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-gray-500">
                    <Building className="h-3.5 w-3.5 flex-shrink-0" />{founder.companyName}
                  </p>
                )}
              </div>
              {c.location && (
                <span className="hidden items-center gap-1 text-xs text-gray-500 sm:inline-flex"><MapPin className="h-3.5 w-3.5" />{c.location}</span>
              )}
            </div>

            {/* Mobile funding summary (the full card sits at the bottom on small screens) */}
            <div className="rounded-2xl border border-gray-100 bg-white p-4 lg:hidden">
              <div className="flex items-center gap-4">
                <ProgressRing percent={progress} size={56} stroke={5} reduce={reduce} />
                <div className="min-w-0">
                  <p className="text-xl font-bold text-gray-900">{fmt(raised)}</p>
                  <p className="text-xs text-gray-500">raised of {fmt(target)} · {Number(c.investorCount) || 0} investors</p>
                </div>
              </div>
              {c.fundingActivity?.last24h > 0 && (
                <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-primary-700">
                  <TrendingUp className="h-3.5 w-3.5" /> {c.fundingActivity.last24h} investment{c.fundingActivity.last24h === 1 ? '' : 's'} in the last 24 hours
                </p>
              )}
              <div className="mt-4 grid grid-cols-2 gap-2">
                {canInvest ? (
                  <button onClick={() => setShowInvest(true)} className="rounded-xl bg-primary-600 py-2.5 text-sm font-semibold text-white hover:bg-primary-700">
                    Invest now
                  </button>
                ) : blockedReason === 'login' ? (
                  <Link to="/login" state={{ from: location.pathname }} className="rounded-xl border border-primary-600 py-2.5 text-center text-sm font-semibold text-primary-700">
                    Log in to invest
                  </Link>
                ) : (
                  <span className="rounded-xl bg-gray-100 py-2.5 text-center text-xs font-semibold text-gray-500">{blockedReason}</span>
                )}
                <button onClick={handleShare} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 py-2.5 text-sm font-semibold text-gray-800">
                  {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />} {copied ? 'Copied' : 'Share'}
                </button>
              </div>
            </div>

            {/* Private tag (renders nothing for owners, admins, signed-out users) */}
            <div className="flex flex-wrap items-center gap-2 empty:hidden">
              <TagButton
                campaign={c}
                onChange={(tag) => setCampaign((prev) => (prev ? { ...prev, myTag: tag } : prev))}
              />
            </div>

            {/* Section nav */}
            {sections.length > 1 && (
              <nav className="sticky top-16 z-20 -mx-4 bg-gray-50/90 px-4 py-2 backdrop-blur sm:-mx-0 sm:px-0" aria-label="Campaign sections">
                <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {sections.map((s) => (
                    <button
                      key={s.key}
                      ref={(el) => { pillRefs.current[s.key] = el; }}
                      onClick={() => goToSection(s.key)}
                      aria-current={active === s.key ? 'true' : undefined}
                      className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                        active === s.key ? 'bg-gray-900 text-white' : 'border border-gray-200 bg-white text-gray-700 hover:border-gray-400'
                      }`}
                    >
                      {(() => { const I = SECTION_META[s.key]?.icon; return I ? <I className="mr-1.5 inline h-3.5 w-3.5 -translate-y-px" /> : null; })()}
                      {s.label}{s.key === 'support' && supportCount > 0 ? ` (${supportCount})` : ''}
                    </button>
                  ))}
                </div>
              </nav>
            )}

            {/* Sections */}
            {sections.some((x) => x.key !== 'support') ? (
              sections.filter((x) => x.key !== 'support').map(renderSection)
            ) : (
              <div className="rounded-2xl border border-gray-100 bg-white p-10 text-center text-gray-500">
                The founder hasn't added details yet.
              </div>
            )}

            {c.status === 'approved' && (
              <ShareCard
                campaign={c}
                title={c.title}
                url={`${window.location.origin}/campaign/${c.id}`}
                image={images[0]}
                onCopy={copyLink}
                copied={copied}
              />
            )}

            {sections.some((x) => x.key === 'support') && renderSection({ key: 'support' })}
          </div>

          {/* ── RIGHT ── */}
          <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
            {/* Funding card */}
            <div ref={fundingRef} className="rounded-2xl border border-gray-100 bg-white p-6">
<div className="flex items-center gap-4">
                <ProgressRing percent={progress} reduce={reduce} />
                <div className="min-w-0">
                  <p className="text-2xl font-bold text-gray-900 sm:text-3xl">{fmt(raised)}</p>
                  <p className="text-sm text-gray-500">raised of <span className="font-semibold text-gray-800">{fmt(target)}</span></p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="flex items-center gap-2.5 rounded-xl bg-gray-50 px-3 py-2.5">
                  <Users className="h-4 w-4 flex-shrink-0 text-gray-400" />
                  <div>
                    <p className="text-lg font-bold leading-none text-gray-900">{Number(c.investorCount) || 0}</p>
                    <p className="mt-0.5 text-[11px] text-gray-500">Investors</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl bg-gray-50 px-3 py-2.5">
                  <Clock className="h-4 w-4 flex-shrink-0 text-gray-400" />
                  <div>
                    <p className="text-lg font-bold leading-none text-gray-900">{daysLeft === null ? '—' : daysLeft}</p>
                    <p className="mt-0.5 text-[11px] text-gray-500">
                      {daysLeft === null ? 'Starts on approval' : daysLeft === 0 ? 'Ended' : 'Days left'}
                    </p>
                  </div>
                </div>
              </div>

                            <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-gray-500">Min. investment</dt>
                  <dd className="font-semibold text-gray-900">{fmt(c.minimumInvestment)}</dd>
                </div>
                {Number(c.maximumInvestment) > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Max. investment</dt>
                    <dd className="font-semibold text-gray-900">{fmt(c.maximumInvestment)}</dd>
                  </div>
                )}
                {c.endsAt && (
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Ends</dt>
                    <dd className="font-semibold text-gray-900">{fmtDate(c.endsAt)}</dd>
                  </div>
                )}
              </dl>

              <div className="mt-5">
                {canInvest ? (
                  <button onClick={() => setShowInvest(true)}
                    className="w-full rounded-xl bg-primary-600 py-3.5 font-semibold text-white transition hover:bg-primary-700">
                    Invest now
                  </button>
                ) : blockedReason === 'login' ? (
                  <Link to="/login" state={{ from: location.pathname }}
                    className="block w-full rounded-xl border border-primary-600 py-3.5 text-center font-semibold text-primary-700 hover:bg-primary-50">
                    Log in to invest
                  </Link>
                ) : (
                  <div className="w-full rounded-xl bg-gray-100 py-3.5 text-center text-sm font-semibold text-gray-500">
                    {blockedReason}
                  </div>
                )}
              </div>
              <button onClick={handleShare}
                className={`mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold transition ${copied ? 'border-green-200 bg-green-50 text-green-700' : 'border-gray-200 text-gray-800 hover:bg-gray-50'}`}>
                {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />} {copied ? 'Link copied' : 'Share'}
              </button>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-gray-400">
                <ShieldCheck className="h-3.5 w-3.5" /> Secured by Paystack (test mode)
              </p>

              {/* Momentum + recent investments: amounts and times only, investors are never named */}
              {c.fundingActivity?.recent?.length > 0 && (
                <div className="mt-5 border-t border-gray-100 pt-5">
                  {c.fundingActivity.last24h > 0 && (
                    <p className="mb-4 flex items-center gap-2 text-sm font-semibold text-primary-700">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-50">
                        <TrendingUp className="h-4 w-4" />
                      </span>
                      {c.fundingActivity.last24h} investment{c.fundingActivity.last24h === 1 ? '' : 's'} in the last 24 hours
                    </p>
                  )}
                  <ul className="space-y-3">
                    {c.fundingActivity.recent.slice(0, 3).map((inv, i) => {
                      const isTop = inv.amount === c.fundingActivity.topAmount && c.fundingActivity.recent.length > 1;
                      const isFirst = c.fundingActivity.firstAt && new Date(inv.at).getTime() === new Date(c.fundingActivity.firstAt).getTime();
                      return (
                        <li key={`${inv.at}-${i}`} className="flex items-center gap-3">
                          <span className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full ${isTop ? 'bg-amber-50 text-amber-600' : 'bg-gray-100 text-gray-500'}`}>
                            {isTop ? <Trophy className="h-4 w-4" /> : <Wallet className="h-4 w-4" />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-gray-900">An investor</p>
                            <p className="text-xs text-gray-500">
                              <span className="font-semibold text-gray-700">{fmt(inv.amount)}</span>
                              {' · '}
                              {isTop ? 'Top investment' : isFirst ? 'First investment' : i === 0 ? 'Most recent' : timeAgo(inv.at)}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>

          </aside>
        </div>

        {/* Similar campaigns section */}
        {related && related.length > 0 && (
          <motion.section
            className="mt-16 border-t border-gray-200 pt-12"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: 0.5 }}
          >
            <div className="mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Similar campaigns</h2>
              <p className="text-gray-600">Explore more opportunities in <span className="font-semibold text-gray-900">{c.category}</span></p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((r, idx) => (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-50px' }}
                  transition={{ duration: 0.4, delay: idx * 0.1 }}
                >
                  <CampaignCard campaign={r} />
                </motion.div>
              ))}
            </div>
          </motion.section>
        )}
      </main>

      <div ref={footerRef}><Footer /></div>

      {/* Mobile sticky invest bar */}
      {showInvestBar && (
        <motion.div
          className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 backdrop-blur-md lg:hidden"
          initial={reduce ? false : { y: '100%' }}
          animate={{ y: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-gray-900">{c.title}</p>
              <p className="text-xs text-gray-500"><span className="font-semibold text-primary-700">{Math.round(progress)}% funded</span> · {fmt(raised)}</p>
            </div>
            <button onClick={() => setShowInvest(true)}
              className="flex-shrink-0 rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700">
              Invest now
            </button>
          </div>
        </motion.div>
      )}

      {lightbox && images.length > 0 && (
        <Lightbox images={images} index={imgIndex} onIndex={setImgIndex} onClose={() => setLightbox(false)} />
      )}

      {showInvest && (
        <InvestmentModal
          isOpen={showInvest}
          campaign={c}
          onClose={() => setShowInvest(false)}
          onInvestmentSuccess={() => { setShowInvest(false); loadCampaign(); }}
        />
      )}
    </div>
  );
};

export default CampaignDisplay;