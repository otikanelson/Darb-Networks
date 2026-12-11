// CampaignDisplay - Phase 3 Redesign
// Single-scroll layout: left content (media + sections), right sticky sidebar (funding + founder)

import React, { useState, useEffect, useReducedMotion, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useInView } from "react-intersection-observer";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { useTransition } from "../context/TransitionContext";
import { buildImageUrl, buildApiUrl } from "../config/apiUrl";
import ApiService from "../services/apiService";
import DOMPurify from "dompurify";
import { CountUp } from "../animations";
import {
  Share2, MapPin, Eye, Users, DollarSign,
  ArrowLeft, Edit, Play, Star, CheckCircle, AlertTriangle,
  TrendingUp, Building, BarChart2, Shield, Lightbulb,
  Target, BookOpen, Award, ExternalLink, Check, ChevronLeft,
  ChevronRight, Zap, Flag, FileText, X,
} from "lucide-react";
import UnifiedNavbar from "../components/layout/Navbars";
import Footer from "../components/layout/Footer";
import CampaignCard from "../components/ui/CampaignCard";
import InvestmentModal from "../components/ui/InvestmentModal";
import CampaignImage from "../components/ui/CampaignImage";
import MilestoneTrail from "../components/campaign/MilestoneTrail";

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
const Section = ({ icon: Icon, title, children, accent = false, id = null }) => (
  <div id={id} className={`rounded-2xl p-6 md:p-8 ${accent ? "bg-primary-50 border border-primary-100" : "bg-white border border-gray-100"} shadow-sm`}>
    <div className="flex items-center gap-2 mb-4">
      {Icon && <div className={`p-2 rounded-lg ${accent ? "bg-primary-100" : "bg-gray-100"}`}><Icon className={`h-4 w-4 ${accent ? "text-primary-700" : "text-gray-600"}`} /></div>}
      <h3 className="text-base font-semibold text-gray-900">{title}</h3>
    </div>
    {children}
  </div>
);

// Video embed helper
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

// Image gallery lightbox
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
            className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/30 text-white p-3 rounded-lg">
            <ChevronLeft className="h-6 w-6" />
          </button>
          <img src={images[idx]} alt="" className="max-h-[85vh] max-w-[90vw] object-contain rounded-xl"
            onClick={(e) => e.stopPropagation()} />
          <button onClick={(e) => { e.stopPropagation(); next(); }}
            className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/30 text-white p-3 rounded-lg">
            <ChevronRight className="h-6 w-6" />
          </button>
          <button onClick={() => setOpen(false)}
            className="absolute top-4 right-4 bg-white/20 hover:bg-white/30 text-white p-2 rounded-lg">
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

