import React, { useState, useEffect, useRef } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { buildApiUrl, buildImageUrl } from '../config/apiUrl';
import UnifiedNavbar from '../components/layout/Navbars';
import CampaignCard from '../components/ui/CampaignCard';
import CampaignImage from '../components/ui/CampaignImage';
import CampaignService from '../services/CampaignService';
import ApiService from '../services/apiService';
import toast from 'react-hot-toast';
import { RefreshCw, Plus, Eye, DollarSign, Bookmark } from 'lucide-react';
import CampaignSwitcher from '../components/dashboard/CampaignSwitcher';
import CampaignPanel from '../components/dashboard/CampaignPanel';
import TaggedShelf from '../components/dashboard/TaggedShelf';

// ═══════════════════════════════════════════════════════════════════════════════
// FOUNDER VIEW
// ═══════════════════════════════════════════════════════════════════════════════

const FounderView = ({ user }) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const selectedCampaignId = searchParams.get('campaign');
  const wantsTagged = useRef(searchParams.get('tab') === 'tagged');

  useEffect(() => {
    loadCampaigns();
  }, []);

  const loadCampaigns = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const result = await CampaignService.getCreatedCampaigns();
      // Extract flat list of campaigns (CampaignService returns { all, drafts, submitted, approved, rejected })
      const data = result?.all || [];
      setCampaigns(data || []);

      // Set default campaign if not selected or selected one not in list
      if (!selectedCampaignId || !data?.find((c) => c.id.toString() === selectedCampaignId)) {
        if (data?.length > 0) {
          setSearchParams({ campaign: String(data[0].id) });
        }
      }
    } catch (err) {
      console.error('Error loading campaigns:', err);
      toast.error('Failed to load campaigns');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!loading && wantsTagged.current) {
      wantsTagged.current = false;
      setTimeout(() => document.getElementById('tagged')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
    }
  }, [loading]);

  const handleSelectCampaign = (campaignId) => {
    setSearchParams({ campaign: campaignId });
  };

  const handleCampaignChanged = () => {
    loadCampaigns();
  };

  const firstName = user?.fullName?.split(' ')[0] || user?.displayName?.split(' ')[0] || 'Welcome back';

  // No campaigns state
  if (!loading && campaigns.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <UnifiedNavbar variant="campaigns" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Welcome back</h1>
          <p className="text-gray-600 mb-12">Here's where your campaigns stand.</p>

          <motion.div
            className="max-w-sm mx-auto text-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="mb-6 aspect-video rounded-xl overflow-hidden">
              <CampaignImage
                campaign={{ id: 'new', title: 'Your first campaign', status: 'draft', readiness: { percent: 0 } }}
                variant="card"
                className="w-full h-full"
              />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Your campaign starts here</h2>
            <p className="text-sm text-gray-600 mb-6">Create a draft. It saves as you go, and you can finish it anytime.</p>
            <button
              onClick={() => navigate('/create-campaign')}
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary-600 text-white font-semibold rounded-lg hover:bg-primary-700"
            >
              <Plus className="h-4 w-4" />
              Create a campaign
            </button>
          </motion.div>

          <div className="mx-auto mt-16 max-w-3xl">
            <TaggedShelf
              title="Startups you're watching"
              emptyText='While you build, tag live campaigns as competitors, inspiration or potential partners. Only you see them.'
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <UnifiedNavbar variant="campaigns" />

      {/* Hero banner */}
      <div className="relative overflow-hidden bg-gray-900 h-40 md:h-52">
        <img src="/assets/featured-bg.png" alt="" className="absolute inset-0 w-full h-full object-cover opacity-10" />
        <div className="absolute inset-0 bg-gradient-to-r from-gray-900 via-gray-900/85 to-primary-900/60" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 h-full flex items-center justify-between">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.55 }}>
            <h1 className="text-2xl md:text-3xl font-bold text-white">My Campaigns</h1>
            <p className="text-gray-400 text-xs md:text-sm mt-1">Track your campaign progress</p>
          </motion.div>

          <button
            onClick={() => loadCampaigns(true)}
            disabled={refreshing}
            className="flex items-center justify-center gap-2 px-3 py-2 md:px-4 md:py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs md:text-sm font-medium border border-white/20 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 md:h-4 md:w-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing' : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Campaign switcher */}
        <div className="mb-8">
          <CampaignSwitcher campaigns={campaigns} selectedId={selectedCampaignId} onSelect={handleSelectCampaign} loading={loading} />
        </div>

        {/* Campaign panel */}
        {selectedCampaignId && <CampaignPanel campaignId={selectedCampaignId} onChanged={handleCampaignChanged} />}

        {/* Private watchlist */}
        <div className="mt-10">
          <TaggedShelf title="Startups you're watching" />
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// INVESTOR VIEW
// ═══════════════════════════════════════════════════════════════════════════════

const InvestorView = ({ user }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [campaignData, setCampaignData] = useState({
    viewed: [],
    funded: [],
  });
  const [activeTab, setActiveTab] = useState(() =>
    ['viewed', 'funded', 'tagged'].includes(searchParams.get('tab')) ? searchParams.get('tab') : 'viewed'
  );
  const [tagCount, setTagCount] = useState(undefined);
  const [shelfKey, setShelfKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadInvestorData();
  }, []);

  const loadInvestorData = async (force = false) => {
    try {
      setLoading(true);
      if (force) setRefreshing(true);
      const data = await CampaignService.getAllMyCampaignsData(user);
      setCampaignData(data);
      if (force) setShelfKey((k) => k + 1); // reload tags too
    } catch (err) {
      console.error('Error loading investor data:', err);
      toast.error('Some data could not be loaded. Please refresh.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const TABS = [
    { id: 'viewed', label: 'Recently Viewed', icon: Eye, count: campaignData.viewed?.length },
    { id: 'funded', label: 'Funded', icon: DollarSign, count: campaignData.funded?.length },
    { id: 'tagged', label: 'Tagged', icon: Bookmark, count: tagCount },
  ];

  const getActiveCampaigns = () => {
    switch (activeTab) {
      case 'viewed':
        return campaignData.viewed;
      case 'funded':
        return campaignData.funded;
      default:
        return [];
    }
  };

  const EMPTY = {
    viewed: { icon: Eye, title: 'No viewed campaigns yet', msg: 'Discover Startups to keep track of ones you\'ve seen.', cta: 'Discover Startups', to: '/campaigns' },
    funded: { icon: DollarSign, title: 'No funded campaigns yet', msg: 'Invest in campaigns you believe in.', cta: 'Discover Startups', to: '/campaigns' },
  };

  const stats = [
    { label: 'Viewed', value: campaignData.viewed?.length || 0, color: 'text-blue-600' },
    { label: 'Funded', value: campaignData.funded?.length || 0, color: 'text-primary-600' },
  ];

  const campaigns = getActiveCampaigns();
  const empty = EMPTY[activeTab] || EMPTY.viewed;

  return (
    <div className="min-h-screen bg-gray-50">
      <UnifiedNavbar variant="campaigns" />

      {/* Hero banner */}
      <div className="relative overflow-hidden bg-gray-900 h-40 md:h-52">
        <img src="/assets/featured-bg.png" alt="" className="absolute inset-0 w-full h-full object-cover opacity-10" />
        <div className="absolute inset-0 bg-gradient-to-r from-gray-900 via-gray-900/85 to-primary-900/60" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 h-full flex items-center justify-between">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.55 }}>
            <h1 className="text-2xl md:text-3xl font-bold text-white">My Campaigns</h1>
            <p className="text-gray-400 text-xs md:text-sm mt-1">Track your investment activity</p>
          </motion.div>

          <button
            onClick={() => loadInvestorData(true)}
            disabled={refreshing}
            className="flex items-center justify-center gap-2 px-3 py-2 md:px-4 md:py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs md:text-sm font-medium border border-white/20 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 md:h-4 md:w-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing' : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stat cards */}
        <div className="grid grid-cols-2 md:grid-cols-2 gap-4 mb-8">
          {stats.map((s) => (
            <div key={s.label} className="text-center bg-white rounded-lg border border-gray-100 p-6 shadow-sm">
              <div className={`text-2xl md:text-3xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-gray-500 mt-2">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-gray-200">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-primary-600 text-primary-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
                {tab.count !== undefined && <span className="text-xs bg-gray-100 px-2 py-0.5 rounded-full">{tab.count}</span>}
              </button>
            );
          })}
        </div>

        {/* Content. The shelf stays mounted (hidden) so the Tagged count loads with the page */}
        <div className={activeTab === 'tagged' ? '' : 'hidden'}>
          <TaggedShelf
            key={shelfKey}
            title="Tagged startups"
            onCount={setTagCount}
            emptyText='Tag live campaigns as "Considering investing" or "Inspiration" to build a private shortlist.'
          />
        </div>

        {activeTab === 'tagged' ? null : loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-48 bg-gray-200 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : campaigns.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {campaigns.map((camp) => (
              <CampaignCard key={camp.id} campaign={camp} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-gray-100 p-12 text-center">
            <div className="text-4xl mb-3">📭</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">{empty.title}</h3>
            <p className="text-sm text-gray-600 mb-6">{empty.msg}</p>
            <button
              onClick={() => navigate(empty.to)}
              className="inline-flex items-center gap-2 px-6 py-2 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700"
            >
              {empty.cta}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

const UserDashboard = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate('/login', { state: { from: '/my-campaigns' } });
    }
  }, [isAuthenticated, navigate]);

  if (!isAuthenticated() || !user) return null;

  const isFounder = user?.userType?.toLowerCase() === 'founder';
  const isInvestor = user?.userType?.toLowerCase() === 'investor';

  // Admins have their own panel. (This used to navigate to /dashboard, the page we're already
  // on, so admins got a blank screen.)
  if (!isFounder && !isInvestor) {
    // Only real admins (Firebase admin flag) go to /admin; the /admin guard checks the same flag,
    // so the two pages can never send each other in a circle.
    return <Navigate to={user?.isAdmin ? '/admin' : '/'} replace />;
  }

  return isFounder ? <FounderView user={user} /> : <InvestorView user={user} />;
};

export default UserDashboard;