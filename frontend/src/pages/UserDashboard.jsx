import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import UnifiedNavbar from "../components/layout/Navbars";
import Footer from "../components/layout/Footer";
import { buildApiUrl, buildImageUrl } from "../config/apiUrl";
import CampaignCard from "../components/ui/CampaignCard";
import CampaignService from "../services/CampaignService";
import ApiService from "../services/apiService";
import toast from "react-hot-toast";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from "chart.js";
import { Line } from "react-chartjs-2";
import {
  Eye, Heart, PenLine, DollarSign, Bookmark, Plus, FileText,
  Clock, AlertTriangle, RefreshCw, CheckCircle, XCircle,
  Edit, Trash2, Sparkles, TrendingUp, LayoutGrid, Copy, ExternalLink,
  Users, Target, Calendar, AlertCircle, ChevronDown, Zap,
} from "lucide-react";
import { CountUp, FadeIn, Stagger, useReducedMotion } from "../animations";
import DarbLoader from "../components/DarbLoader";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

// Ã¢â€â‚¬Ã¢â€â‚¬ Pulsing dot component Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
const PulsingDot = () => {
  const prefersReduced = useReducedMotion();
  
  // Create styles dynamically
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.4; }
      }
      @media (prefers-reduced-motion: reduce) {
        .pulse-dot {
          animation: none !important;
          opacity: 1;
        }
      }
      .pulse-dot {
        animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
      }
    `;
    document.head.appendChild(style);
    return () => style.remove();
  }, []);
  
  return (
    <span className="pulse-dot inline-block w-2 h-2 bg-green-500 rounded-full" title="Activity indicator" />
  );
};

// Ã¢â€â‚¬Ã¢â€â‚¬ helpers Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
const STATUS_STYLES = {
  draft: { bg: "bg-gray-100 text-gray-700", dot: "bg-gray-400", icon: FileText },
  submitted: { bg: "bg-amber-100 text-amber-700", dot: "bg-amber-400", icon: Clock },
  approved: { bg: "bg-primary-100 text-primary-700", dot: "bg-primary-500", icon: CheckCircle },
  rejected: { bg: "bg-red-100 text-red-700", dot: "bg-red-500", icon: XCircle },
};

const StatusBadge = ({ status }) => {
  const s = STATUS_STYLES[status] || STATUS_STYLES.draft;
  const Icon = s.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold ${s.bg}`}>
      <span className={`w-1.5 h-1.5 ${s.dot}`} />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
};

// Animated counter
const AnimCount = ({ value }) => {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (!value) return;
    let start = 0;
    const step = Math.ceil(value / 20);
    const t = setInterval(() => {
      start = Math.min(start + step, value);
      setDisplay(start);
      if (start >= value) clearInterval(t);
    }, 30);
    return () => clearInterval(t);
  }, [value]);
  return <span>{display}</span>;
};

// Format currency
const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 }).format(amount);
};

// Format percentage
const formatPercent = (value) => {
  return `${(value || 0).toFixed(1)}%`;
};