// Section navigation pills (scroll-spy)
const SectionNav = ({ sections, activeSection, onSectionClick }) => {
  const prefersReducedMotion = useReducedMotion();
  
  return (
    <div className="sticky top-16 z-30 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60 border-b border-gray-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex overflow-x-auto gap-2 py-3">
          {sections.map(section => (
            <button
              key={section.id}
              onClick={() => onSectionClick(section.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                activeSection === section.id
                  ? 'bg-primary-600 text-white shadow-md'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {section.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

// ─── Main component ───────────────────────────────────────────────────────────
const CampaignDisplay = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { transitionState, endTransition } = useTransition();
  const prefersReducedMotion = useReducedMotion();
  const sectionRefsMap = useRef({});

  const [campaign, setCampaign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [relatedCampaigns, setRelatedCampaigns] = useState([]);
  const [showInvestmentModal, setShowInvestmentModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showTransition, setShowTransition] = useState(() => transitionState.isTransitioning);
  const [activeSection, setActiveSection] = useState("overview");

  // Intersection observers for scroll-spy
  const observersMap = useRef({});

  const { ref: fundingCardRef } = useInView({ threshold: 0.2 });
  const { ref: footerRef } = useInView({ threshold: 0.1 });

  useEffect(() => { 
    if (id) { 
      loadCampaign();
      loadRelated();
    } 
  }, [id]);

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

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [id]);

  // Setup scroll-spy observers
  useEffect(() => {
    if (!campaign) return;

    const sections = getSections(campaign);
    
    sections.forEach(section => {
      const element = document.getElementById(section.id);
      if (!element) return;

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setActiveSection(section.id);
          }
        },
        { threshold: 0.3 }
      );
      observer.observe(element);
      observersMap.current[section.id] = observer;
    });

    return () => {
      Object.values(observersMap.current).forEach(obs => obs.disconnect());
    };
  }, [campaign]);

  const loadCampaign = async () => {
    try {
      if (!showTransition) {
        setLoading(true);
      }
      setError(null);
      
      const data = await ApiService.get(buildApiUrl(`/campaigns/${id}`));
      if (!data || !data.id) throw new Error('Campaign not found');
      setCampaign(data);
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

  const handleShare = () => {
    const url = `${window.location.origin}/campaign/${id}`;
    if (navigator.share) { navigator.share({ title: campaign?.title || 'Campaign', url }); }
    else { navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
  };

  const displayCampaign = campaign || (showTransition ? transitionState.cardData : null);

  // ── Early returns ────
  if (!displayCampaign && loading) return (
    <div className="min-h-screen bg-gray-50">
      <UnifiedNavbar variant="display" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="animate-pulse space-y-6">
          <div className="h-96 bg-gray-200 rounded-2xl" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              <div className="h-6 bg-gray-200 rounded w-3/4" />
              <div className="h-4 bg-gray-200 rounded w-full" />
              <div className="h-4 bg-gray-200 rounded w-5/6" />
            </div>
            <div className="space-y-4">
              <div className="h-48 bg-gray-200 rounded-xl" />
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
        <button onClick={() => navigate("/campaigns")} className="bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700">Browse Campaigns</button>
      </div>
      <Footer />
    </div>
  );

  const activeCampaign = displayCampaign;
  const progress = pct(activeCampaign.currentAmount || activeCampaign.current_amount, activeCampaign.targetAmount || activeCampaign.target_amount);

  const canInvest = () =>
    isAuthenticated() &&
    user?.userType === 'investor' &&
    !activeCampaign?.isOwner &&
    activeCampaign?.status === "approved" &&
    progress < 100 &&
    activeCampaign?.daysLeft > 0;

  const canEdit = () =>
    activeCampaign?.isOwner &&
    ["draft", "rejected"].includes(activeCampaign?.status);

  // Parse video URLs
  const videoUrls = activeCampaign.videoUrl
    ? activeCampaign.videoUrl.split(",").map(v => v.trim()).filter(Boolean)
    : [];

  // Gallery images
  const galleryImages = (activeCampaign.galleryImages || []).map(img => {
    const url = img?.image_url || img;
    return typeof url === 'string' ? url : null;
  }).filter(Boolean);

  const carouselImages = [];
  if (activeCampaign.mainImageUrl || activeCampaign.main_image_url) {
    const mainUrl = (activeCampaign.mainImageUrl || activeCampaign.main_image_url).startsWith('http') 
      ? (activeCampaign.mainImageUrl || activeCampaign.main_image_url)
      : buildImageUrl(activeCampaign.mainImageUrl || activeCampaign.main_image_url);
    carouselImages.push(mainUrl);
  }
  galleryImages.forEach((url) => {
    if (url && url !== carouselImages[0]) {
      carouselImages.push(url);
    }
  });

  // Helper: get available sections based on campaign data
  const getSections = (camp) => {
    const sections = [
      { id: "overview", label: "Overview" }
    ];
    if (camp.marketAnalysis || camp.competitiveAdvantage) sections.push({ id: "market", label: "Market & Competition" });
    if (camp.businessPlan || camp.financialProjections) sections.push({ id: "business", label: "Business & Financials" });
    if (camp.teamInformation || camp.risksAndChallenges) sections.push({ id: "team", label: "Team & Risks" });
    if (camp.milestones?.length) sections.push({ id: "milestones", label: "Milestones" });
    if (camp.documents?.length) sections.push({ id: "documents", label: "Documents" });
    return sections;
  };

  const sections = getSections(activeCampaign);

  const handleSectionClick = (sectionId) => {
    setActiveSection(sectionId);
    const element = document.getElementById(sectionId);
    if (element) {
      const offset = 100;
      const topPosition = element.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top: topPosition, behavior: 'smooth' });
    }
  };

  // ─── RENDER ───────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50">
      <UnifiedNavbar variant="display" />

      {/* Section navigation (sticky) */}
      {sections.length > 1 && (
        <SectionNav sections={sections} activeSection={activeSection} onSectionClick={handleSectionClick} />
      )}

      {/* Main grid: left content + right sticky sidebar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT COLUMN: Media + Sections */}
        <div className="lg:col-span-2 space-y-8">
          {/* Hero image */}
          <div className="rounded-2xl overflow-hidden aspect-video bg-gray-200 shadow-md">
            <CampaignImage
              campaign={activeCampaign}
              variant="hero"
              hideTitle
              className="w-full h-full"
              imgClassName="w-full h-full object-cover"
            />
          </div>

          {/* Gallery (if has images) */}
          {galleryImages.length > 0 && (
            <Gallery images={galleryImages} />
          )}

          {/* Overview section */}
          <div id="overview" className="space-y-6">
            {/* Videos Section */}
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

            {!activeCampaign.description && !activeCampaign.problemStatement && !activeCampaign.solution && !videoUrls.length && (
              <div className="text-center py-16 text-gray-400">
                <BookOpen className="mx-auto h-12 w-12 mb-3 opacity-40" />
                <p>No overview content yet.</p>
              </div>
            )}
          </div>

          {/* Market section */}
          {(activeCampaign.marketAnalysis || activeCampaign.competitiveAdvantage) && (
            <div id="market" className="space-y-6">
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
            </div>
          )}

          {/* Business section */}
          {(activeCampaign.businessPlan || activeCampaign.financialProjections) && (
            <div id="business" className="space-y-6">
              {activeCampaign.businessPlan && (
                <Section icon={Target} title="Business Plan">
                  <RichContent html={activeCampaign.businessPlan} />
                </Section>
              )}
              {activeCampaign.financialProjections && (
                <Section icon={TrendingUp} title="Financial Projections">
                  <RichContent html={activeCampaign.financialProjections} />
                </Section>
              )}
            </div>
          )}

          {/* Team section */}
          {(activeCampaign.teamInformation || activeCampaign.risksAndChallenges) && (
            <div id="team" className="space-y-6">
              {activeCampaign.teamInformation && (
                <Section icon={Users} title="Team">
                  <RichContent html={activeCampaign.teamInformation} />
                </Section>
              )}
              {activeCampaign.risksAndChallenges && (
                <Section icon={Shield} title="Risks & Challenges">
                  <RichContent html={activeCampaign.risksAndChallenges} />
                </Section>
              )}
            </div>
          )}

          {/* Milestones section */}
          {activeCampaign.milestones?.length > 0 && (
            <div id="milestones">
              <Section icon={Zap} title="Milestones">
                <MilestoneTrail milestones={activeCampaign.milestones} completed={0} />
              </Section>
            </div>
          )}

          {/* Documents section */}
          {activeCampaign.documents?.length > 0 && (
            <div id="documents">
              <Section icon={FileText} title="Documents">
                <div className="space-y-3">
                  {activeCampaign.documents.map((doc, idx) => (
                    <a key={idx} href={doc.url} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition group">
                      <FileText className="h-4 w-4 text-gray-500 group-hover:text-primary-600 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-700 group-hover:text-primary-600 truncate">{doc.name || `Document ${idx + 1}`}</p>
                        {doc.size && <p className="text-xs text-gray-500">{(doc.size / 1024).toFixed(0)} KB</p>}
                      </div>
                      <ExternalLink className="h-4 w-4 text-gray-400 flex-shrink-0" />
                    </a>
                  ))}
                </div>
              </Section>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Sticky Sidebar (Funding Card + Founder Info) */}
        <div className="lg:sticky lg:top-20 lg:h-fit space-y-6">
          {/* Funding Card */}
          <div ref={fundingCardRef} className="bg-white rounded-2xl p-6 shadow-md border border-gray-100">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-widest mb-4">Funding Status</h3>

            {/* Amount */}
            <div className="mb-4">
              <div className="flex justify-between items-baseline mb-2">
                <span className="text-3xl font-bold text-gray-900">
                  ₦<CountUp end={activeCampaign.currentAmount || activeCampaign.current_amount || 0} duration={1} format />
                </span>
                <span className="text-sm text-gray-500">of ₦{new Intl.NumberFormat("en-NG").format(activeCampaign.targetAmount || activeCampaign.target_amount || 0)}</span>
              </div>
              <p className="text-xs text-gray-500 mb-3">{progress.toFixed(0)}% funded</p>

              {/* Progress bar */}
              <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-700 ${
                    progress >= 100 ? 'bg-green-500' : 'bg-primary-600'
                  }`}
                  style={{ width: `${Math.min(progress, 100)}%` }}
                />
              </div>
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-2 gap-3 py-4 border-t border-b border-gray-100 mb-5">
              <div className="text-center">
                <div className="text-lg font-bold text-gray-900">{activeCampaign.investorCount || 0}</div>
                <div className="text-xs text-gray-500">Investors</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-gray-900">{activeCampaign.daysLeft ?? "—"}</div>
                <div className="text-xs text-gray-500">Days Left</div>
              </div>
            </div>

            {/* Action buttons */}
            {canInvest() && (
              <button
                onClick={() => setShowInvestmentModal(true)}
                className="w-full bg-primary-600 text-white py-3 rounded-xl font-semibold hover:bg-primary-700 transition mb-3"
              >
                Invest Now
              </button>
            )}

            {canEdit() && (
              <button
                onClick={() => navigate(`/campaign/${id}/edit`)}
                className="w-full border-2 border-primary-600 text-primary-600 py-3 rounded-xl font-semibold hover:bg-primary-50 transition mb-3"
              >
                <Edit className="h-4 w-4 inline mr-2" /> Edit Campaign
              </button>
            )}

            {!canInvest() && !canEdit() && activeCampaign.status === "approved" && (
              <div className="text-center py-3 text-sm text-gray-500">
                {progress >= 100 ? "Fully funded" : "Funding in progress"}
              </div>
            )}

            {activeCampaign.status !== "approved" && (
              <div className="text-center py-3 text-sm text-amber-600 bg-amber-50 rounded-lg">
                Campaign {activeCampaign.status}
              </div>
            )}

            {/* Share button */}
            <button
              onClick={handleShare}
              className="w-full border border-gray-200 text-gray-700 py-2.5 rounded-lg font-medium hover:bg-gray-50 transition flex items-center justify-center gap-2 text-sm"
            >
              <Share2 className="h-4 w-4" />
              {copied ? "Copied!" : "Share"}
            </button>
          </div>

          {/* Founder Card */}
          <div className="bg-white rounded-2xl p-6 shadow-md border border-gray-100">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">Campaign Creator</p>
            <div className="flex gap-3">
              <div className="h-14 w-14 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-bold flex-shrink-0">
                {(activeCampaign.founder?.fullName || "?").charAt(0).toUpperCase()}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-1.5">
                  <h4 className="font-semibold text-gray-900 text-sm">{activeCampaign.founder?.fullName || "Anonymous"}</h4>
                  {activeCampaign.founder?.isVerified && <CheckCircle className="h-4 w-4 text-primary-500 flex-shrink-0" />}
                </div>
                {activeCampaign.founder?.companyName && (
                  <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                    <Building className="h-3 w-3" />{activeCampaign.founder?.companyName}
                  </p>
                )}
                <p className="text-xs text-gray-500 mt-1">{activeCampaign.creator_email || ""}</p>
              </div>
            </div>
          </div>

          {/* Campaign Meta */}
          <div className="bg-white rounded-2xl p-6 shadow-md border border-gray-100">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">Campaign Details</p>
            <div className="space-y-2.5 text-sm">
              {[
                { label: "Category", value: activeCampaign.category },
                { label: "Location", value: activeCampaign.location },
                { label: "Status", value: activeCampaign.status?.charAt(0).toUpperCase() + activeCampaign.status?.slice(1) },
                activeCampaign.approvedAt && { label: "Approved", value: new Date(activeCampaign.approvedAt).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) },
                { label: "Ends", value: activeCampaign.endsAt ? new Date(activeCampaign.endsAt).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) : "On approval" },
              ].filter(Boolean).map(({ label, value }) => (
                <div key={label} className="flex justify-between items-center py-1.5 border-b border-gray-50 last:border-0">
                  <span className="text-gray-500 text-xs">{label}</span>
                  <span className="font-medium text-gray-900 text-right text-xs max-w-[55%] truncate">{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Admin feedback (if any) */}
          {activeCampaign.adminComments && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm">
              <p className="font-semibold text-amber-800 mb-1">Admin Feedback</p>
              <p className="text-amber-700 leading-relaxed text-xs">{activeCampaign.adminComments}</p>
            </div>
          )}
        </div>
      </div>

      {/* Related campaigns */}
      {relatedCampaigns.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 sm:pb-16">
          <div className="border-t border-gray-200 pt-12">
            <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-6">More in {activeCampaign.category}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {relatedCampaigns.map(camp => (
                <CampaignCard key={camp.id} campaign={camp} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Investment modal */}
      {showInvestmentModal && (
        <InvestmentModal
          campaign={activeCampaign}
          onClose={() => setShowInvestmentModal(false)}
          onSuccess={() => { setShowInvestmentModal(false); loadCampaign(); }}
        />
      )}

      <div ref={footerRef}>
        <Footer />
      </div>
    </div>
  );
};

export default CampaignDisplay;
