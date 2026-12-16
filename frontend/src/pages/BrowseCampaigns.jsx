import { useState, useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import { useAuth } from "../context/AuthContext";
import { useCountry } from "../context/CountryContext";
import CountryFlag from "../components/ui/CountryFlag";
import { buildApiUrl, buildImageUrl } from "../config/apiUrl";
import UnifiedNavbar from "../components/layout/Navbars";
import CampaignCard from "../components/ui/CampaignCard";
import CampaignImage from "../components/ui/CampaignImage";
import CampaignService from "../services/CampaignService";
import { CustomNav } from "../hooks/CustomNavigation";
import {
  Search, Grid, List, ChevronDown, Text, CheckCircle, Filter,
  Eye, Bookmark, PenLine, DollarSign, FileText, ArrowUpDown,
  X, SlidersHorizontal, MapPin, Building, Star, Sparkles,
  TrendingUp, Plus, ChevronLeft, ChevronRight,
  Zap, Palette, Users, Leaf, LayoutGrid,
} from "lucide-react";
import { fundingPercent, barWidth } from "../utils/funding";

// ── Skeleton ─────────────────────────────────────────────────────────────────
const CampaignSkeleton = () => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.3 }}
    className="bg-white rounded-2xl overflow-hidden border border-gray-100"
  >
    <div className="h-48 bg-gray-100 w-full">
      <Skeleton height="100%" />
    </div>
    <div className="p-5 space-y-3">
      <div className="flex justify-between">
        <Skeleton width="80px" />
        <Skeleton width="60px" />
      </div>
      <Skeleton height="24px" />
      <Skeleton height="16px" />
      <Skeleton height="8px" />
      <div className="grid grid-cols-3 gap-3 pt-1">
        {[0, 1, 2].map(i => <Skeleton key={i} height="32px" />)}
      </div>
    </div>
  </motion.div>
);