const MyCampaigns = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();

  const isFounder = user?.userType?.toLowerCase() === "founder";
  const isInvestor = user?.userType?.toLowerCase() === "investor";

  // Ã¢â€â‚¬Ã¢â€â‚¬ FOUNDER STATE Ã¢â€â‚¬Ã¢â€â‚¬
  const [founderCampaigns, setFounderCampaigns] = useState([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState(null);
  const [campaignAnalytics, setCampaignAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  // Ã¢â€â‚¬Ã¢â€â‚¬ INVESTOR STATE Ã¢â€â‚¬Ã¢â€â‚¬
  const [campaignData, setCampaignData] = useState({
    viewed: [], favorites: [],
    funded: [],
  });
  const [activeTab, setActiveTab] = useState("viewed");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Ã¢â€â‚¬Ã¢â€â‚¬ REDIRECT if not authenticated Ã¢â€â‚¬Ã¢â€â‚¬
  useEffect(() => {
    if (!isAuthenticated()) navigate("/login", { state: { from: "/my-campaigns" } });
  }, [isAuthenticated, navigate]);

  // Ã¢â€â‚¬Ã¢â€â‚¬ REDIRECT if not founder or investor Ã¢â€â‚¬Ã¢â€â‚¬
  useEffect(() => {
    if (isAuthenticated() && user && !isFounder && !isInvestor) {
      navigate("/dashboard");
    }
  }, [user, isAuthenticated, isFounder, isInvestor, navigate]);

  // Ã¢â€â‚¬Ã¢â€â‚¬ LOAD DATA Ã¢â€â‚¬Ã¢â€â‚¬
  useEffect(() => {
    if (!isAuthenticated() || !user) return;

    if (isFounder) {
      loadFounderCampaigns();
    } else if (isInvestor) {
      loadInvestorData();
    }
  }, [user, isAuthenticated, isFounder, isInvestor]);

  // Ã¢â€â‚¬Ã¢â€â‚¬ LOAD FOUNDER CAMPAIGNS Ã¢â€â‚¬Ã¢â€â‚¬
  const loadFounderCampaigns = async () => {
    try {
      setLoading(true);
      const data = await CampaignService.getCreatedCampaigns();
      const all = data.all || [];
      setFounderCampaigns(all);

      // Auto-select first campaign if available
      if (all.length > 0 && !selectedCampaignId) {
        const firstId = all[0].id;
        setSelectedCampaignId(firstId);
        loadCampaignAnalytics(firstId);
      }
    } catch (error) {
      console.error("Error loading founder campaigns:", error);
      toast.error("Failed to load campaigns");
    } finally {
      setLoading(false);
    }
  };

  // Ã¢â€â‚¬Ã¢â€â‚¬ LOAD CAMPAIGN ANALYTICS Ã¢â€â‚¬Ã¢â€â‚¬
  const loadCampaignAnalytics = async (campaignId) => {
    if (!campaignId) return;
    try {
      setLoadingAnalytics(true);
      const response = await ApiService.get(`/api/campaigns/${campaignId}/analytics`);
      setCampaignAnalytics(response);
    } catch (error) {
      console.error("Error loading campaign analytics:", error);
      setCampaignAnalytics(null);
    } finally {
      setLoadingAnalytics(false);
    }
  };

  // Ã¢â€â‚¬Ã¢â€â‚¬ HANDLE CAMPAIGN SELECTION Ã¢â€â‚¬Ã¢â€â‚¬
  const handleSelectCampaign = (campaignId) => {
    setSelectedCampaignId(campaignId);
    loadCampaignAnalytics(campaignId);
  };

  // Ã¢â€â‚¬Ã¢â€â‚¬ LOAD INVESTOR DATA Ã¢â€â‚¬Ã¢â€â‚¬
  const loadInvestorData = async (force = false) => {
    try {
      setLoading(true);
      if (force) setRefreshing(true);
      const data = await CampaignService.getAllMyCampaignsData(user);
      setCampaignData(data);
    } catch (error) {
      console.error("Error loading investor data:", error);
      toast.error("Some data could not be loaded. Please refresh.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Ã¢â€â‚¬Ã¢â€â‚¬ REFRESH Ã¢â€â‚¬Ã¢â€â‚¬
  const handleRefresh = async () => {
    if (isFounder) {
      await loadFounderCampaigns();
      if (selectedCampaignId) {
        await loadCampaignAnalytics(selectedCampaignId);
      }
    } else {
      await loadInvestorData(true);
    }
  };

  // Ã¢â€â‚¬Ã¢â€â‚¬ DELETE CAMPAIGN Ã¢â€â‚¬Ã¢â€â‚¬
  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
    try {
      const token = localStorage.getItem("authToken");
      const res = await fetch(buildApiUrl(`/campaigns/${id}`), {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        await loadFounderCampaigns();
        toast.success("Campaign deleted");
      } else {
        const r = await res.json();
        toast.error(r.message || "Delete failed");
      }
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Delete failed");
    }
  };

  // Ã¢â€â‚¬Ã¢â€â‚¬ FAVORITE TOGGLE (INVESTOR) Ã¢â€â‚¬Ã¢â€â‚¬
  const handleFavoriteToggle = async (campaignId) => {
    try {
      const result = await CampaignService.toggleFavoriteCampaign(campaignId);
      const updated = await CampaignService.getFavoriteCampaigns();
      setCampaignData(p => ({ ...p, favorites: updated }));
      return result;
    } catch (error) {
      console.error("Favorite toggle error:", error);
      return false;
    }
  };

  // Ã¢â€â‚¬Ã¢â€â‚¬ COPY LINK Ã¢â€â‚¬Ã¢â€â‚¬
  const handleCopyLink = (campaignId) => {
    const link = `${window.location.origin}/campaign/${campaignId}`;
    navigator.clipboard.writeText(link);
    toast.success("Link copied to clipboard");
  };

  if (!isAuthenticated()) return null;

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  // Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜ FOUNDER VIEW Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜
  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  if (isFounder) {
    const selectedCampaign = founderCampaigns.find(c => c.id === selectedCampaignId);

    return (
      <div className="min-h-screen bg-gray-50">
        <UnifiedNavbar variant="campaigns" />

        {/* Ã¢â€â‚¬Ã¢â€â‚¬ Hero banner Ã¢â€â‚¬Ã¢â€â‚¬ */}
        <div className="relative overflow-hidden bg-gray-900 h-40 md:h-52">
          <div className="absolute inset-0 bg-gradient-to-r from-gray-900 via-gray-900/85 to-primary-900/60" />
          <motion.div
            animate={{ y: [0, -12, 0], opacity: [0.12, 0.22, 0.12] }}
            transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-6 right-24 w-56 h-56 bg-primary-500 blur-3xl pointer-events-none"
          />
          <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 h-full flex items-center justify-between">
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.55 }}>
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4 text-primary-400" />
                <span className="text-primary-400 text-xs font-semibold uppercase tracking-widest">Founder Hub</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-white">My Campaigns</h1>
            </motion.div>
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex items-center justify-center gap-2 px-3 py-2 md:px-4 md:py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs md:text-sm font-medium border border-white/20 transition-all disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 md:h-4 md:w-4 ${refreshing ? "animate-spin" : ""}`} />
              {refreshing ? "RefreshingÃ¢â‚¬Â¦" : "Refresh"}
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {loading ? (
            <div className="flex justify-center py-24">
              <DarbLoader size={48} variant="spinner" />
            </div>
          ) : founderCampaigns.length === 0 ? (
            // Empty state
            <FadeIn variant="scaleIn" duration={0.5}>
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-primary-100 to-primary-200 rounded-2xl flex items-center justify-center mx-auto mb-5">
                  <Zap className="h-8 w-8 text-primary-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Your campaign starts here</h3>
                <p className="text-sm text-gray-500 max-w-sm mx-auto mb-6">
                  Create your first campaign to track performance
                </p>
                <button
                  onClick={() => navigate("/pages/CreateCampaign")}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold transition-all hover:scale-105"
                >
                  <Plus className="h-4 w-4" />
                  Create your campaign
                </button>
              </div>
            </FadeIn>
          ) : (
            <>
              {/* Campaign dropdown selector */}
              {founderCampaigns.length > 1 && (
                <div className="mb-8">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Select Campaign</label>
                  <div className="relative">
                    <select
                      value={selectedCampaignId || ""}
                      onChange={(e) => handleSelectCampaign(e.target.value)}
                      className="w-full md:w-80 px-4 py-2.5 border border-gray-300 rounded-lg bg-white text-gray-900 font-medium appearance-none cursor-pointer hover:border-gray-400 transition-colors"
                    >
                      <option value="">Choose a campaign...</option>
                      {founderCampaigns.map((campaign) => (
                        <option key={campaign.id} value={campaign.id}>
                          {campaign.title} ({campaign.status})
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-3 h-5 w-5 text-gray-400 pointer-events-none" />
                  </div>
                </div>
              )}

              {selectedCampaign ? (
                <motion.div
                  key={selectedCampaign.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
                      CAMPAIGN HEADER
                      Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden mb-8">
                    <div className="relative h-72 md:h-96 overflow-hidden">
                      {selectedCampaign.main_image_url ? (
                        <img
                          src={buildImageUrl(selectedCampaign.main_image_url)}
                          alt={selectedCampaign.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center">
                          <FileText className="h-12 w-12 text-gray-400" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

                      {/* Status badge */}
                      <div className="absolute top-4 left-4 z-10">
                        <StatusBadge status={selectedCampaign.status} />
                      </div>

                      {/* Campaign info overlay */}
                      <div className="absolute bottom-6 left-6 right-6 z-10">
                        <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">{selectedCampaign.title}</h1>
                        {selectedCampaign.admin_comments && selectedCampaign.status === "rejected" && (
                          <div className="bg-red-500/90 backdrop-blur-sm rounded-lg px-4 py-3 mb-3 max-w-2xl">
                            <div className="flex gap-3">
                              <AlertCircle className="h-5 w-5 text-white flex-shrink-0 mt-0.5" />
                              <div>
                                <p className="font-semibold text-white text-sm">Admin Feedback</p>
                                <p className="text-red-50 text-sm mt-1">{selectedCampaign.admin_comments}</p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="px-6 py-4 border-t border-gray-100 flex flex-wrap gap-3">
                      <button
                        onClick={() => navigate(`/campaign/${selectedCampaign.id}`)}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors"
                      >
                        <ExternalLink className="h-4 w-4" />
                        View Public Page
                      </button>
                      <button
                        onClick={() => handleCopyLink(selectedCampaign.id)}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-900 text-sm font-medium transition-colors"
                      >
                        <Copy className="h-4 w-4" />
                        Copy Link
                      </button>
                      {["draft", "rejected"].includes(selectedCampaign.status) && (
                        <button
                          onClick={() => navigate(`/edit-campaign/${selectedCampaign.id}`)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium transition-colors"
                        >
                          <Edit className="h-4 w-4" />
                          Edit
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
                      FUNDING SECTION
                      Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    {/* Funding progress */}
                    <div className="md:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-gray-900">Funding Progress</h3>
                        <DollarSign className="h-5 w-5 text-primary-600" />
                      </div>
                      {loadingAnalytics ? (
                        <div className="h-32 flex items-center justify-center">
                          <DarbLoader size={32} variant="spinner" />
                        </div>
                      ) : (
                        <>
                          <div className="mb-4">
                            <div className="flex items-baseline justify-between mb-2">
                              <span className="text-2xl font-bold text-gray-900">
                                {formatCurrency(campaignAnalytics?.amountRaised || 0)}
                              </span>
                              <span className="text-sm text-gray-500">
                                of {formatCurrency(selectedCampaign.target_amount || 0)}
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                              <div
                                className="bg-gradient-to-r from-primary-500 to-primary-600 h-full transition-all duration-500"
                                style={{
                                  width: `${Math.min(
                                    ((campaignAnalytics?.amountRaised || 0) / (selectedCampaign.target_amount || 1)) * 100,
                                    100
                                  )}%`,
                                }}
                              />
                            </div>
                            <p className="text-xs text-gray-500 mt-2">
                              {Math.round(
                                ((campaignAnalytics?.amountRaised || 0) / (selectedCampaign.target_amount || 1)) * 100
                              )}% funded
                            </p>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Key metrics */}
                    <div className="space-y-4">
                      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
                        <p className="text-xs text-gray-500 font-medium mb-1">Investors</p>
                        <p className="text-2xl font-bold text-gray-900">
                          {loadingAnalytics ? "Ã¢â‚¬â€" : campaignAnalytics?.investorCount || 0}
                        </p>
                      </div>
                      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
                        <p className="text-xs text-gray-500 font-medium mb-1">Min Investment</p>
                        <p className="text-sm font-semibold text-gray-900">
                          {formatCurrency(selectedCampaign.minimum_investment || 0)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
                      ENGAGEMENT METRICS
                      Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
                  {campaignAnalytics && (
                    <>
                      <Stagger staggerDelay={0.1} variant="fadeIn">
                        <FadeIn variant="slideUp" threshold={0.2} triggerOnce>
                          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
                            <div className="flex items-center gap-2 mb-2">
                              <p className="text-xs text-gray-500 font-medium">Total Views</p>
                              {campaignAnalytics.totalViews > 0 && <PulsingDot />}
                            </div>
                            <p className="text-3xl font-bold text-gray-900">
                              <CountUp from={0} to={campaignAnalytics.totalViews} duration={1.2} format="plain" />
                            </p>
                          </div>
                        </FadeIn>
                        <FadeIn variant="slideUp" threshold={0.2} triggerOnce>
                          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
                            <p className="text-xs text-gray-500 font-medium mb-2">Unique Viewers</p>
                            <p className="text-3xl font-bold text-gray-900">
                              <CountUp from={0} to={campaignAnalytics.uniqueViewers} duration={1.2} format="plain" />
                            </p>
                          </div>
                        </FadeIn>
                        <FadeIn variant="slideUp" threshold={0.2} triggerOnce>
                          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
                            <p className="text-xs text-gray-500 font-medium mb-2">Saves</p>
                            <p className="text-3xl font-bold text-gray-900">
                              <CountUp from={0} to={campaignAnalytics.favorites} duration={1.2} format="plain" />
                            </p>
                          </div>
                        </FadeIn>
                        <FadeIn variant="slideUp" threshold={0.2} triggerOnce>
                          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
                            <p className="text-xs text-gray-500 font-medium mb-2">Investors</p>
                            <p className="text-3xl font-bold text-primary-600">
                              <CountUp from={0} to={campaignAnalytics.investorCount || 0} duration={1.2} format="plain" />
                            </p>
                          </div>
                        </FadeIn>
                        <FadeIn variant="slideUp" threshold={0.2} triggerOnce>
                          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
                            <p className="text-xs text-gray-500 font-medium mb-2">Conversion Rate</p>
                            <p className="text-3xl font-bold text-primary-600">
                              {formatPercent(campaignAnalytics.conversionRate)}
                            </p>
                          </div>
                        </FadeIn>
                      </Stagger>

                      {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
                          VIEWS CHART (Last 30 days)
                          Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
                      {campaignAnalytics.viewsByDay && campaignAnalytics.viewsByDay.length > 0 && (
                        <FadeIn variant="slideUp" threshold={0.2} triggerOnce>
                          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-8">
                            <h3 className="text-lg font-semibold text-gray-900 mb-6">Views Over Time (Last 30 Days)</h3>
                            <div className="h-80">
                              <Line
                                data={{
                                  labels: campaignAnalytics.viewsByDay.map(d => d.date),
                                  datasets: [
                                    {
                                      label: "Views",
                                      data: campaignAnalytics.viewsByDay.map(d => d.views),
                                      borderColor: "#3b82f6",
                                      backgroundColor: "rgba(59, 130, 246, 0.1)",
                                      borderWidth: 3,
                                      pointBackgroundColor: "#3b82f6",
                                      pointBorderColor: "#fff",
                                      pointBorderWidth: 2,
                                      pointRadius: 4,
                                      pointHoverRadius: 6,
                                      tension: 0.4,
                                    },
                                  ]
                                }}
                                options={{
                                  responsive: true,
                                  maintainAspectRatio: false,
                                  animation: {
                                    duration: 800,
                                  },
                                  plugins: {
                                    legend: {
                                      display: false,
                                    },
                                    tooltip: {
                                      backgroundColor: "rgba(31, 41, 55, 0.95)",
                                      borderColor: "#374151",
                                      borderWidth: 1,
                                      padding: 12,
                                      titleColor: "#fff",
                                      bodyColor: "#fff",
                                      borderRadius: 8,
                                    },
                                  },
                                  scales: {
                                    x: {
                                      grid: {
                                        color: "rgba(229, 231, 235, 0.5)",
                                        drawBorder: false,
                                      },
                                      ticks: {
                                        color: "#9ca3af",
                                        font: { size: 12 },
                                      },
                                    },
                                    y: {
                                      grid: {
                                        color: "rgba(229, 231, 235, 0.5)",
                                        drawBorder: false,
                                      },
                                      ticks: {
                                        color: "#9ca3af",
                                        font: { size: 12 },
                                      },
                                      beginAtZero: true,
                                    },
                                  },
                                }}
                              />
                            </div>
                          </div>
                        </FadeIn>
                      )}

                      {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
                          RECENT INVESTORS
                          Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
                      {campaignAnalytics.recentInvestors && campaignAnalytics.recentInvestors.length > 0 && (
                        <FadeIn variant="slideUp" threshold={0.2} triggerOnce>
                          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-8">
                            <h3 className="text-lg font-semibold text-gray-900 mb-6">Recent Investors</h3>
                            <div className="space-y-3">
                              {campaignAnalytics.recentInvestors.map((investor, idx) => (
                                <motion.div
                                  key={idx}
                                  initial={{ opacity: 0, x: -10 }}
                                  whileInView={{ opacity: 1, x: 0 }}
                                  viewport={{ once: true, margin: "-50px" }}
                                  transition={{ delay: idx * 0.05 }}
                                  className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors"
                                >
                                  <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center">
                                      <Users className="h-5 w-5 text-white" />
                                    </div>
                                    <div>
                                      <p className="font-medium text-gray-900 flex items-center gap-2">
                                        {investor.fullName}
                                        {investor.isVerified && <CheckCircle className="h-4 w-4 text-green-500" />}
                                      </p>
                                      <p className="text-xs text-gray-500">
                                        {new Date(investor.date).toLocaleDateString()}
                                      </p>
                                    </div>
                                  </div>
                                  <p className="font-semibold text-gray-900">{formatCurrency(investor.amount)}</p>
                                </motion.div>
                              ))}
                            </div>
                          </div>
                        </FadeIn>
                      )}
                    </>
                  )}

                  {/* Start another campaign link */}
                  {founderCampaigns.length > 0 && (
                    <div className="text-center py-6 border-t border-gray-100">
                      <button
                        onClick={() => navigate("/pages/CreateCampaign")}
                        className="text-primary-600 hover:text-primary-700 font-medium text-sm transition-colors"
                      >
                        Start another campaign Ã¢â€ â€™
                      </button>
                    </div>
                  )}
                </motion.div>
              ) : founderCampaigns.length > 0 ? (
                <div className="text-center py-24 text-gray-500">
                  <p>Select a campaign from the dropdown above</p>
                </div>
              ) : null}
            </>
          )}
        </div>

        <Footer />
      </div>
    );
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  // Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜ INVESTOR VIEW (unchanged) Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜Ã¢â€“â€˜
  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  const TABS = [
    { id: "viewed", label: "Recently Viewed", icon: Eye, count: campaignData.viewed?.length },
    { id: "favorites", label: "Favorites", icon: Heart, count: campaignData.favorites?.length },
    { id: "funded", label: "Funded", icon: DollarSign, count: campaignData.funded?.length },
  ];

  const getActiveCampaigns = () => {
    switch (activeTab) {
      case "viewed": return campaignData.viewed;
      case "favorites": return campaignData.favorites;
      case "funded": return campaignData.funded;
      default: return [];
    }
  };

  const EMPTY = {
    viewed: { icon: Eye, title: "No viewed campaigns yet", msg: "Browse campaigns to keep track of ones you've seen.", cta: "Browse Campaigns", to: "/campaigns" },
    favorites: { icon: Bookmark, title: "No favourites yet", msg: "Save campaigns you're interested in for later.", cta: "Browse Campaigns", to: "/campaigns" },
    funded: { icon: DollarSign, title: "No funded campaigns yet", msg: "Invest in campaigns you believe in.", cta: "Find Campaigns", to: "/campaigns" },
  };

  const stats = [
    { label: "Viewed", value: campaignData.viewed?.length || 0, color: "text-blue-600" },
    { label: "Favourites", value: campaignData.favorites?.length || 0, color: "text-red-500" },
    { label: "Funded", value: campaignData.funded?.length || 0, color: "text-primary-600" },
    { label: "Portfolio", value: "Ã¢â‚¬â€", color: "text-gray-400" },
  ];

  const campaigns = getActiveCampaigns();
  const empty = EMPTY[activeTab] || EMPTY.viewed;

  return (
    <div className="min-h-screen bg-gray-50">
      <UnifiedNavbar variant="campaigns" />

      {/* Ã¢â€â‚¬Ã¢â€â‚¬ Hero banner Ã¢â€â‚¬Ã¢â€â‚¬ */}
      <div className="relative overflow-hidden bg-gray-900 h-40 md:h-52">
        <div className="absolute inset-0 bg-gradient-to-r from-gray-900 via-gray-900/85 to-primary-900/60" />
        <motion.div
          animate={{ y: [0, -12, 0], opacity: [0.12, 0.22, 0.12] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-6 right-24 w-56 h-56 bg-primary-500 blur-3xl pointer-events-none"
        />
        <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 h-full flex items-center justify-between">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.55 }}>
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="h-4 w-4 text-primary-400" />
              <span className="text-primary-400 text-xs font-semibold uppercase tracking-widest">Investor Hub</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white">My Campaigns</h1>
            <p className="text-gray-400 text-xs md:text-sm mt-1">
              Track your investment activity and saved campaigns
            </p>
          </motion.div>

          <button
            onClick={() => loadInvestorData(true)}
            disabled={refreshing}
            className="flex items-center justify-center gap-2 px-3 py-2 md:px-4 md:py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs md:text-sm font-medium border border-white/20 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 md:h-4 md:w-4 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "RefreshingÃ¢â‚¬Â¦" : "Refresh"}
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Ã¢â€â‚¬Ã¢â€â‚¬ Stat cards Ã¢â€â‚¬Ã¢â€â‚¬ */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {stats.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
              className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm"
            >
              <div className={`text-3xl font-extrabold ${s.color} leading-none mb-1`}>
                {typeof s.value === "number" ? <AnimCount value={s.value} /> : s.value}
              </div>
              <div className="text-xs text-gray-500 font-medium">{s.label}</div>
            </motion.div>
          ))}
        </div>

        {/* Ã¢â€â‚¬Ã¢â€â‚¬ Tabs Ã¢â€â‚¬Ã¢â€â‚¬ */}
        <div className="flex gap-2 flex-wrap mb-8">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-all ${
                  active
                    ? "bg-primary-600 text-white shadow-md shadow-primary-200"
                    : "bg-white text-gray-600 border border-gray-200 hover:border-primary-300 hover:text-primary-700"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
                {tab.count > 0 && (
                  <span className={`text-xs px-1.5 py-0.5 font-semibold ${active ? "bg-white/25 text-white" : "bg-gray-100 text-gray-500"}`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Ã¢â€â‚¬Ã¢â€â‚¬ Content Ã¢â€â‚¬Ã¢â€â‚¬ */}
        {loading ? (
          <div className="flex justify-center py-24">
            <DarbLoader size={48} variant="spinner" />
          </div>
        ) : campaigns.length > 0 ? (
          <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence mode="popLayout">
              {campaigns.map((campaign, i) => (
                <motion.div
                  key={campaign.id}
                  layout
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.3, delay: i * 0.05 }}
                >
                  <CampaignCard campaign={campaign} onFavoriteToggle={handleFavoriteToggle} showActions />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <FadeIn variant="scaleIn" duration={0.5}>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
                {React.createElement(empty.icon, { className: "h-8 w-8 text-gray-400" })}
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">{empty.title}</h3>
              <p className="text-sm text-gray-500 max-w-sm mx-auto mb-6">{empty.msg}</p>
              {empty.cta && (
                <button
                  onClick={() => navigate(empty.to)}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold transition-all hover:scale-105"
                >
                  {empty.to?.includes("Browse") && <Eye className="h-4 w-4" />}
                  {empty.cta}
                </button>
              )}
            </div>
          </FadeIn>
        )}
      </div>

      <Footer />
    </div>
  );
};

export default MyCampaigns;
