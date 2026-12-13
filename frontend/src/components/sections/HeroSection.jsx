import React, { useState, useEffect } from 'react';
import { ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { CustomNav } from '../../hooks/CustomNavigation';
import { useAuth } from '../../context/AuthContext';
import CountrySelector from '../ui/CountrySelector';
import WavingFlag from '../ui/WavingFlag';
import { buildImageUrl } from '../../config/apiUrl';
import CampaignService from '../../services/CampaignService';

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: 'easeOut', delay },
});

// Word-by-word headline animation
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
  const [campaigns, setCampaigns] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1573164574572-cb89e39749b4?q=80&w=869&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D';

  // Fetch featured campaigns for background carousel
  useEffect(() => {
    const fetchCampaigns = async () => {
      try {
        setLoading(true);
        const data = await CampaignService.getFeaturedCampaigns(10);
        setCampaigns(data);
      } catch (e) {
        console.error('Error fetching featured campaigns:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchCampaigns();
  }, []);

  // Auto-rotate background campaign image and text every 5 seconds
  useEffect(() => {
    if (campaigns.length === 0) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % campaigns.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [campaigns.length]);

  const hasCampaigns = campaigns.length > 0;
  const currentCampaign = campaigns[currentIndex];

  // "View Campaign" opens the campaign currently on screen. Without campaigns the button is
  // "Start Your Campaign": founders go to the editor, everyone else to sign-up.
  const handleCampaignClick = () => {
    if (hasCampaigns && currentCampaign?.id) {
      navigate(`/campaign/${currentCampaign.id}`);
    } else if (user?.userType?.toLowerCase() === 'founder') {
      navigate('/create-campaign');
    } else {
      navigate('/register');
    }
  };

  const rawImage = currentCampaign?.mainImageUrl || currentCampaign?.main_image_url;
  const backgroundImage = rawImage ? (/^(https?:|data:)/i.test(rawImage) ? rawImage : buildImageUrl(rawImage)) : DEFAULT_IMAGE;

  // Determine content: use campaign data if available, else use defaults
  const displayTitle = hasCampaigns ? currentCampaign?.title : 'Fund your startup';
  const displaySubtitle = hasCampaigns ? null : 'Launch a campaign, find backers who share your vision, and track every milestone.';
  const displayCategory = hasCampaigns ? currentCampaign?.category : null;
  const displayFounder = hasCampaigns ? currentCampaign?.founder_name : null;

  return (
    <div className="relative min-h-[85vh] flex items-center overflow-hidden bg-gray-950">
      {/* Background */}
      <div className="absolute inset-0 z-0">
        {/* Carousel background image */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
            className="absolute inset-0"
          >
            <img
              src={backgroundImage}
              alt=""
              className="w-full h-full object-cover opacity-70"
            />
          </motion.div>
        </AnimatePresence>
        {/* Dark on the left for the text, letting the photo show through on the right */}
        <div className="absolute inset-0 bg-gradient-to-r from-gray-950 via-gray-950/80 to-gray-950/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-gray-950/80 via-transparent to-transparent" />
      </div>

      {/* Waving Flag - Faded Background, No Pole - Hidden on mobile */}
      <div
        className="hidden md:block absolute right-8 top-1/2 z-0 opacity-15 pointer-events-none"
        style={{
          transform: 'translateY(-50%) rotate(-12deg) scaleX(-1)',
          transformOrigin: 'center center'
        }}
      >
        <WavingFlag />
      </div>

      {/* Country Selector - Top Right, quieter styling */}
      <div className="absolute top-4 right-4 sm:top-8 sm:right-8 z-20 opacity-70 hover:opacity-100 transition-opacity">
        <CountrySelector variant="hero" />
      </div>

      {/* Main content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="max-w-3xl">
          {/* Left: Text Content - Full width on mobile, spreads on desktop if no campaigns */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
          >
            {/* Badge */}
            <motion.div {...fadeUp(0)} className="inline-flex items-center space-x-2 border border-primary-500/25 px-3 py-1.5 sm:px-4 sm:py-2 mb-6 sm:mb-8">
              <span className="text-primary-100 text-xs sm:text-sm">Concept build · Open source · Test-mode payments</span>
            </motion.div>

            {/* Simple accent line instead of path illustration */}
            <div className="h-1 w-20 bg-gradient-to-r from-primary-400 to-transparent mb-6" />

            {/* Headline with word-by-word animation - animated content changes */}
            <AnimatePresence mode="wait">
              <motion.h1
                key={`title-${currentIndex}`}
                className="text-3xl sm:text-4xl md:text-5xl font-extrabold leading-[1.1] sm:leading-[1.05] mb-4 sm:mb-6"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.5 }}
              >
                {hasCampaigns ? (
                  <span className="text-white line-clamp-3">{displayTitle}</span>
                ) : (
                  <>
                    <AnimatedHeadline text="Fund your startup" />
                    <br />
                    <AnimatedHeadline text="with confidence." hasGradient={true} />
                  </>
                )}
              </motion.h1>
            </AnimatePresence>

            {/* Category + Founder (only when campaigns exist) */}
            {hasCampaigns && (
              <motion.div
                key={`meta-${currentIndex}`}
                className="flex items-center gap-3 mb-6 text-sm text-gray-300"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.4 }}
              >
                <span className="text-primary-400 font-semibold">{displayCategory}</span>
                {displayFounder && (
                  <>
                    <span className="text-gray-600">•</span>
                    <span>{displayFounder}</span>
                  </>
                )}
              </motion.div>
            )}

            {/* Subheadline (fallback hero only; campaign slides show no description) */}
            {displaySubtitle && <AnimatePresence mode="wait">
              <motion.p
                key={`desc-${currentIndex}`}
                className="text-base sm:text-lg md:text-lg text-gray-300 leading-relaxed mb-8 sm:mb-10 max-w-2xl"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.5, delay: 0.1 }}
              >
                {displaySubtitle}
              </motion.p>
            </AnimatePresence>}

            {/* CTAs */}
            <motion.div {...fadeUp(0.5)} className="flex flex-col sm:flex-row gap-2 sm:gap-3">
              <button
                onClick={handleCampaignClick}
                className="bg-primary-600 hover:bg-primary-700 text-white font-semibold px-6 sm:px-8 py-3 sm:py-4 flex items-center justify-center space-x-2 transition-all transform hover:scale-105 shadow-lg shadow-primary-500/25 text-sm sm:text-base rounded-lg"
              >
                <span>{hasCampaigns ? 'View Campaign' : 'Start Your Campaign'}</span>
                <ChevronRight size={18} className="sm:w-5 sm:h-5" />
              </button>
              <button
                onClick={() => navigate('/campaigns')}
                className="bg-white/8 backdrop-blur-sm hover:bg-white/15 text-white font-semibold px-6 sm:px-8 py-3 sm:py-4 transition-all flex items-center justify-center space-x-2 text-sm sm:text-base rounded-lg border border-white/10"
              >
                <span>Explore Startups</span>
              </button>
            </motion.div>

            {/* Which featured campaign is showing; click to jump */}
            {campaigns.length > 1 && (
              <div className="mt-8 flex gap-2" role="tablist" aria-label="Featured campaigns">
                {campaigns.map((c, i) => (
                  <button
                    key={c.id}
                    role="tab"
                    aria-selected={i === currentIndex}
                    aria-label={c.title}
                    onClick={() => setCurrentIndex(i)}
                    className={`h-1.5 rounded-full transition-all ${i === currentIndex ? 'w-8 bg-primary-400' : 'w-3 bg-white/30 hover:bg-white/50'}`}
                  />
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default HeroSection;