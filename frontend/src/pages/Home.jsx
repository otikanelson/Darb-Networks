import React from 'react';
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
  return (
    <div className="min-h-screen bg-white">
      {/* Concept build banner - always visible at top of page, above navbar */}
      <div className="fixed top-0 left-0 right-0 z-50 bg-black/90 h-6 flex items-center justify-center">
        <span className="text-white text-xs font-medium">Concept build · Open source · Test-mode payments</span>
      </div>

      {/* Add padding to account for banner */}
      <div className="pt-6">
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
