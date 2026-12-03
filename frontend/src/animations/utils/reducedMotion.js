/**
 * Reduced Motion Detection Utilities
 * Detects and respects user's prefers-reduced-motion system preference
 * Used to disable animations for users who prefer reduced motion
 */

import { useState, useEffect } from 'react';

/**
 * Detects if the user has enabled prefers-reduced-motion in their system settings
 * @returns {boolean} True if prefers-reduced-motion media query matches
 */
export const detectReducedMotion = () => {
  if (typeof window === 'undefined') {
    return false;
  }

  const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  return mediaQuery.matches;
};

/**
 * React hook that detects and updates on prefers-reduced-motion preference change
 * Respects system reduced-motion preference; components using this hook skip animations when true
 * @returns {boolean} True if animations should be reduced/disabled
 */
export const shouldReduceMotion = () => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    return detectReducedMotion();
  });

  useEffect(() => {
    // Set up media query listener
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Create listener function
    const handleChange = (e) => {
      setPrefersReducedMotion(e.matches);
    };

    // Add listener
    mediaQuery.addEventListener('change', handleChange);

    // Cleanup listener on unmount
    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, []);

  return prefersReducedMotion;
};
