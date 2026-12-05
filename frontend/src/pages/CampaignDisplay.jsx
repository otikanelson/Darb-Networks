// CampaignDisplay

import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useInView } from "react-intersection-observer";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { useTransition } from "../context/TransitionContext";
import { buildImageUrl, buildApiUrl } from "../config/apiUrl";
import ApiService from "../services/apiService";
import DOMPurify from "dompurify";
import { CountUp, MilestonePath } from "../animations";
import {
  Heart, Share2, MapPin, Eye, Users, DollarSign,
  ArrowLeft, Edit, Play, Star, CheckCircle, AlertTriangle,
  TrendingUp, Building, BarChart2, Shield, Lightbulb,
  Target, BookOpen, Award, ExternalLink, Check, ChevronLeft,
  ChevronRight, Zap, Flag, FileText, X,
} from "lucide-react";
import UnifiedNavbar from "../components/layout/Navbars";
import Footer from "../components/layout/Footer";
import CampaignCard from "../components/ui/CampaignCard";
import InvestmentModal from "../components/ui/InvestmentModal";
import DocumentsCard from "../components/ui/DocumentsCard";

// ─── helpers ──────────────────────────────────────────────────────────────────
const fmt = (n) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency", currency: "NGN",
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(n || 0);

const pct = (cur, tgt) => (tgt > 0 ? Math.min((cur / tgt) * 100, 100) : 0);

// Safely render HTML from rich editor OR plain text
const RichContent = ({ html, className = "" }) => {
  if (!html) return null;
  const isHtml = /<[a-z][\s\S]*>/i.test(html);
  if (isHtml) {
    return (
      <div
        className={`prose prose-sm max-w-none prose-headings:text-gray-900 prose-p:text-gray-700 prose-li:text-gray-700 prose-strong:text-gray-900 prose-a:text-primary-600 ${className}`}
        dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }}
      />
    );
  }
  return (
    <p className={`text-gray-700 leading-relaxed whitespace-pre-wrap text-sm ${className}`}>
      {html}
    </p>
  );
};

// Section block with icon + title
const Section = ({ icon: Icon, title, children, accent = false }) => (
  <div className={`rounded-2xl p-6 md:p-8 ${accent ? "bg-primary-50 border border-primary-100" : "bg-white border border-gray-100"} shadow-sm`}>
    <div className="flex items-center gap-2 mb-4">
      {Icon && <div className={`p-2 rounded-lg ${accent ? "bg-primary-100" : "bg-gray-100"}`}><Icon className={`h-4 w-4 ${accent ? "text-primary-700" : "text-gray-600"}`} /></div>}
      <h3 className="text-base font-semibold text-gray-900">{title}</h3>
    </div>
    {children}
  </div>
);

// Stat pill
const Stat = ({ label, value, sub }) => (
  <div className="text-center">
    <div className="text-2xl font-bold text-gray-900">{value}</div>
    {sub && <div className="text-xs text-gray-400">{sub}</div>}
    <div className="text-xs text-gray-500 mt-0.5">{label}</div>
  </div>
);

// ─── Image gallery lightbox ───────────────────────────────────────────────────
const Gallery = ({ images }) => {
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  if (!images?.length) return null;

  const prev = () => setIdx((i) => (i - 1 + images.length) % images.length);
  const next = () => setIdx((i) => (i + 1) % images.length);

  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        {images.slice(0, 6).map((src, i) => (
          <button key={i} onClick={() => { setIdx(i); setOpen(true); }}
            className="relative aspect-square overflow-hidden rounded-xl bg-gray-100 hover:opacity-90 transition">
            <img src={src} alt={`gallery-${i}`} className="w-full h-full object-cover" />
            {i === 5 && images.length > 6 && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white font-semibold text-lg">
                +{images.length - 6}
              </div>
            )}
          </button>
        ))}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <button onClick={(e) => { e.stopPropagation(); prev(); }}
            className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/30 text-white p-3  ">
            <ChevronLeft className="h-6 w-6" />
          </button>
          <img src={images[idx]} alt="" className="max-h-[85vh] max-w-[90vw] object-contain rounded-xl"
            onClick={(e) => e.stopPropagation()} />
          <button onClick={(e) => { e.stopPropagation(); next(); }}
            className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/30 text-white p-3  ">
            <ChevronRight className="h-6 w-6" />
          </button>
          <button onClick={() => setOpen(false)}
            className="absolute top-4 right-4 bg-white/20 hover:bg-white/30 text-white p-2  ">
            <X className="h-5 w-5" />
          </button>
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/70 text-sm">
            {idx + 1} / {images.length}
          </div>
        </div>
      )}
    </>
  );
};

