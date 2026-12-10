import React from 'react';
import { FileText, Users2, Rocket, ArrowRight } from 'lucide-react';
import { motion, useViewportScroll, useTransform } from 'framer-motion';
import { useRef, useEffect, useState } from 'react';
import { CustomNav } from '../../hooks/CustomNavigation';

const steps = [
  {
    icon: FileText,
    step: '01',
    title: 'Create Your Campaign',
    description: 'Build a compelling campaign page with your pitch, financials, and milestones. Our guided editor makes it simple.',
  },
  {
    icon: Users2,
    step: '02',
    title: 'Get Discovered',
    description: 'Investors browse by category and country and back the campaigns they believe in.',
  },
  {
    icon: Rocket,
    step: '03',
    title: 'Get Funded & Grow',
    description: 'Track funding and engagement from your dashboard as you hit each milestone.',
  },
];

const HowItWorks = () => {
  const navigate = CustomNav();
  const sectionRef = useRef(null);
  const [isInView, setIsInView] = useState(false);

  // Detect when section enters viewport
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isInView) {
          setIsInView(true);
        }
      },
      { threshold: 0.3 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, [isInView]);

  return (
    <section ref={sectionRef} className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          className="text-center mb-20"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <span className="text-primary-600 font-semibold text-sm uppercase tracking-widest">How it works</span>
          <h2 className="text-4xl font-bold text-gray-900 mt-3 mb-4">From idea to funded in 3 steps</h2>
          <p className="text-lg text-gray-500 max-w-xl mx-auto">
            We've simplified the fundraising journey so you can focus on building, not paperwork.
          </p>
        </motion.div>

        {/* Steps Container */}
        <div className="relative">
          {/* Desktop: Animated gradient line flowing across the path */}
          <div className="hidden md:block absolute top-20 left-0 right-0 h-32 pointer-events-none">
            <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="w-full h-full">
              {/* Static dashed background path */}
              <path
                d="M 50 60 Q 300 20 600 60 T 1150 60"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
                strokeDasharray="8,4"
                className="text-gray-200"
              />
              
              {/* Animated flowing gradient line */}
              <defs>
                <linearGradient id="flowGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="rgba(220, 38, 38, 0)" />
                  <stop offset="30%" stopColor="rgb(220, 38, 38)" />
                  <stop offset="50%" stopColor="rgb(239, 68, 68)" />
                  <stop offset="70%" stopColor="rgb(220, 38, 38)" />
                  <stop offset="100%" stopColor="rgba(220, 38, 38, 0)" />
                </linearGradient>
              </defs>

              {/* Animated path with flowing gradient */}
              {isInView && (
                <motion.path
                  d="M 50 60 Q 300 20 600 60 T 1150 60"
                  stroke="url(#flowGradient)"
                  strokeWidth="3"
                  fill="none"
                  strokeLinecap="round"
                  style={{
                    strokeDasharray: '200 1000',
                    strokeDashoffset: 1200,
                  }}
                  animate={{
                    strokeDashoffset: -1200,
                  }}
                  transition={{
                    duration: 2.5,
                    ease: 'linear',
                    repeat: Infinity,
                  }}
                />
              )}
            </svg>
          </div>

          {/* Mobile: Vertical animated line */}
          <div className="md:hidden absolute left-7 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary-600 to-transparent" />

          {/* Steps Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 relative z-10">
            {steps.map(({ icon: Icon, step, title, description }, i) => (
              <motion.div
                key={step}
                className="flex flex-col md:items-center text-center md:text-center group"
                initial={{ opacity: 0, y: 32 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.15 }}
              >
                {/* Badge + Icon Container */}
                <div className="relative mb-6 md:mb-8 flex md:justify-center">
                  {/* Icon circle */}
                  <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary-100 text-primary-600 shadow-sm group-hover:scale-110 transition-transform duration-300">
                    <Icon className="h-10 w-10" />
                  </div>

                  {/* Number badge - static outline */}
                  <div
                    className="absolute -top-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-primary-600 bg-white text-primary-600 text-xs font-bold"
                  >
                    {step}
                  </div>
                </div>

                {/* Content */}
                <h3 className="text-xl font-bold text-gray-900 mb-3">{title}</h3>
                <p className="text-gray-500 leading-relaxed">{description}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <motion.div
          className="text-center mt-16"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <button
            onClick={() => navigate('/register')}
            className="inline-flex items-center space-x-2 bg-gray-900 hover:bg-gray-800 text-white font-semibold px-8 py-4 rounded-lg transition-all transform hover:scale-105"
          >
            <span>Get Started</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </motion.div>
      </div>
    </section>
  );
};

export default HowItWorks;
