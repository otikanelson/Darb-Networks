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

const Home = () => (
  <div className="min-h-screen bg-white">
    <UnifiedNavbar variant="default" showSearch={true} showNavLinks={true} />

    <main>
      <PageTransition>
        <HeroSection />

        <HowItWorks />

        <CampaignsShowcase />

        <FeaturesSection />

        <SplitCTA />

        <UnderTheHood />

        <BuiltBy />
      </PageTransition>
    </main>

    <Footer />
  </div>
);

export default Home;
