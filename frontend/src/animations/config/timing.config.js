/**
 * Animation Timing Configuration
 * Defines standardized timing constants and easing functions for consistent animations across the application
 */

export const TIMING = {
  // Duration presets
  FAST: 200,         // Quick feedback animations
  BASE: 300,         // Standard animations
  STANDARD: 400,     // Default animation duration
  SLOW: 600,         // Deliberate, prominent animations
  LEISURELY: 1000,   // Extended, background animations
};

/**
 * Common easing functions for animations
 * These provide consistent feel across different animation types
 */
export const EASING = {
  // Ease in/out functions - most common for UI animations
  easeInOut: [0.42, 0, 0.58, 1],
  easeOut: [0.42, 0, 1, 1],
  easeIn: [0, 0, 0.58, 1],

  // Spring-like easing for more natural motion
  bounce: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
  spring: 'cubic-bezier(0.17, 0.67, 0.83, 0.67)',

  // Linear for predictable motion
  linear: 'linear',

  // Custom easing for specific use cases
  elasticOut: 'cubic-bezier(0.68, -0.55, 0.27, 1.55)',
  smoothEase: 'cubic-bezier(0.4, 0, 0.2, 1)',
};

/**
 * Transition delay offsets for staggered animations
 * Useful for animating lists or related elements in sequence
 */
export const DELAY = {
  NONE: 0,
  QUICK: 50,
  SHORT: 100,
  MEDIUM: 150,
  LONG: 200,
};

/**
 * Helper function to create staggered delays for multiple elements
 * @param {number} index - Element index in sequence
 * @param {number} baseDelay - Base delay in ms (default: DELAY.MEDIUM)
 * @returns {number} Calculated delay for this index
 */
export const getStaggerDelay = (index, baseDelay = DELAY.MEDIUM) => {
  return index * baseDelay;
};

export default {
  TIMING,
  EASING,
  DELAY,
  getStaggerDelay,
};
