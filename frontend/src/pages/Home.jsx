import React, { useState, useEffect } from 'react';
import { PageTransition } from '../animations';
import UnifiedNavbar from '../components/layout/Navbars';
import Footer from '../components/layout/Footer';
import HeroSection from '../components/sections/HeroSection';
import CampaignsShowcase from '../components/sections/CampaignsShowcase';
import HowItWorks from '../components/sections/HowItWorks';
import FeaturesSection from '../components/sections/FeaturesSection';
import UnderTheHood from '../components/sections/UnderTheHood';
import SplitCTA from '../components/sections/SplitCTA';
import BuiltBy from '../components/sections/BuiltBy';

const Home = () => {
  const [isAtTop, setIsAtTop] = useState(true);

  useEffect(() => {
    const handleScroll = () => {
      setIsAtTop(window.scrollY === 0);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-white">
      {/* Concept build banner - visible only at top of page, above navbar */}
      {isAtTop && (
        <div className="fixed top-0 left-0 right-0 z-20 bg-black/90 h-6 flex items-center justify-center pointer-events-none">
          <span className="text-white text-xs font-medium">Concept build · Open source · Test-mode payments</span>
        </div>
      )}

      {/* Add padding when banner is visible */}
      <div className={isAtTop ? 'pt-6' : ''}>
        <UnifiedNavbar variant="default" showSearch={true} showNavLinks={true} showFlagAndCountry={true} />

        <main>
          <PageTransition>
            <HeroSection />

            <HowItWorks />

            <CampaignsShowcase />

            <FeaturesSection />

            <SplitCTA />

          </PageTransition>
        </main>

        <Footer />
      </div>
    </div>
  );
};

export default Home;
