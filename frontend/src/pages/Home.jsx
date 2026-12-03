import React from 'react';
import { PageTransition, FadeIn, Stagger } from '../animations';
import UnifiedNavbar from '../components/layout/Navbars';
import Footer from '../components/layout/Footer';
import HeroSection from '../components/sections/HeroSection';
import SocialProofStrip from '../components/sections/SocialProofStrip';
import FeaturedStartups from '../components/sections/FeaturedStartups';
import HowItWorks from '../components/sections/HowItWorks';
import FeaturesSection from '../components/sections/FeaturesSection';
import Testimonials from '../components/sections/Testimonials';
import StartupConnection from './StartupConnection';
import UserCampaignsSection from '../components/sections/UserCampaignsSection';
import SplitCTA from '../components/sections/SplitCTA';

const Home = () => (
  <div className="min-h-screen bg-white">
    <UnifiedNavbar variant="default" showSearch={true} showNavLinks={true} />

    <main>
      <PageTransition>
        <HeroSection />
        
        <FadeIn variant="slideUp" delay={0.2} duration={0.6}>
          <HowItWorks />
        </FadeIn>

        <FadeIn variant="slideUp" delay={0.1} duration={0.6}>
          <FeaturedStartups />
        </FadeIn>

        <FadeIn variant="fadeIn" delay={0.1} duration={0.6}>
          <SocialProofStrip />
        </FadeIn>

        <FadeIn variant="slideUp" delay={0.1} duration={0.6}>
          <FeaturesSection />
        </FadeIn>

        <FadeIn variant="slideUp" delay={0.1} duration={0.6}>
          <Testimonials />
        </FadeIn>

        <FadeIn variant="slideUp" delay={0.1} duration={0.6}>
          <UserCampaignsSection />
        </FadeIn>

        <FadeIn variant="slideUp" delay={0.1} duration={0.6}>
          <StartupConnection />
        </FadeIn>

        <FadeIn variant="slideUp" delay={0.1} duration={0.6}>
          <SplitCTA />
        </FadeIn>
      </PageTransition>
    </main>

    <Footer />
  </div>
);

export default Home;