// ─── Video embed helper ───────────────────────────────────────────────────────
const VideoEmbed = ({ url }) => {
  if (!url) return null;
  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/);
  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);

  if (ytMatch) {
    return (
      <div className="aspect-video rounded-xl overflow-hidden bg-black">
        <iframe
          src={`https://www.youtube.com/embed/${ytMatch[1]}`}
          className="w-full h-full" allowFullScreen
          title="Campaign video"
        />
      </div>
    );
  }
  if (vimeoMatch) {
    return (
      <div className="aspect-video rounded-xl overflow-hidden bg-black">
        <iframe
          src={`https://player.vimeo.com/video/${vimeoMatch[1]}`}
          className="w-full h-full" allowFullScreen
          title="Campaign video"
        />
      </div>
    );
  }
  return (
    <a href={url} target="_blank" rel="noopener noreferrer"
      className="inline-flex items-center gap-2 px-4 py-2.5 bg-gray-900 text-white rounded-xl hover:bg-gray-800 text-sm font-medium transition">
      <Play className="h-4 w-4" /> Watch Video <ExternalLink className="h-3.5 w-3.5" />
    </a>
  );
};

// ─── Main component ───────────────────────────────────────────────────────────
const CampaignDisplay = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { transitionState, endTransition } = useTransition();

  const [campaign, setCampaign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isFavorited, setIsFavorited] = useState(false);
  const [relatedCampaigns, setRelatedCampaigns] = useState([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [showInvestmentModal, setShowInvestmentModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showTransition, setShowTransition] = useState(() => transitionState.isTransitioning);

  // Track when the funding card scrolls out of view
  const { ref: fundingCardRef, inView: fundingCardInView } = useInView({ threshold: 0.2 });
  // Hide the bar when the footer comes into view
  const { ref: footerRef, inView: footerInView } = useInView({ threshold: 0.1 });

  useEffect(() => { 
    if (id) { 
      loadCampaign(); 
      loadRelated(); 
    } 
  }, [id]);

  // Handle transition animation
  useEffect(() => {
    if (transitionState.isTransitioning) {
      setShowTransition(true);
      const timer = setTimeout(() => {
        setShowTransition(false);
        endTransition();
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [transitionState.isTransitioning, endTransition]);

  // Scroll to top on every campaign navigation
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [id]);

  const loadCampaign = async () => {
    try {
      // Don't show loading spinner if we're transitioning (better UX)
      if (!showTransition) {
        setLoading(true);
      }
      setError(null);
      
      const res = await ApiService.get(buildApiUrl(`/campaigns/${id}`));
      if (!res.success && !res.data) throw new Error("Failed to load campaign");
      setCampaign(res.data || res);
      setIsFavorited(res.data?.isFavorited || res.isFavorited || false);
    } catch (e) { 
      setError(e.response?.data?.message || e.message); 
    } finally { 
      setLoading(false); 
    }
  };

  const loadRelated = async () => {
    try {
      const res = await fetch(buildApiUrl(`/campaigns/${id}/related?limit=4`));
      if (res.ok) { const r = await res.json(); if (r.success) setRelatedCampaigns(r.data || []); }
    } catch { /* silent */ }
  };

  const handleFavorite = async () => {
    if (!isAuthenticated()) { navigate("/login"); return; }
    setFavoriteLoading(true);
    try {
      const res = await ApiService.post(buildApiUrl(`/campaigns/${id}/favorite`), {});
      if (res.success || res.data) {
        const data = res.data || res;
        setIsFavorited(data.isFavorited); 
        setCampaign(p => ({ ...p, favoriteCount: data.favoriteCount ?? p.favoriteCount })); 
      }
    } catch (e) { 
      console.error('Error favoriting campaign:', e);
    } finally { 
      setFavoriteLoading(false); 
    }
  };

  const handleShare = () => {
    const url = `${window.location.origin}/campaign/${id}`;
    if (navigator.share) { navigator.share({ title: campaign?.title || 'Campaign', url }); }
    else { navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
  };

  // Optimistic rendering: use real data OR card data from the transition context
  const displayCampaign = campaign || (showTransition ? transitionState.cardData : null);

  // ── Early returns — must come before any code that uses activeCampaign ────
  if (!displayCampaign && loading) return (
    <div className="min-h-screen bg-gray-50">
      <UnifiedNavbar variant="display" />
      {/* Hero Skeleton */}
      <div className="relative w-full h-64 md:h-[460px] bg-gray-200 animate-pulse">
        <div className="absolute bottom-0 left-0 right-0 px-4 sm:px-8 pb-8">
          <div className="max-w-7xl mx-auto">
            <div className="flex gap-2 mb-3">
              <div className="h-6 w-20 bg-gray-300" />
              <div className="h-6 w-24 bg-gray-300" />
            </div>
            <div className="h-10 bg-gray-300 rounded-lg w-3/4 mb-3" />
            <div className="flex gap-4">
              <div className="h-4 w-24 bg-gray-300 rounded" />
              <div className="h-4 w-28 bg-gray-300 rounded" />
              <div className="h-4 w-20 bg-gray-300 rounded" />
            </div>
          </div>
        </div>
      </div>
      {/* Body Skeleton */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-5">
            <div className="flex gap-2">
              <div className="h-10 w-24 bg-white rounded-xl animate-pulse" />
              <div className="h-10 w-24 bg-white rounded-xl animate-pulse" />
            </div>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="flex border-b border-gray-100 p-2 gap-2">
                <div className="h-10 w-28 bg-gray-100 rounded animate-pulse" />
                <div className="h-10 w-32 bg-gray-100 rounded animate-pulse" />
                <div className="h-10 w-36 bg-gray-100 rounded animate-pulse" />
              </div>
              <div className="p-6 md:p-8 space-y-4">
                <div className="h-6 bg-gray-100 rounded w-3/4 animate-pulse" />
                <div className="h-4 bg-gray-100 rounded w-full animate-pulse" />
                <div className="h-4 bg-gray-100 rounded w-5/6 animate-pulse" />
                <div className="h-32 bg-gray-100 rounded-lg animate-pulse mt-4" />
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <div className="h-10 bg-gray-100 rounded w-2/3 mb-2 animate-pulse" />
              <div className="h-4 bg-gray-100 rounded w-1/2 mb-4 animate-pulse" />
              <div className="h-2.5 bg-gray-100 mb-5 animate-pulse" />
              <div className="grid grid-cols-3 gap-2 mb-5 py-4 border-y border-gray-50">
                {[1, 2, 3].map(i => (
                  <div key={i} className="text-center">
                    <div className="h-8 bg-gray-100 rounded w-12 mx-auto mb-1 animate-pulse" />
                    <div className="h-3 bg-gray-100 rounded w-16 mx-auto animate-pulse" />
                  </div>
                ))}
              </div>
              <div className="h-12 bg-gray-100 rounded-xl animate-pulse" />
            </div>
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <div className="h-3 bg-gray-100 rounded w-32 mb-4 animate-pulse" />
              <div className="flex items-start gap-3">
                <div className="h-14 w-14 bg-gray-100 animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-5 bg-gray-100 rounded w-32 animate-pulse" />
                  <div className="h-4 bg-gray-100 rounded w-24 animate-pulse" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );

  if (error || !displayCampaign) return (
    <div className="min-h-screen bg-gray-50">
      <UnifiedNavbar variant="display" />
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <AlertTriangle className="mx-auto h-16 w-16 text-red-400 mb-4" />
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Campaign Not Found</h1>
        <p className="text-gray-500 mb-8">{error}</p>
        <button onClick={() => navigate("/dashboard")} className="bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700">Browse Campaigns</button>
      </div>
      <Footer />
    </div>
  );

  // ── Safe from here: activeCampaign is guaranteed non-null ─────────────────
  const activeCampaign = displayCampaign;

  const progress = pct(activeCampaign.currentAmount || activeCampaign.current_amount, activeCampaign.targetAmount || activeCampaign.target_amount);
  const daysLeft = activeCampaign.daysRemaining ?? activeCampaign.durationDays ?? activeCampaign.days_left ?? 0;

  const canInvest = () =>
    isAuthenticated() &&
    user?.userType === 'investor' &&
    user?.id !== activeCampaign?.creator?.id &&
    activeCampaign?.status === "approved" &&
    progress < 100 &&
    daysLeft > 0;

  const canEdit = () =>
    isAuthenticated() &&
    user?.id === activeCampaign?.creator?.id &&
    ["draft", "rejected"].includes(activeCampaign?.status);

  const heroImg = () => {
    const u = activeCampaign.mainImageUrl || activeCampaign.main_image_url;
    if (!u) return "/assets/placeholder-campaign.jpg";
    return u.startsWith("http") ? u : buildImageUrl(u);
  };

  const avatarUrl = () => {
    const u = activeCampaign.creator?.profileImageUrl || activeCampaign.founder_avatar;
    if (!u) return null;
    return u.startsWith("http") ? u : buildImageUrl(u);
  };

  // Parse multiple video URLs (comma-separated from editor)
  const videoUrls = activeCampaign.videoUrl
    ? activeCampaign.videoUrl.split(",").map(v => v.trim()).filter(Boolean)
    : [];

  // Gallery images (from campaign_images table or fallback to main image)
  const galleryImages = activeCampaign.galleryImages || [];
  
  // Carousel images: combine main image with gallery images
  const carouselImages = [];
  if (activeCampaign.mainImageUrl || activeCampaign.main_image_url) {
    const mainUrl = (activeCampaign.mainImageUrl || activeCampaign.main_image_url).startsWith('http') 
      ? (activeCampaign.mainImageUrl || activeCampaign.main_image_url)
      : buildImageUrl(activeCampaign.mainImageUrl || activeCampaign.main_image_url);
    carouselImages.push(mainUrl);
  }
  // Gallery images are objects { image_url, ... } — extract the URL
  galleryImages.forEach((img) => {
    const url = img?.image_url || img;
    if (url && typeof url === 'string' && url !== carouselImages[0]) {
      carouselImages.push(url);
    }
  });
  
  // If no images at all, use placeholder or transition image
  if (carouselImages.length === 0) {
    if (showTransition && transitionState.imageUrl) {
      carouselImages.push(transitionState.imageUrl);
    } else {
      carouselImages.push("/assets/placeholder-campaign.jpg");
    }
  }
  
  // Carousel navigation functions
  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % carouselImages.length);
  };
  
  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + carouselImages.length) % carouselImages.length);
  };

  // ── tabs ──────────────────────────────────────────────────────────────────
  const TABS = [
    { id: "overview",   label: "Overview" },
    { id: "market",     label: "Market & Competition" },
    { id: "business",   label: "Business & Financials" },
    { id: "team",       label: "Team & Risks" },
    ...(activeCampaign.documents?.length ? [{ id: "documents", label: "Documents" }] : []),
    ...(activeCampaign.milestones?.length ? [{ id: "milestones", label: "Milestones" }] : []),
  ];

  const renderTab = () => {
    switch (activeTab) {
      case "overview":
        return (
          <div className="space-y-6">
            {/* Videos Section - if any */}
            {videoUrls.length > 0 && (
              <Section icon={Play} title="Campaign Video">
                <div className="space-y-4">
                  {videoUrls.map((url, i) => <VideoEmbed key={i} url={url} />)}
                </div>
              </Section>
            )}
            
            {activeCampaign.description && (
              <Section icon={BookOpen} title="About This Campaign">
                <RichContent html={activeCampaign.description} />
              </Section>
            )}
            {activeCampaign.problemStatement && (
              <Section icon={AlertTriangle} title="The Problem">
                <RichContent html={activeCampaign.problemStatement} />
              </Section>
            )}
            {activeCampaign.solution && (
              <Section icon={Lightbulb} title="Our Solution" accent>
                <RichContent html={activeCampaign.solution} />
              </Section>
            )}
            {activeCampaign.competitiveAdvantage && (
              <Section icon={Award} title="Competitive Advantage">
                <RichContent html={activeCampaign.competitiveAdvantage} />
              </Section>
            )}
            {!activeCampaign.description && !activeCampaign.problemStatement && !activeCampaign.solution && !videoUrls.length && (
              <div className="text-center py-16 text-gray-400">
                <BookOpen className="mx-auto h-12 w-12 mb-3 opacity-40" />
                <p>No overview content yet.</p>
              </div>
            )}
          </div>
        );

      case "market":
        return (
          <div className="space-y-6">
            {activeCampaign.marketAnalysis && (
              <Section icon={BarChart2} title="Market Analysis">
                <RichContent html={activeCampaign.marketAnalysis} />
              </Section>
            )}
            {activeCampaign.competitiveAdvantage && (
              <Section icon={Award} title="Competitive Advantage">
                <RichContent html={activeCampaign.competitiveAdvantage} />
              </Section>
            )}
            {!activeCampaign.marketAnalysis && !activeCampaign.competitiveAdvantage && (
              <div className="text-center py-16 text-gray-400">
                <BarChart2 className="mx-auto h-12 w-12 mb-3 opacity-40" />
                <p>Market details not provided yet.</p>
              </div>
            )}
          </div>
        );

      case "business":
        return (
          <div className="space-y-6">
            {activeCampaign.businessPlan && (
              <Section icon={Target} title="Business Plan">
                <RichContent html={activeCampaign.businessPlan} />
              </Section>
            )}
            {activeCampaign.financialProjections && (
              <Section icon={TrendingUp} title="Financial Projections" accent>
                <RichContent html={activeCampaign.financialProjections} />
              </Section>
            )}
            {!activeCampaign.businessPlan && !activeCampaign.financialProjections && (
              <div className="text-center py-16 text-gray-400">
                <Target className="mx-auto h-12 w-12 mb-3 opacity-40" />
                <p>Business details not provided yet.</p>
              </div>
            )}
          </div>
        );

      case "team":
        return (
          <div className="space-y-6">
            {activeCampaign.teamInformation && (
              <Section icon={Users} title="The Team">
                <RichContent html={activeCampaign.teamInformation} />
              </Section>
            )}
            {activeCampaign.risksAndChallenges && (
              <Section icon={Shield} title="Risks & Challenges">
                <RichContent html={activeCampaign.risksAndChallenges} />
              </Section>
            )}
            {!activeCampaign.teamInformation && !activeCampaign.risksAndChallenges && (
              <div className="text-center py-16 text-gray-400">
                <Users className="mx-auto h-12 w-12 mb-3 opacity-40" />
                <p>Team details not provided yet.</p>
              </div>
            )}
          </div>
        );

      case "documents":
        return (
          <div className="space-y-6">
            {activeCampaign.documents?.length > 0 ? (
              <>
                <DocumentsCard documents={activeCampaign.documents} />
              </>
            ) : (
              <div className="text-center py-16 text-gray-400">
                <FileText className="mx-auto h-12 w-12 mb-3 opacity-40" />
                <p>No supporting documents provided yet.</p>
              </div>
            )}
          </div>
        );

      case "milestones":
        return (
          <div className="space-y-4">
            {activeCampaign.milestones?.length ? (
              <>
                {/* Progress summary with MilestonePath visualization */}
                <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                  <span>{activeCampaign.milestones.filter(m => m.status === 'completed').length} of {activeCampaign.milestones.length} milestones completed</span>
                  <span className="font-medium text-primary-600">
                    {Math.round((activeCampaign.milestones.filter(m => m.status === 'completed').length / activeCampaign.milestones.length) * 100)}%
                  </span>
                </div>

                {/* MilestonePath visualization */}
                <motion.div
                  className="flex justify-center py-6 px-4 bg-gradient-to-r from-primary-50 to-blue-50 rounded-2xl border border-primary-100"
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                  viewport={{ once: false, amount: 0.2 }}>
                  <div className="text-primary-600">
                    <MilestonePath
                      milestones={activeCampaign.milestones}
                      progress={(activeCampaign.currentAmount || activeCampaign.current_amount) / (activeCampaign.targetAmount || activeCampaign.target_amount)}
                      orientation="horizontal"
                      mode="load"
                      className="w-full h-24"
                    />
                  </div>
                </motion.div>

                {activeCampaign.milestones.map((m, i) => {
                  const isCompleted = m.status === 'completed';
                  const isActive = m.status === 'active';
                  const pctFunded = m.targetAmount > 0
                    ? Math.min(Math.round((m.currentAmount / m.targetAmount) * 100), 100)
                    : 0;

                  return (
                    <motion.div key={m.id}
                      className={`rounded-2xl border p-5 transition-all ${
                        isCompleted ? 'bg-primary-50 border-primary-200' :
                        isActive    ? 'bg-blue-50 border-blue-200' :
                                      'bg-white border-gray-100'
                      }`}
                      initial={{ opacity: 0, x: -10 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.4, delay: i * 0.1, ease: "easeOut" }}
                      viewport={{ once: false, amount: 0.2 }}>
                      <div className="flex items-start gap-4">
                        {/* Step indicator */}
                        <div className={`w-8 h-8   flex items-center justify-center flex-shrink-0 text-sm font-bold mt-0.5 ${
                          isCompleted ? 'bg-primary-600 text-white' :
                          isActive    ? 'bg-blue-600 text-white' :
                                        'bg-gray-100 text-gray-500'
                        }`}>
                          {isCompleted ? <CheckCircle className="h-4 w-4" /> : i + 1}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                            <h4 className="font-semibold text-gray-900">{m.title}</h4>
                            <span className={`text-xs font-semibold px-2.5 py-1   ${
                              isCompleted ? 'bg-primary-100 text-primary-700' :
                              isActive    ? 'bg-blue-100 text-blue-700' :
                                            'bg-gray-100 text-gray-500'
                            }`}>
                              {m.status.charAt(0).toUpperCase() + m.status.slice(1)}
                            </span>
                          </div>

                          {m.description && (
                            <p className="text-sm text-gray-600 mb-3 leading-relaxed">{m.description}</p>
                          )}

                          {/* Funding bar */}
                          {m.targetAmount > 0 && (
                            <div className="mb-3">
                              <div className="w-full bg-gray-200   h-1.5 overflow-hidden">
                                <motion.div
                                  className={`h-full   ${isCompleted ? 'bg-primary-500' : 'bg-blue-500'}`}
                                  initial={{ width: 0 }}
                                  whileInView={{ width: `${pctFunded}%` }}
                                  transition={{ duration: 0.7, ease: "easeOut" }}
                                  viewport={{ once: false, amount: 0.2 }}
                                />
                              </div>
                              <div className="flex justify-between text-xs text-gray-500 mt-1">
                                <span>{new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(m.currentAmount || 0)} raised</span>
                                <span>Target: {new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(m.targetAmount)}</span>
                              </div>
                            </div>
                          )}

                          {/* Meta */}
                          <div className="flex flex-wrap gap-4 text-xs text-gray-400">
                            {m.targetDate && (
                              <span className="flex items-center gap-1">
                                <Flag className="h-3 w-3" />
                                Target: {new Date(m.targetDate).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </span>
                            )}
                            {m.completedAt && (
                              <span className="flex items-center gap-1 text-primary-600">
                                <CheckCircle className="h-3 w-3" />
                                Completed: {new Date(m.completedAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </>
            ) : (
              <div className="text-center py-16 text-gray-400">
                <Flag className="mx-auto h-12 w-12 mb-3 opacity-40" />
                <p>No milestones defined for this campaign.</p>
              </div>
            )}
          </div>
        );

      default: return null;
    }
  };

  // ── render ─────────────────────────────────────────────────────────────────
  const showInvestBar = canInvest() && !fundingCardInView && !footerInView;

  return (
    <div className="min-h-screen bg-gray-50">
      <UnifiedNavbar variant="display" />

      {/* ── Hero — transition image paints instantly, real image cross-fades in ── */}
      <div className="relative w-full h-56 sm:h-64 md:h-80 lg:h-96 bg-gray-900 overflow-hidden group">

        {/* Transition placeholder — shown immediately, fades out as real image arrives */}
        {showTransition && transitionState.imageUrl && (
          <motion.img
            src={transitionState.imageUrl}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
            initial={{ opacity: 0.9 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.4, delay: 0.2, ease: "easeInOut" }}
          />
        )}

        {/* Real hero image */}
        <motion.img
          key={carouselImages[currentImageIndex]}
          src={carouselImages[currentImageIndex]}
          alt={activeCampaign.title}
          className="absolute inset-0 w-full h-full object-cover"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.85 }}
          transition={{ duration: 0.35, delay: showTransition ? 0.15 : 0, ease: "easeOut" }}
          onError={(e) => { e.target.src = "/assets/placeholder-campaign.jpg"; }}
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

        {/* Carousel arrows */}
        {carouselImages.length > 1 && (
          <>
            <button onClick={prevImage}
              className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white p-2 sm:p-3 rounded-lg transition opacity-0 group-hover:opacity-100 backdrop-blur-sm z-10"
              aria-label="Previous image">
              <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
            <button onClick={nextImage}
              className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white p-2 sm:p-3 rounded-lg transition opacity-0 group-hover:opacity-100 backdrop-blur-sm z-10"
              aria-label="Next image">
              <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
            <div className="absolute bottom-16 sm:bottom-20 md:bottom-24 left-1/2 -translate-x-1/2 flex gap-1.5 sm:gap-2 z-10">
              {carouselImages.map((_, i) => (
                <button key={i} onClick={() => setCurrentImageIndex(i)}
                  className={`h-1.5 sm:h-2 rounded-full transition-all ${
                    i === currentImageIndex ? 'w-6 sm:w-8 bg-white' : 'w-1.5 sm:w-2 bg-white/50 hover:bg-white/75'
                  }`}
                  aria-label={`Go to image ${i + 1}`} />
              ))}
            </div>
          </>
        )}

        {/* Back button */}
        <button onClick={() => navigate(-1)}
          className="absolute top-3 left-3 sm:top-4 sm:left-4 bg-white/20 backdrop-blur-sm text-white p-1.5 sm:p-2 rounded-lg hover:bg-white/30 transition z-10">
          <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
        </button>

        {/* Hero text overlay */}
        <motion.div
          className="absolute bottom-0 left-0 right-0 px-3 sm:px-4 md:px-8 pb-4 sm:pb-6 md:pb-8"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.1, ease: "easeOut" }}
        >
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-2 sm:mb-3">
              <span className="px-2 sm:px-3 py-0.5 sm:py-1 bg-white/20 backdrop-blur-sm text-white rounded-md text-xs font-medium border border-white/20">
                {activeCampaign.category}
              </span>
              {activeCampaign.isFeatured && (
                <span className="flex items-center gap-1 px-2 sm:px-3 py-0.5 sm:py-1 bg-yellow-400/90 text-yellow-900 rounded-md text-xs font-semibold">
                  <Star className="h-3 w-3" /> Featured
                </span>
              )}
              {activeCampaign.isUrgent && (
                <span className="flex items-center gap-1 px-2 sm:px-3 py-0.5 sm:py-1 bg-red-500/90 text-white rounded-md text-xs font-semibold">
                  <Zap className="h-3 w-3" /> Urgent
                </span>
              )}
              {progress >= 100 && (
                <span className="flex items-center gap-1 px-2 sm:px-3 py-0.5 sm:py-1 bg-primary-500/90 text-white rounded-md text-xs font-semibold">
                  <CheckCircle className="h-3 w-3" /> Fully Funded
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-white leading-tight max-w-4xl mb-2 sm:mb-3">
              {activeCampaign.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 md:gap-4 text-white/80 text-xs sm:text-sm">
              <span className="flex items-center gap-1 sm:gap-1.5"><MapPin className="h-3 w-3 sm:h-4 sm:w-4" />{activeCampaign.location}</span>
              <span className="flex items-center gap-1 sm:gap-1.5"><Eye className="h-3 w-3 sm:h-4 sm:w-4" />{(activeCampaign.viewCount || 0).toLocaleString()} views</span>
              <span className="hidden sm:flex items-center gap-1.5"><Heart className="h-4 w-4" />{activeCampaign.favoriteCount || 0} saves</span>
              <span className="hidden sm:flex items-center gap-1.5"><Users className="h-4 w-4" />{activeCampaign.investorCount || 0} investors</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ── Body — slides up into view ── */}
      <motion.div
        className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8${showInvestBar ? ' pb-24' : ''}`}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.12, ease: "easeOut" }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">

          {/* ── LEFT: content ── */}
          <div className="lg:col-span-2 space-y-4 sm:space-y-5">

            {/* action bar */}
            <div className="flex items-center justify-between flex-wrap gap-2 sm:gap-3">
              <div className="flex gap-2 flex-wrap">
                <button onClick={handleFavorite} disabled={favoriteLoading}
                  className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl border text-xs sm:text-sm font-medium transition ${isFavorited ? "bg-red-50 border-red-200 text-red-600" : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"}`}>
                  <Heart className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${isFavorited ? "fill-current" : ""}`} />
                  {isFavorited ? "Saved" : "Save"}
                </button>
                <button onClick={handleShare}
                  className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-xl text-xs sm:text-sm font-medium hover:bg-gray-50 transition">
                  {copied ? <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary-600" /> : <Share2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
                  {copied ? "Copied!" : "Share"}
                </button>
                {canEdit() && (
                  <button onClick={() => navigate(`/edit-campaign/${activeCampaign.id}`)}
                    className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 bg-blue-600 text-white rounded-xl text-xs sm:text-sm font-medium hover:bg-blue-700 transition">
                    <Edit className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Edit Campaign
                  </button>
                )}
              </div>
            </div>

            {/* tabs */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="flex overflow-x-auto border-b border-gray-100 scrollbar-hide">
                {TABS.map((t) => (
                  <button key={t.id} onClick={() => setActiveTab(t.id)}
                    className={`flex-shrink-0 px-3 sm:px-5 py-2.5 sm:py-3.5 text-xs sm:text-sm font-medium border-b-2 transition whitespace-nowrap ${
                      activeTab === t.id
                        ? "border-primary-600 text-primary-700 bg-primary-50/50"
                        : "border-transparent text-gray-500 hover:text-gray-700"
                    }`}>
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="p-4 sm:p-6 md:p-8">
                {renderTab()}
              </div>
            </div>

            {/* related */}
            {relatedCampaigns.length > 0 && (
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4">More Like This</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {relatedCampaigns.map((c) => <CampaignCard key={c.id} campaign={c} size="preview" />)}
                </div>
              </div>
            )}
          </div>

          {/* ── RIGHT: sidebar ── */}
          <div className="space-y-4">

            {/* funding card */}
            <motion.div ref={fundingCardRef} className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-gray-100"
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              viewport={{ once: false, amount: 0.2 }}>
              <div className="mb-1">
                <span className="text-2xl sm:text-3xl font-bold text-gray-900">{fmt(activeCampaign.currentAmount)}</span>
              </div>
              <p className="text-xs sm:text-sm text-gray-500 mb-3 sm:mb-4">
                raised of <span className="font-semibold text-gray-800">{fmt(activeCampaign.targetAmount)}</span> goal
              </p>

              <div className="w-full bg-gray-100 h-2 sm:h-2.5 mb-1 overflow-hidden rounded-full">
                <motion.div className="h-full rounded-full bg-gradient-to-r from-primary-500 to-primary-600"
                  initial={{ width: 0 }}
                  whileInView={{ width: `${progress}%` }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                  viewport={{ once: false, amount: 0.2 }} />
              </div>
              <p className="text-xs text-gray-400 mb-4 sm:mb-5">{Math.round(progress)}% funded</p>

              <div className="grid grid-cols-3 gap-2 mb-4 sm:mb-5 py-3 sm:py-4 border-y border-gray-50">
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">
                    <CountUp 
                      from={0} 
                      to={activeCampaign.investorCount || 0} 
                      duration={1.2} 
                      format="plain" 
                      threshold={0.2} 
                    />
                  </div>
                  {activeCampaign.investorCount !== undefined && <div className="text-xs text-gray-400">{Math.min(1, activeCampaign.investorCount) ? "" : ""}</div>}
                  <div className="text-xs text-gray-500 mt-0.5">Investors</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">
                    <CountUp 
                      from={0} 
                      to={daysLeft} 
                      duration={1} 
                      format="plain" 
                      threshold={0.2} 
                    />
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">Days Left</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">
                    <CountUp 
                      from={0} 
                      to={activeCampaign.favoriteCount || 0} 
                      duration={1.2} 
                      format="plain" 
                      threshold={0.2} 
                    />
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">Saves</div>
                </div>
              </div>

              <div className="space-y-2 sm:space-y-2.5 text-xs sm:text-sm mb-4 sm:mb-5">
                <div className="flex justify-between">
                  <span className="text-gray-500">Min. Investment</span>
                  <span className="font-semibold text-gray-900">{fmt(activeCampaign.minimumInvestment)}</span>
                </div>
                {activeCampaign.maximumInvestment && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Max. Investment</span>
                    <span className="font-semibold text-gray-900">{fmt(activeCampaign.maximumInvestment)}</span>
                  </div>
                )}
                {activeCampaign.endDate && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Deadline</span>
                    <span className="font-semibold text-gray-900">
                      {new Date(activeCampaign.endDate).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}
                    </span>
                  </div>
                )}
              </div>

              {canInvest() ? (
                <button onClick={() => setShowInvestmentModal(true)}
                  className="w-full bg-primary-600 text-white py-3 sm:py-3.5 rounded-xl text-sm sm:text-base font-semibold hover:bg-primary-700 transition flex items-center justify-center gap-2 shadow-sm">
                  <DollarSign className="h-4 w-4 sm:h-5 sm:w-5" /> Invest Now
                </button>
              ) : (
                <div className="w-full py-3 sm:py-3.5 rounded-xl font-semibold text-center bg-gray-100 text-gray-400 text-xs sm:text-sm">
                  {!isAuthenticated() ? "Log in to Invest"
                    : user?.userType === 'founder' ? "Manage Campaign"
                    : user?.userType === 'admin' ? "Admins Cannot Invest"
                    : user?.id === activeCampaign?.creator?.id ? "Your Campaign"
                    : progress >= 100 ? "Fully Funded"
                    : daysLeft <= 0 ? "Campaign Ended"
                    : activeCampaign?.status !== "approved" ? "Not Yet Open"
                    : "Cannot Invest"}
                </div>
              )}
              {canInvest() && <p className="text-xs text-gray-400 text-center mt-2">Secure payments via Paystack</p>}
            </motion.div>

            {/* creator card */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">Campaign Creator</p>
              <div className="flex items-start gap-3">
                <div className="h-14 w-14 rounded-xl bg-gray-100 overflow-hidden flex-shrink-0 flex items-center justify-center border border-gray-200">
                  {avatarUrl() ? (
                    <img src={avatarUrl()} alt={activeCampaign.creator?.fullName} className="h-full w-full object-cover"
                      onError={(e) => { e.target.style.display = "none"; }} />
                  ) : (
                    <span className="text-gray-600 font-bold text-xl">{activeCampaign.creator?.fullName?.charAt(0) || "?"}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="font-semibold text-gray-900 truncate">{activeCampaign.creator?.fullName || "Unknown"}</p>
                    {activeCampaign.creator?.isVerified && <CheckCircle className="h-4 w-4 text-primary-500 flex-shrink-0" />}
                  </div>
                  {activeCampaign.creator?.company && (
                    <p className="text-sm text-gray-500 flex items-center gap-1 mt-0.5">
                      <Building className="h-3 w-3" />{activeCampaign.creator.company}
                    </p>
                  )}
                  {activeCampaign.creator?.bio && (
                    <p className="text-xs text-gray-500 mt-2 leading-relaxed line-clamp-4">{activeCampaign.creator.bio}</p>
                  )}
                  {activeCampaign.creator?.website && (
                    <a href={activeCampaign.creator.website} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-primary-600 hover:underline mt-2">
                      <ExternalLink className="h-3 w-3" /> Website
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* campaign meta */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">Campaign Details</p>
              <div className="space-y-2.5 text-sm">
                {[
                  { label: "Category", value: activeCampaign.category },
                  { label: "Location", value: activeCampaign.location },
                  { label: "Status", value: activeCampaign.status?.charAt(0).toUpperCase() + activeCampaign.status?.slice(1) },
                  activeCampaign.approvedAt && { label: "Approved", value: new Date(activeCampaign.approvedAt).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) },
                  activeCampaign.startDate && { label: "Start Date", value: new Date(activeCampaign.startDate).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) },
                  activeCampaign.endDate && { label: "End Date", value: new Date(activeCampaign.endDate).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) },
                  { label: "Duration", value: `${activeCampaign.durationDays || activeCampaign.totalDurationDays || "—"} days` },
                  activeCampaign.createdAt && { label: "Posted", value: new Date(activeCampaign.createdAt).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) },
                ].filter(Boolean).map(({ label, value }) => (
                  <div key={label} className="flex justify-between items-center py-1.5 border-b border-gray-50 last:border-0">
                    <span className="text-gray-500">{label}</span>
                    <span className="font-medium text-gray-900 text-right max-w-[55%] truncate">{value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* documents card */}
            {activeCampaign.documents && activeCampaign.documents.length > 0 && (
              <DocumentsCard documents={activeCampaign.documents} />
            )}

            {/* admin feedback */}
            {activeCampaign.adminComments && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm">
                <p className="font-semibold text-amber-800 mb-1">Admin Feedback</p>
                <p className="text-amber-700 leading-relaxed">{activeCampaign.adminComments}</p>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* ── Related Campaigns — full width below the grid ── */}
      {relatedCampaigns.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 sm:pb-12">
          <div className="border-t border-gray-100 pt-8">
            <div className="flex items-center justify-between mb-4 sm:mb-6">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-gray-900">More in {activeCampaign.category}</h2>
                <p className="text-sm text-gray-500 mt-0.5">Similar campaigns you might be interested in</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {relatedCampaigns.map((c) => (
                <CampaignCard key={c.id} campaign={c} size="preview" />
              ))}
            </div>
          </div>
        </div>
      )}

      <div ref={footerRef}>
        <Footer />
      </div>

      {/* ── Sticky invest bar — appears when funding card scrolls out of view ── */}
      {showInvestBar && (
        <motion.div 
          className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200 shadow-lg"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-900 truncate">{activeCampaign.title}</p>
              <p className="text-xs text-gray-500">
                <span className="font-semibold text-primary-600">{Math.round(progress)}% funded</span>
                {' · '}{fmt(activeCampaign.currentAmount)} raised
              </p>
            </div>
            <button
              onClick={() => setShowInvestmentModal(true)}
              className="flex-shrink-0 flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold px-6 py-2.5   transition-all hover:scale-105 shadow-md shadow-primary-200"
            >
              <DollarSign className="h-4 w-4" />
              Invest Now
            </button>
          </div>
        </motion.div>
      )}

      {showInvestmentModal && (
        <InvestmentModal
          isOpen={showInvestmentModal}
          campaign={activeCampaign}
          onClose={() => setShowInvestmentModal(false)}
          onInvestmentSuccess={() => { setShowInvestmentModal(false); loadCampaign(); }}
        />
      )}
    </div>
  );
};

export default CampaignDisplay;
