/**
 * Framer Motion Animation Variants
 * Reusable animation definitions for consistent motion across the application
 */

import { TIMING, EASING } from './timing.config.js';

/**
 * Fade-in animation - opacity transition
 * Use for gradual appearance of content
 */
export const fadeInVariant = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      duration: TIMING.STANDARD / 1000,
      ease: EASING.easeOut,
    },
  },
  exit: {
    opacity: 0,
    transition: {
      duration: TIMING.STANDARD / 1000,
      ease: EASING.easeIn,
    },
  },
};

/**
 * Slide-up animation - vertical entrance from bottom
 * Use for content entering from below
 */
export const slideUpVariant = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: TIMING.STANDARD / 1000,
      ease: EASING.easeOut,
    },
  },
  exit: {
    opacity: 0,
    y: 20,
    transition: {
      duration: TIMING.STANDARD / 1000,
      ease: EASING.easeIn,
    },
  },
};

/**
 * Slide-down animation - vertical entrance from top
 * Use for content entering from above
 */
export const slideDownVariant = {
  hidden: { opacity: 0, y: -20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: TIMING.STANDARD / 1000,
      ease: EASING.easeOut,
    },
  },
  exit: {
    opacity: 0,
    y: -20,
    transition: {
      duration: TIMING.STANDARD / 1000,
      ease: EASING.easeIn,
    },
  },
};

/**
 * Slide-left animation - horizontal entrance from right
 * Use for sidebar or panel animations
 */
export const slideLeftVariant = {
  hidden: { opacity: 0, x: 20 },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: TIMING.STANDARD / 1000,
      ease: EASING.easeOut,
    },
  },
  exit: {
    opacity: 0,
    x: 20,
    transition: {
      duration: TIMING.STANDARD / 1000,
      ease: EASING.easeIn,
    },
  },
};

/**
 * Slide-right animation - horizontal entrance from left
 * Use for sidebar or panel animations
 */
export const slideRightVariant = {
  hidden: { opacity: 0, x: -20 },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: TIMING.STANDARD / 1000,
      ease: EASING.easeOut,
    },
  },
  exit: {
    opacity: 0,
    x: -20,
    transition: {
      duration: TIMING.STANDARD / 1000,
      ease: EASING.easeIn,
    },
  },
};

/**
 * Scale-in animation - size-based entrance
 * Use for components that need emphasis
 */
export const scaleInVariant = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: TIMING.STANDARD / 1000,
      ease: EASING.easeOut,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    transition: {
      duration: TIMING.STANDARD / 1000,
      ease: EASING.easeIn,
    },
  },
};

/**
 * Container animation with staggered children
 * Use for lists or groups of elements with sequential animation
 */
export const containerVariant = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.3,
    },
  },
};

/**
 * Item animation for use within containers
 * Pairs with containerVariant for staggered effects
 */
export const itemVariant = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: TIMING.STANDARD / 1000,
      ease: EASING.easeOut,
    },
  },
};

/**
 * Rotate animation - for loading spinners or rotating elements
 * Use for continuous or discrete rotation effects
 */
export const rotateVariant = {
  animate: {
    rotate: 360,
    transition: {
      duration: 2,
      ease: 'linear',
      repeat: Infinity,
    },
  },
};

/**
 * Pulse animation - for attention-grabbing effects
 * Use for highlights, badges, or status indicators
 */
export const pulseVariant = {
  animate: {
    opacity: [1, 0.6, 1],
    transition: {
      duration: 2,
      ease: 'easeInOut',
      repeat: Infinity,
    },
  },
};

/**
 * Bounce animation - for celebratory or enthusiastic feedback
 * Use for success messages or interactive responses
 */
export const bounceVariant = {
  animate: {
    y: [0, -10, 0],
    transition: {
      duration: 0.6,
      ease: EASING.bounce,
      repeat: 1,
    },
  },
};

export default {
  fadeInVariant,
  slideUpVariant,
  slideDownVariant,
  slideLeftVariant,
  slideRightVariant,
  scaleInVariant,
  containerVariant,
  itemVariant,
  rotateVariant,
  pulseVariant,
  bounceVariant,
};