// ── List-view card ────────────────────────────────────────────────────────────
const ListCard = ({ campaign, navigate, formatCurrency, calcPct }) => {
  const pct = calcPct(campaign.current_amount, campaign.target_amount);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      whileHover={{ y: -4, boxShadow: "0 20px 40px rgba(0, 0, 0, 0.1)" }}
      transition={{ duration: 0.25 }}
      onClick={() => navigate(`/campaign/${campaign.id}`)}
      className="bg-white rounded-2xl overflow-hidden border border-gray-100 hover:border-primary-200 hover:shadow-lg shadow-sm cursor-pointer flex transition-all duration-200"
    >
      <motion.div 
        className="w-52 h-44 flex-shrink-0 relative overflow-hidden"
        whileHover={{ scale: 1.02 }}
      >
        <CampaignImage
          campaign={campaign}
          className="w-full h-full"
          imgClassName="w-full h-full object-cover"
          variant="default"
          alt={campaign.title}
        />
      </motion.div>
      <div className="flex-1 p-5">
        <div className="flex items-start justify-between gap-3 mb-2">
          <div>
            <span className="text-xs font-semibold text-purple-600 bg-purple-50 px-2 py-0.5  ">{campaign.category}</span>
            <h3 className="text-lg font-bold text-gray-900 mt-1.5 line-clamp-1">{campaign.title}</h3>
            <div className="flex items-center text-xs text-gray-400 mt-0.5 gap-1">
              <MapPin className="h-3 w-3" />{campaign.location}
            </div>
          </div>
          <div className="text-right flex-shrink-0">
            <div className="text-lg font-bold text-primary-600">{pct}%</div>
            <div className="text-xs text-gray-400">funded</div>
          </div>
        </div>
        <p className="text-sm text-gray-500 line-clamp-2 mb-3">{campaign.description}</p>
        <div className="h-1.5 bg-gray-100   overflow-hidden mb-2">
          <motion.div className="h-full bg-gradient-to-r from-primary-500 to-primary-400  "
            initial={{ width: 0 }} animate={{ width: `${barWidth(pct)}%` }} transition={{ duration: 0.8, ease: "easeOut" }} />
        </div>
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span className="font-semibold text-gray-800">{formatCurrency(campaign.current_amount || 0)}</span>
          <span>of {formatCurrency(campaign.target_amount)}</span>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{campaign.view_count || 0}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

// ── Main Dashboard ────────────────────────────────────────────────────────────
const BrowseCampaigns = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [campaigns, setCampaigns] = useState([]);
  const [filteredCampaigns, setFilteredCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [selectedFilter, setSelectedFilter] = useState("All Campaigns");
  const [selectedLocation, setSelectedLocation] = useState("All Locations");
  const [viewMode, setViewMode] = useState("grid");
  const [sortBy, setSortBy] = useState("Date Posted");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCampaigns, setTotalCampaigns] = useState(0);
  const [filteredCount, setFilteredCount] = useState(0);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(null);
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef(null);
  const limit = 12;

  const { user, isAuthenticated } = useAuth();
  const { country } = useCountry();
  // Every country is shown by default. "Only <country>" (?country=only) narrows the list
  // to campaigns operating in the country picked in the navbar.
  const allCountries = searchParams.get("country") !== "only";
  const setAllCountries = (on) => {
    const next = new URLSearchParams(searchParams);
    if (on) next.delete("country"); else next.set("country", "only");
    setSearchParams(next, { replace: true });
  };
  const navigate = CustomNav();
  const isFounder = user?.userType?.toLowerCase() === "founder";
  const isInvestor = user?.userType?.toLowerCase() === "investor";

  const categories = {
    "Tech & Innovation": ["Audio", "Tools", "Education", "Energy & Green Tech", "Fashion & Wearables", "Food & Beverages", "Health & Fitness", "Home", "Phones & Accessories", "Business & Finance", "Transportation", "Travel & Outdoors"],
    "Creative Works": ["Art", "Comics", "Dance & Theater", "Film", "Music", "Photography", "Podcasts, Blogs & Vlogs", "Tabletop Games", "Video Games", "TV series & Shows", "Writing & Publishing"],
    "Community Projects": ["Culture", "Environment", "Human Rights", "Local Businesses", "Wellness"],
  };

  const filterOptions = [
    { id: "all", label: "All Campaigns", icon: <Text className="h-3.5 w-3.5" /> },
    { id: "featured", label: "Featured", icon: <Star className="h-3.5 w-3.5" /> },
    { id: "goal-reached", label: "Goal Reached", icon: <CheckCircle className="h-3.5 w-3.5" /> },
    { id: "active", label: "Active", icon: <TrendingUp className="h-3.5 w-3.5" /> },
  ];

  // Close sort dropdown on outside click
  useEffect(() => {
    const handler = (e) => { if (sortRef.current && !sortRef.current.contains(e.target)) setSortOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    setSearchTerm(searchParams.get("search") || "");
    setSelectedCategory(searchParams.get("category") || "All Categories");
    setSelectedFilter(searchParams.get("filter") || "All Campaigns");
    setSelectedLocation(searchParams.get("location") || "All Locations");
  }, [searchParams]);

  useEffect(() => { loadCampaigns(); }, []);

  useEffect(() => { applyFilters(); }, [campaigns, selectedCategory, selectedFilter, selectedLocation, searchTerm, sortBy, country?.name, allCountries]);

  useEffect(() => { setCurrentPage(1); }, [selectedCategory, selectedFilter, selectedLocation, searchTerm, sortBy, country?.name, allCountries]);

  const loadCampaigns = async () => {
    try {
      setLoading(true); setError(null);
      const response = await fetch(buildApiUrl("/campaigns"));
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const result = await response.json();
      const data = result.success ? result.data : result;
      setCampaigns(data || []);
      setTotalCampaigns(data?.length || 0);
    } catch (err) {
      setError("Failed to load campaigns. Please try again.");
      setCampaigns([]);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let f = [...campaigns];
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();

      // Parse advanced search syntax
      if (q.startsWith('founder:')) {
        const founderName = q.replace('founder:', '').trim();
        f = f.filter(c => c.founder_name?.toLowerCase().includes(founderName));
      } else if (q.startsWith('location:')) {
        const location = q.replace('location:', '').trim();
        f = f.filter(c => c.location?.toLowerCase().includes(location));
      } else if (q.startsWith('goal:')) {
        const goalAmount = parseFloat(q.replace('goal:', '').trim());
        if (!isNaN(goalAmount)) {
          f = f.filter(c => (c.target_amount || 0) >= goalAmount);
        }
      } else if (q.startsWith('tag:')) {
        const tag = q.replace('tag:', '').trim();
        f = f.filter(c => [c.title, c.description, c.category].some(v => v?.toLowerCase().includes(tag)));
      } else {
        // Default search across multiple fields
        f = f.filter(c => [c.title, c.description, c.category, c.founder_name, c.location].some(v => v?.toLowerCase().includes(q)));
      }
    }
    if (selectedCategory !== "All Categories") {
      if (Object.keys(categories).includes(selectedCategory)) {
        const subs = categories[selectedCategory];
        f = f.filter(c => subs.includes(c.category));
      } else {
        f = f.filter(c => c.category === selectedCategory);
      }
    }
    if (!allCountries && country?.name) {
      // Where the campaign operates, not where the founder is from (older rows default to Nigeria)
      f = f.filter(c => (c.country || "Nigeria") === country.name);
    }
    if (selectedLocation !== "All Locations") {
      f = f.filter(c => c.location?.toLowerCase() === selectedLocation.toLowerCase());
    }
    switch (selectedFilter) {
      case "Goal Reached": f = f.filter(c => Number(c.current_amount ?? c.currentAmount ?? 0) >= Number(c.target_amount ?? c.targetAmount ?? 1)); break;
      case "Active": f = f.filter(c => c.status === "approved" && Number(c.current_amount ?? c.currentAmount ?? 0) < Number(c.target_amount ?? c.targetAmount ?? 1)); break;
      case "Featured": f = f.filter(c => c.is_featured || c.isFeatured); break;
    }
    switch (sortBy) {
      case "Most Funded": f.sort((a, b) => (b.current_amount || 0) - (a.current_amount || 0)); break;
      case "End Date": f.sort((a, b) => new Date(a.created_at) - new Date(b.created_at)); break;
      default: f.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    setFilteredCampaigns(f);
    setFilteredCount(f.length);
  };

  const updateURL = (updates) => {
    const p = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (!v || v === "All Categories" || v === "All Campaigns") p.delete(k);
      else p.set(k, v);
    });
    setSearchParams(p);
  };

  const clearAll = () => {
    setSearchTerm("");
    setSelectedCategory("All Categories");
    setSelectedFilter("All Campaigns");
    setSelectedLocation("All Locations");
    updateURL({ search: null, category: null, filter: null, location: null });
  };

  const fmt = (n) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(n || 0);
  const calcPct = (cur, tgt) => fundingPercent(cur, tgt);

  const paginated = filteredCampaigns.slice((currentPage - 1) * limit, currentPage * limit);
  const totalPages = Math.ceil(filteredCount / limit);
  const hasFilters = searchTerm || selectedCategory !== "All Categories" || selectedFilter !== "All Campaigns" || selectedLocation !== "All Locations";

  const handleViewClick = async (id) => { try { await CampaignService.trackView(id); } catch { } };

  // ── Sidebar category filter ─────────────────────────────────────────────────
  const groupIcons = {
    "Tech & Innovation": <Zap className="h-4 w-4" />,
    "Creative Works": <Palette className="h-4 w-4" />,
    "Community Projects": <Users className="h-4 w-4" />,
  };

  const CategoryFilter = () => (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 pt-5 pb-3 border-b border-gray-50">
        <h3 className="font-bold text-gray-900 text-sm uppercase tracking-wider flex items-center gap-2">
          <LayoutGrid className="h-4 w-4 text-primary-600" /> Categories
        </h3>
      </div>

      {/* Scrollable list */}
      <div className="overflow-y-auto max-h-[calc(100vh)] px-3 py-3 space-y-0.5">
        {/* All */}
        <button
          onClick={() => { setSelectedCategory("All Categories"); updateURL({ category: null }); }}
          className={`w-full text-left text-sm px-3 py-2 rounded-xl flex items-center gap-2.5 transition-all ${selectedCategory === "All Categories"
              ? "bg-primary-600 text-white font-semibold shadow-sm shadow-primary-200"
              : "text-gray-600 hover:bg-gray-50"
            }`}
        >
          <LayoutGrid className="h-3.5 w-3.5 flex-shrink-0" />
          All Categories
        </button>

        {/* Groups */}
        {Object.entries(categories).map(([group, subs]) => {
          const isGroupActive = selectedCategory === group || subs.includes(selectedCategory);
          const isOpen = categoryMenuOpen === group;

          return (
            <div key={group}>
              <button
                onClick={() => {
                  setSelectedCategory(group);
                  updateURL({ category: group });
                  setCategoryMenuOpen(p => p === group ? null : group);
                }}
                className={`w-full text-left text-sm px-3 py-2 rounded-xl flex items-center justify-between gap-2 transition-all ${isGroupActive
                    ? "text-primary-700 font-semibold bg-primary-50"
                    : "text-gray-700 hover:bg-gray-50"
                  }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className={`flex-shrink-0 ${isGroupActive ? "text-primary-600" : "text-gray-400"}`}>
                    {groupIcons[group]}
                  </span>
                  {group}
                </span>
                <ChevronDown className={`h-3.5 w-3.5 flex-shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180 text-primary-600" : "text-gray-400"}`} />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <div className="ml-4 pl-3 border-l-2 border-gray-100 mt-0.5 mb-1 space-y-0.5">
                      {subs.map(cat => (
                        <button
                          key={cat}
                          onClick={() => { setSelectedCategory(cat); updateURL({ category: cat }); }}
                          className={`w-full text-left text-xs px-2.5 py-1.5 rounded-lg transition-all flex items-center gap-2 ${selectedCategory === cat
                              ? "text-primary-700 font-semibold bg-primary-50"
                              : "text-gray-500 hover:text-gray-800 hover:bg-gray-50"
                            }`}
                        >
                          {selectedCategory === cat && (
                            <span className="w-1.5 h-1.5   bg-primary-500 flex-shrink-0" />
                          )}
                          {cat}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );

  // ── Pagination ──────────────────────────────────────────────────────────────
  const Pagination = () => {
    if (totalPages <= 1) return null;
    return (
      <div className="flex justify-center items-center gap-2 mt-10">
        <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
          className="p-2 rounded-xl border border-gray-200 bg-white text-gray-600 disabled:opacity-40 hover:border-primary-400 hover:text-primary-600 transition-colors">
          <ChevronLeft className="h-4 w-4" />
        </button>
        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
          const start = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
          const pg = start + i;
          if (pg > totalPages) return null;
          return (
            <button key={pg} onClick={() => setCurrentPage(pg)}
              className={`w-9 h-9 rounded-xl text-sm font-medium transition-all ${currentPage === pg ? "bg-primary-600 text-white shadow-md shadow-primary-200" : "bg-white border border-gray-200 text-gray-600 hover:border-primary-400"}`}>
              {pg}
            </button>
          );
        })}
        <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}
          className="p-2 rounded-xl border border-gray-200 bg-white text-gray-600 disabled:opacity-40 hover:border-primary-400 hover:text-primary-600 transition-colors">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    );
  };

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50">
      <UnifiedNavbar variant="campaigns" />

      {/* ── Hero banner ── */}
      <div className="relative overflow-hidden bg-gray-900 h-48 sm:h-56 md:h-64">
        <img src="/assets/featured-bg.png" alt="" className="absolute inset-0 w-full h-full object-cover opacity-10" />
        <div className="absolute inset-0 bg-gradient-to-r from-gray-900 via-gray-900/80 to-primary-900/60" />

        {/* Floating orbs - hidden on mobile */}
        <motion.div animate={{ y: [0, -14, 0], opacity: [0.15, 0.25, 0.15] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="hidden md:block absolute top-8 right-32 w-48 h-48 bg-primary-500   blur-3xl pointer-events-none" />
        <motion.div animate={{ y: [0, 12, 0], opacity: [0.1, 0.2, 0.1] }} transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", delay: 2 }}
          className="hidden md:block absolute bottom-0 right-64 w-32 h-32 bg-emerald-400   blur-2xl pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">
          <motion.div initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
            <div className="flex items-center gap-2 mb-2 sm:mb-3">
              <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary-400" />
              <span className="text-primary-400 text-xs sm:text-sm font-semibold uppercase tracking-widest">Explore</span>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-1 sm:mb-2">Discover Startups</h1>
            <p className="text-gray-400 text-sm sm:text-base">
              {!loading && `${totalCampaigns} campaign${totalCampaigns !== 1 ? "s" : ""} live right now`}
            </p>
          </motion.div>


        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* ── Search + filter bar ── */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}
          className="bg-white rounded-2xl border border-gray-100 shadow-sm p-3 sm:p-4 mb-4 sm:mb-6">
          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 sm:items-center">
            {/* Search */}
            <div className="relative flex-1 min-w-full sm:min-w-56">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input type="search" placeholder="Search campaigns…"
                value={searchTerm}
                onChange={e => { setSearchTerm(e.target.value); updateURL({ search: e.target.value }); }}
                className="w-full pl-10 pr-9 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent transition-all" />
              {searchTerm && (
                <button onClick={() => { setSearchTerm(""); updateURL({ search: null }); }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Filter pills */}
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              {filterOptions.map(opt => (
                <button key={opt.id}
                  onClick={() => { setSelectedFilter(opt.label); updateURL({ filter: opt.label }); }}
                  className={`flex items-center gap-1.5 px-3 sm:px-4 py-2   text-xs sm:text-sm font-medium transition-all ${selectedFilter === opt.label
                      ? "bg-primary-600 text-white shadow-md shadow-primary-200"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}>
                  {opt.icon}<span className="hidden xs:inline">{opt.label}</span>
                  {selectedFilter === opt.label && filteredCount > 0 && (
                    <span className="bg-white/25 text-white text-xs px-1.5 py-0.5  ">{filteredCount}</span>
                  )}
                </button>
              ))}
            </div>

            {/* Right controls */}
            <div className="flex items-center gap-2 w-full sm:w-auto sm:ml-auto">
              {/* View toggle - hidden on mobile */}
              <div className="hidden sm:flex bg-gray-100 rounded-xl p-1 gap-1">
                {[["grid", <Grid className="h-4 w-4" />], ["list", <List className="h-4 w-4" />]].map(([mode, icon]) => (
                  <button key={mode} onClick={() => setViewMode(mode)}
                    className={`p-1.5 rounded-lg transition-all ${viewMode === mode ? "bg-white shadow text-primary-600" : "text-gray-500 hover:text-gray-700"}`}>
                    {icon}
                  </button>
                ))}
              </div>

              {/* Sort */}
              <div className="relative flex-1 sm:flex-initial" ref={sortRef}>
                <button onClick={() => setSortOpen(v => !v)}
                  className="w-full sm:w-auto flex items-center justify-between sm:justify-center gap-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-xl text-xs sm:text-sm text-gray-700 transition-colors">
                  <span className="flex items-center gap-2">
                    <ArrowUpDown className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{sortBy}</span>
                    <span className="sm:hidden">Sort</span>
                  </span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                <AnimatePresence>
                  {sortOpen && (
                    <motion.div initial={{ opacity: 0, y: 6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 4, scale: 0.97 }} transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-2 w-full sm:w-44 bg-white rounded-xl shadow-xl border border-gray-100 py-1.5 z-20">
                      {["Date Posted", "Most Funded", "End Date"].map(opt => (
                        <button key={opt} onClick={() => { setSortBy(opt); setSortOpen(false); }}
                          className={`w-full text-left px-4 py-2 text-sm transition-colors ${sortBy === opt ? "text-primary-600 font-semibold bg-primary-50" : "text-gray-700 hover:bg-gray-50"}`}>
                          {opt}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </motion.div>

        {/* ── Active filter chips ── */}
        <AnimatePresence>
          {hasFilters && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
              className="flex flex-wrap items-center gap-2 mb-5 overflow-hidden">
              <span className="text-xs text-gray-500 font-medium">Filters:</span>
              {searchTerm && (
                <span className="inline-flex items-center gap-1 px-3 py-1   text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100">
                  "{searchTerm}" <button onClick={() => { setSearchTerm(""); updateURL({ search: null }); }}><X className="h-3 w-3" /></button>
                </span>
              )}
              {selectedCategory !== "All Categories" && (
                <span className="inline-flex items-center gap-1 px-3 py-1   text-xs font-medium bg-purple-50 text-purple-700 border border-purple-100">
                  {selectedCategory} <button onClick={() => { setSelectedCategory("All Categories"); updateURL({ category: null }); }}><X className="h-3 w-3" /></button>
                </span>
              )}
              {selectedFilter !== "All Campaigns" && (
                <span className="inline-flex items-center gap-1 px-3 py-1   text-xs font-medium bg-primary-50 text-primary-700 border border-primary-100">
                  {selectedFilter} <button onClick={() => { setSelectedFilter("All Campaigns"); updateURL({ filter: null }); }}><X className="h-3 w-3" /></button>
                </span>
              )}
              <button onClick={clearAll} className="text-xs text-gray-400 hover:text-gray-600 underline underline-offset-2">Clear all</button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Main layout ── */}
        <div className="flex flex-col lg:flex-row gap-5 lg:gap-7">
          {/* Sidebar */}
          <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, delay: 0.2 }}
            className="hidden lg:block w-60 flex-shrink-0">
            <div className="sticky top-8 space-y-4">
              <CategoryFilter />

              {isAuthenticated() && (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                  <h3 className="font-bold text-gray-900 mb-3 text-sm uppercase tracking-wider">Quick Links</h3>
                  <div className="space-y-1">
                    {[
                      { to: "/dashboard?tab=tagged", icon: <Bookmark className="h-4 w-4" />, label: "Tagged" },
                      ...(isFounder ? [
                        { to: "/dashboard?tab=created", icon: <PenLine className="h-4 w-4" />, label: "My Campaigns" },
                        { to: "/dashboard?tab=drafts", icon: <FileText className="h-4 w-4" />, label: "Drafts" },
                      ] : []),
                      ...(isInvestor ? [
                        { to: "/dashboard?tab=funded", icon: <DollarSign className="h-4 w-4" />, label: "Funded Projects" },
                      ] : []),
                    ].map(({ to, icon, label }) => (
                      <Link key={to} to={to}
                        className="flex items-center gap-2.5 text-sm text-gray-600 hover:text-primary-600 hover:bg-primary-50 px-3 py-2 rounded-xl transition-colors">
                        {icon}{label}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>{/* end sticky */}
          </motion.div>

          {/* ── Campaign grid / list ── */}
          <div className="flex-1 min-w-0">
            {/* Result count */}
            {!loading && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-sm text-gray-500">
                  {!allCountries && country?.code && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 ring-1 ring-gray-200">
                      <CountryFlag code={country.code} className="h-3 w-4" /> {country.name}
                    </span>
                  )}
                  {filteredCount > 0
                    ? `Showing ${Math.min(currentPage * limit, filteredCount)} of ${filteredCount} campaign${filteredCount !== 1 ? "s" : ""}`
                    : allCountries ? "No campaigns found" : `No live campaigns in ${country?.name} yet`}
                </p>
                <button
                  type="button"
                  onClick={() => setAllCountries(!allCountries)}
                  className="text-sm font-semibold text-primary-700 hover:underline"
                >
                  {allCountries ? `Only ${country?.name}` : "Show all countries"}
                </button>
              </motion.div>
            )}

            {loading ? (
              /* Skeleton loaders with staggered fade animation */
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="grid grid-cols-2 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-5"
              >
                {[...Array(6)].map((_, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.08 }}
                  >
                    <CampaignSkeleton />
                  </motion.div>
                ))}
              </motion.div>
            ) : error ? (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-20 bg-white rounded-2xl border border-gray-100">
                <SlidersHorizontal className="h-10 w-10 text-red-300 mx-auto mb-3" />
                <h3 className="text-lg font-semibold text-gray-800 mb-1">Couldn't load campaigns</h3>
                <p className="text-sm text-gray-500 mb-5">{error}</p>
                <button onClick={loadCampaigns} className="px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-medium transition-colors">
                  Try Again
                </button>
              </motion.div>
            ) : paginated.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", stiffness: 100, damping: 20 }}
                className="text-center py-20 bg-white rounded-2xl border border-gray-100">
                <Filter className="h-10 w-10 text-gray-300 mx-auto mb-3" />
                {!hasFilters && !allCountries ? (
                  // Nothing is filtered except the country: say so, and offer the other countries
                  <>
                    <h3 className="text-lg font-semibold text-gray-800 mb-1">No live campaigns in {country?.name} yet</h3>
                    <p className="text-sm text-gray-500 mb-5">Startups in other countries are raising right now.</p>
                    <button onClick={() => setAllCountries(true)} className="px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-medium transition-colors">
                      Show all countries
                    </button>
                  </>
                ) : (
                  <>
                    <h3 className="text-lg font-semibold text-gray-800 mb-1">No campaigns match</h3>
                    <p className="text-sm text-gray-500 mb-5">Try adjusting your search or filters{!allCountries ? `, or look beyond ${country?.name}` : ''}.</p>
                    <div className="flex justify-center gap-2">
                      {hasFilters && (
                        <button onClick={clearAll} className="px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-medium transition-colors">
                          Clear Filters
                        </button>
                      )}
                      {!allCountries && (
                        <button onClick={() => setAllCountries(true)} className="px-5 py-2.5 border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-xl text-sm font-medium transition-colors">
                          All countries
                        </button>
                      )}
                    </div>
                  </>
                )}
              </motion.div>
            ) : viewMode === "grid" ? (
              /* Grid layout with layout animations and stagger */
              <motion.div
                layout
                className="grid grid-cols-2 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-5"
                variants={{
                  hidden: { opacity: 0 },
                  visible: {
                    opacity: 1,
                    transition: {
                      staggerChildren: 0.05,
                      delayChildren: 0.1,
                    }
                  }
                }}
                initial="hidden"
                animate="visible"
              >
                <AnimatePresence mode="popLayout">
                  {paginated.map((campaign, idx) => (
                    <motion.div
                      key={campaign.id}
                      layout
                      // Animate each card on its own (with a small stagger). Driving them from the
                      // parent's variants left cards stuck invisible when they mounted after the
                      // parent's animation had already run.
                      initial="hidden"
                      animate="visible"
                      custom={idx}
                      variants={{
                        hidden: { opacity: 0, scale: 0.9, y: 20 },
                        visible: {
                          opacity: 1,
                          scale: 1,
                          y: 0,
                          transition: {
                            type: "spring",
                            stiffness: 120,
                            damping: 20,
                          }
                        }
                      }}
                      exit={{
                        opacity: 0,
                        scale: 0.95,
                        transition: { duration: 0.2 }
                      }}
                      whileHover={{
                        y: -4,
                        transition: { duration: 0.2, ease: "easeOut" }
                      }}
                    >
                      <motion.div
                        whileHover={{ scale: 1.02 }}
                        transition={{ duration: 0.2 }}
                      >
                        <CampaignCard campaign={campaign} onViewClick={handleViewClick} />
                      </motion.div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
            ) : (
              /* List layout with layout animations */
              <motion.div
                layout
                className="space-y-4"
                variants={{
                  hidden: { opacity: 0 },
                  visible: {
                    opacity: 1,
                    transition: {
                      staggerChildren: 0.06,
                      delayChildren: 0.05,
                    }
                  }
                }}
                initial="hidden"
                animate="visible"
              >
                <AnimatePresence mode="popLayout">
                  {paginated.map((campaign, idx) => (
                    <motion.div
                      key={campaign.id}
                      layout
                      // Animate each card on its own (with a small stagger). Driving them from the
                      // parent's variants left cards stuck invisible when they mounted after the
                      // parent's animation had already run.
                      initial="hidden"
                      animate="visible"
                      custom={idx}
                      variants={{
                        hidden: { opacity: 0, x: -20, y: 10 },
                        visible: {
                          opacity: 1,
                          x: 0,
                          y: 0,
                          transition: {
                            type: "spring",
                            stiffness: 100,
                            damping: 18,
                          }
                        }
                      }}
                      exit={{
                        opacity: 0,
                        x: 20,
                        transition: { duration: 0.2 }
                      }}
                    >
                      <ListCard campaign={campaign} navigate={navigate} formatCurrency={fmt} calcPct={calcPct} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
            )}

            <Pagination />
          </div>
        </div>
      </div>
    </div>
  );
};

export default BrowseCampaigns;
