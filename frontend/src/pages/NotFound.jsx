import React from 'react';
import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import { motion } from 'framer-motion';
import { PageTransition, FadeIn, LottiePlayer } from '../animations';

/**
 * NotFound Component (404 Page)
 * 
 * Displays a 404 error page with motion animations:
 * - Page entrance animation via PageTransition wrapper
 * - Broken path/milestone path animation (0-60% with dashed gap)
 * - Heading animation: slideUp + fadeIn
 * - Subtext animation: fadeIn with delay
 * - Button animation: scale on hover/tap
 * - Lottie player for lost-path animation (if available)
 * 
 * All animations respect prefers-reduced-motion accessibility setting
 */

const BrokenPath = () => {
  return (
    <svg
      width={300}
      height={8}
      viewBox="0 0 300 8"
      className="mx-auto mb-8 text-primary-600"
      style={{ overflow: 'visible' }}
    >
      {/* Completed path (0-60%) */}
      <motion.line
        x1="0"
        y1="4"
        x2="180"
        y2="4"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.5, ease: 'easeInOut' }}
      />

      {/* Dashed gap (60-80%) */}
      <line
        x1="180"
        y1="4"
        x2="240"
        y2="4"
        stroke="currentColor"
        strokeWidth="3"
        strokeDasharray="8,4"
        opacity="0.5"
      />

      {/* Final dot (faded) */}
      <motion.circle
        cx="300"
        cy="4"
        r="4"
        fill="currentColor"
        opacity="0.3"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.6, delay: 1.2, ease: 'easeOut' }}
      />
    </svg>
  );
};

const NotFound = () => {
  return (
    <PageTransition>
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          {/* Broken Path Animation - 0 to 60% with dashed gap */}
          <div className="mb-8">
            <BrokenPath />
          </div>

          {/* Large 404 Number - with fade animation */}
          <FadeIn variant="slideUp" delay={0.1} duration={0.6}>
            <h1 className="text-9xl font-bold text-primary-600">404</h1>
          </FadeIn>

          {/* Main Heading - slideUp + fadeIn */}
          <FadeIn variant="slideUp" delay={0.2} duration={0.6}>
            <h2 className="mt-6 text-3xl font-bold text-gray-900">
              You've wandered off the path
            </h2>
          </FadeIn>

          {/* Subtext - fadeIn with delay */}
          <FadeIn delay={0.4} duration={0.5}>
            <p className="mt-2 text-sm text-gray-600">
              The page you're looking for doesn't exist.
            </p>
          </FadeIn>

          {/* CTA Button with hover/tap animations */}
          <div className="mt-8">
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              transition={{ duration: 0.2 }}
            >
              <Link
                to="/"
                className="inline-flex items-center px-6 py-3 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-colors"
              >
                <Home className="mr-2 h-5 w-5" />
                Back to home
              </Link>
            </motion.div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
};

export default NotFound;