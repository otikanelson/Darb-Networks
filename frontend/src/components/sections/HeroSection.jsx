import React, { useState, useEffect } from 'react';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import { CustomNav } from '../../hooks/CustomNavigation';
import { useAuth } from '../../context/AuthContext';
import { useCountry } from '../../context/CountryContext';
import CampaignService from '../../services/CampaignService';
import CampaignCard from '../ui/CampaignCard';

const AnimatedHeadline = ({ text, hasGradient = false }) => {
  const words = text.split(' ');
  
  return (
    <span className={hasGradient ? "text-transparent bg-clip-text bg-gradient-to-r from-primary-400 via-secondary-400 to-tertiary-300" : "text-white"}>
      {words.map((word, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.5,
            delay: i * 0.06,
            ease: 'easeOut'
          }}
          className="inline-block mr-2"
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
};

const HeroSection = () => {
  const navigate = CustomNav();
  const { user } = useAuth();
  const { country } = useCountry();
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scrollIndex, setScrollIndex] = useState(0);

  useEffect(() => {
    const fetchCampaigns = async () => {
      try {
        setLoading(false);
        const data = await CampaignService.getFeaturedCampaigns(10, country?.name);
        setCampaigns(data);
      } catch (e) {
        console.error('Error fetching featured campaigns:', e);
        setLoading(false);
      }
    };
    fetchCampaigns();
  }, [country?.name]);

  const handleCTAClick = () => {
    if (user?.userType?.toLowerCase() === 'founder') {
      navigate('/create-campaign');
    } else {
      navigate('/register');
    }
  };

  const cardsToShow = 3;
  const maxScroll = Math.max(0, campaigns.length - cardsToShow);

  const handlePrev = () => {
    setScrollIndex(Math.max(0, scrollIndex - 1));
  };

  const handleNext = () => {
    setScrollIndex(Math.min(maxScroll, scrollIndex + 1));
  };

  return (
    <div className="relative min-h-[85vh] flex flex-col items-center justify-center overflow-hidden bg-gray-950">
      {/* Background - Solid with subtle gradient */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950" />
        <div className="absolute -top-40 -right-40 h-[420px] w-[420px] rounded-full bg-primary-500/10 blur-[120px]" />
        <div className="absolute -bottom-40 -left-40 h-[420px] w-[420px] rounded-full bg-secondary-500/10 blur-[120px]" />
      </div>

      {/* Main content */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Text section */}
        <div className="mb-12 sm:mb-16 text-center max-w-3xl mx-auto">
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-3xl sm:text-4xl md:text-5xl font-extrabold leading-[1.1] mb-4 sm:mb-6"
          >
            <AnimatedHeadline text="Fund your startup" />
            <br />
            <AnimatedHeadline text="with confidence." hasGradient={true} />
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="text-base sm:text-lg text-gray-400 mb-8 leading-relaxed"
          >
            Discover early-stage startups from across Africa backed by real investors.
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="flex flex-col sm:flex-row gap-3 justify-center"
          >
            <button
              onClick={handleCTAClick}
              className="bg-primary-600 hover:bg-primary-700 text-white font-semibold px-6 py-3 flex items-center justify-center space-x-2 transition-all transform hover:scale-105 shadow-lg shadow-primary-500/25 rounded-lg"
            >
              <span>Start Your Campaign</span>
              <ChevronRight size={16} />
            </button>
            <button
              onClick={() => navigate('/campaigns')}
              className="bg-white/8 backdrop-blur-sm hover:bg-white/15 text-white font-semibold px-6 py-3 transition-all flex items-center justify-center space-x-2 rounded-lg border border-white/10"
            >
              <span>Explore Startups</span>
            </button>
          </motion.div>
        </div>

        {/* Campaigns carousel - detail cards */}
        {campaigns.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.7 }}
            className="relative"
          >
            <div className="flex items-center gap-4">
              {/* Left arrow */}
              <button
                onClick={handlePrev}
                disabled={scrollIndex === 0}
                className="flex-shrink-0 p-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed text-white transition"
                aria-label="Previous campaigns"
              >
                <ChevronLeft size={20} />
              </button>

              {/* Campaign cards grid */}
              <div className="flex-1 overflow-hidden">
                <motion.div
                  className="flex gap-4 sm:gap-5 lg:gap-6"
                  animate={{ x: -scrollIndex * (100 / cardsToShow) + '%' }}
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  style={{ width: `${(campaigns.length / cardsToShow) * 100}%` }}
                >
                  {campaigns.map((campaign) => (
                    <div key={campaign.id} className="flex-shrink-0 w-1/3">
                      <CampaignCard
                        campaign={campaign}
                        size="preview"
                        showActions={true}
                        showStatus={true}
                      />
                    </div>
                  ))}
                </motion.div>
              </div>

              {/* Right arrow */}
              <button
                onClick={handleNext}
                disabled={scrollIndex === maxScroll}
                className="flex-shrink-0 p-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed text-white transition"
                aria-label="Next campaigns"
              >
                <ChevronRight size={20} />
              </button>
            </div>

            {/* Scroll indicators */}
            <div className="flex justify-center gap-2 mt-6">
              {Array.from({ length: Math.ceil(campaigns.length / cardsToShow) }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => setScrollIndex(i)}
                  className={`h-2 rounded-full transition-all ${
                    i === Math.floor(scrollIndex / cardsToShow)
                      ? 'w-6 bg-primary-400'
                      : 'w-2 bg-white/30 hover:bg-white/50'
                  }`}
                  aria-label={`Go to group ${i + 1}`}
                />
              ))}
            </div>
          </motion.div>
        )}

        {/* Fallback when no campaigns */}
        {!loading && campaigns.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="text-center py-12"
          >
            <p className="text-gray-400">No campaigns available yet in {country?.name || 'your country'}.</p>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default HeroSection;