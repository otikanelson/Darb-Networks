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
      <div>
        <UnifiedNavbar
          variant="default"
          showSearch={true}
          showNavLinks={true}
          showFlagAndCountry={true}
          topBanner="Concept build · Open source · Test-mode payments"
        />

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