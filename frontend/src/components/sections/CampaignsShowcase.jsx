import { ArrowRight, Star, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { CustomNav } from '../../hooks/CustomNavigation';
import CampaignService from '../../services/CampaignService';
import CampaignImage from '../ui/CampaignImage';
import { buildImageUrl } from '../../config/apiUrl';

// The API sends camelCase (fullName / founder.fullName, currentAmount, targetAmount) and the
// description as HTML. This section reads snake_case and printed the HTML raw, so cards showed
// "Anonymous", ₦0 and literal <p> tags. Normalize once, right after fetching.
const normalize = (c) => ({
  ...c,
  founder_name: c.founder_name || c.founderName || c.founder?.fullName || c.fullName || '',
  founder_avatar: c.founder_avatar || c.founderAvatar || c.founder?.profileImageUrl || null,
  main_image_url: c.main_image_url || c.mainImageUrl || null,
  current_amount: Number(c.current_amount ?? c.currentAmount ?? 0),
  target_amount: Number(c.target_amount ?? c.targetAmount ?? 0),
  description: String(c.description || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim(),
});

// Compact horizontal card used in the 2x2 grid
const CompactCard = ({ campaign, onClick }) => {
  const pct = Math.min(
    Math.round(((campaign.current_amount || 0) / (campaign.target_amount || 1)) * 100),
    100
  );

  const fmt = (n) => {
    try {
      return new Intl.NumberFormat('en-NG', {
        style: 'currency',
        currency: 'NGN',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      }).format(n || 0);
    } catch (e) {
      return `₦${Math.round(n || 0).toLocaleString()}`;
    }
  };

  return (
    <motion.div
      onClick={onClick}
      whileHover={{ x: 4 }}
      transition={{ duration: 0.2 }}
      className="flex gap-4 bg-white hover:bg-gray-50 border border-gray-200 rounded-2xl p-3 cursor-pointer group transition-colors"
    >
      {/* Thumbnail */}
      <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0">
        <CampaignImage
          campaign={campaign}
          className="w-full h-full"
          imgClassName="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          variant="default"
          alt={campaign.title}
        />
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <span className="text-xs font-medium text-primary-600 uppercase tracking-wide">{campaign.category}</span>
        <h4 className="text-sm font-semibold text-gray-900 leading-snug line-clamp-2 mt-0.5 group-hover:text-primary-700 transition-colors">
          {campaign.title}
        </h4>
        {/* Mini progress */}
        <div className="mt-2 flex items-center gap-2">
          <div className="flex-1 h-1 rounded-full bg-gray-200 overflow-hidden">
            <div className="h-full rounded-full bg-primary-500" style={{ width: `${pct}%` }} />
          </div>
          <span className="text-xs text-primary-600 font-medium flex-shrink-0">{pct}%</span>
        </div>
        <p className="text-xs text-gray-600 mt-1">{fmt(campaign.current_amount)} raised</p>
      </div>
    </motion.div>
  );
};

// Hero tall card
const HeroCard = ({ campaign, onClick }) => {
  const pct = Math.min(
    Math.round(((campaign.current_amount || 0) / (campaign.target_amount || 1)) * 100),
    100
  );

  const fmt = (n) => {
    try {
      return new Intl.NumberFormat('en-NG', {
        style: 'currency',
        currency: 'NGN',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      }).format(n || 0);
    } catch (e) {
      return `₦${Math.round(n || 0).toLocaleString()}`;
    }
  };

  return (
    <motion.div
      onClick={onClick}
      whileInView={{ opacity: 1, scale: 1 }}
      initial={{ opacity: 0, scale: 0.95 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5 }}
      className="relative h-full min-h-[420px] rounded-3xl overflow-hidden cursor-pointer group border border-gray-200"
    >
      <div className="absolute inset-0">
        <CampaignImage
          campaign={campaign}
          className="w-full h-full"
          imgClassName="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          variant="hero"
          alt={campaign.title}
        />
      </div>

      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

      {/* Featured badge */}
      <div className="absolute top-4 left-4 flex items-center gap-1.5 bg-yellow-400/90 text-yellow-900 text-xs font-bold px-3 py-1 rounded-full">
        <Star className="h-3 w-3 fill-current" /> FEATURED
      </div>

      {/* Content */}
      <div className="absolute bottom-0 left-0 right-0 p-6">
        <span className="text-xs font-semibold text-primary-300 uppercase tracking-widest">{campaign.category}</span>
        <h3 className="text-2xl font-bold text-white mt-1 mb-2 leading-tight group-hover:text-primary-200 transition-colors">
          {campaign.title}
        </h3>
        <p className="text-gray-200 text-sm line-clamp-2 mb-4">{campaign.description}</p>

        {/* Progress */}
        <div className="mb-3">
          <div className="flex justify-between text-xs text-gray-300 mb-1">
            <span>{fmt(campaign.current_amount)} raised</span>
            <span className="text-primary-300 font-semibold">{pct}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
            <motion.div 
              className="h-full rounded-full bg-gradient-to-r from-primary-400 to-primary-300"
              initial={{ width: 0 }}
              whileInView={{ width: `${pct}%` }}
              viewport={{ once: true }}
              transition={{ duration: 1, ease: 'easeOut' }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-primary-400/30 flex items-center justify-center text-white text-xs font-bold">
              {(campaign.founder_name || 'A').charAt(0).toUpperCase()}
            </div>
            <span className="text-sm text-gray-200">{campaign.founder_name || 'Founder'}</span>
          </div>
          <div className="flex items-center gap-1 text-primary-300 text-sm font-semibold group-hover:gap-2 transition-all">
            <span>View</span><ArrowRight className="h-4 w-4" />
          </div>
        </div>
      </div>
    </motion.div>
  );
};

// Main section
const CampaignsShowcase = () => {
  const { isAuthenticated } = useAuth();
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = CustomNav();

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await CampaignService.getFeaturedCampaigns(5);
        // fallback to all campaigns if not enough featured
        if (data.length < 3) {
          const all = await CampaignService.getAllCampaigns({ limit: 5 });
          setCampaigns(all.slice(0, 5).map(normalize));
        } else {
          setCampaigns(data.slice(0, 5).map(normalize));
        }
      } catch {
        try {
          const all = await CampaignService.getAllCampaigns({ limit: 5 });
          setCampaigns(all.slice(0, 5).map(normalize));
        } catch { /* silent */ }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const [hero, ...rest] = campaigns;

  return (
    <section className="py-20 sm:py-24 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          className="flex items-end justify-between mb-12"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <div>
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-5 w-5 text-primary-600" />
              <span className="text-primary-600 font-semibold text-sm uppercase tracking-widest">Campaigns</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900">Campaigns to watch</h2>
            <p className="text-gray-600 mt-2">Discover high-potential startups from across Africa.</p>
          </div>
          <button
            onClick={() => navigate('/campaigns')}
            className="hidden md:flex items-center gap-2 text-primary-600 hover:text-primary-700 font-semibold transition-colors"
          >
            <span>View all</span><ArrowRight className="h-5 w-5" />
          </button>
        </motion.div>

        {/* Content */}
        {loading ? (
          <div className="flex justify-center py-24">
            {/* Skeleton loading - gray pulse blocks matching card shapes */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 w-full">
              <motion.div
                className="lg:col-span-2 h-96 bg-gray-200 rounded-3xl animate-pulse"
              />
              <motion.div
                className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4"
              >
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-32 bg-gray-200 rounded-2xl animate-pulse" />
                ))}
              </motion.div>
            </div>
          </div>
        ) : campaigns.length === 0 ? (
          <div className="text-center py-24">
            <p className="text-gray-600 text-lg mb-6">No campaigns available yet.</p>
            <button onClick={() => navigate('/campaigns')}
              className="bg-primary-600 hover:bg-primary-700 text-white px-8 py-3 rounded-lg inline-flex items-center gap-2 font-medium">
              <span>Discover Startups</span><ArrowRight className="h-5 w-5" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
            {/* Hero card — spans 2 cols */}
            {hero && (
              <motion.div
                className="lg:col-span-2"
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.55, ease: 'easeOut' }}
              >
                <HeroCard campaign={hero} onClick={() => navigate(`/campaign/${hero.id}`)} />
              </motion.div>
            )}

            {/* 2x2 compact grid — spans 3 cols */}
            <motion.div
              className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4 content-start"
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.55, ease: 'easeOut', delay: 0.1 }}
            >
              {rest.slice(0, 4).map((c, i) => (
                <motion.div key={c.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: 0.15 + i * 0.08 }}
                >
                  <CompactCard campaign={c} onClick={() => navigate(`/campaign/${c.id}`)} />
                </motion.div>
              ))}

              {/* CTA tile if fewer than 4 side campaigns */}
              {rest.length < 4 && (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: 0.4 }}
                  onClick={() => navigate('/campaigns')}
                  className="flex flex-col items-center justify-center gap-3 bg-white hover:bg-gray-50 border border-gray-200 rounded-2xl p-6 cursor-pointer transition-colors group"
                >
                  <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                    <ArrowRight className="h-5 w-5 text-primary-600 group-hover:translate-x-1 transition-transform" />
                  </div>
                  <p className="text-primary-700 font-semibold text-sm text-center">Explore more startups</p>
                </motion.div>
              )}
            </motion.div>
          </div>
        )}

        {/* Sign-in nudge for guests */}
        {!isAuthenticated() && campaigns.length > 0 && (
          <motion.div
            className="mt-10 text-center"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
          >
            <p className="text-gray-600 text-sm">
              Want to save campaigns and track your investments?{' '}
              <button onClick={() => navigate('/register')}
                className="text-primary-600 hover:text-primary-700 font-semibold underline underline-offset-2">
                Create a free account
              </button>
            </p>
          </motion.div>
        )}
      </div>
    </section>
  );
};

export default CampaignsShowcase;