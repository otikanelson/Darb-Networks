/**
 * Animation Easing Functions
 * Provides consistent easing curves for animations across the application
 * Matches the timing.config.js easing definitions
 */

/**
 * Ease in-out cubic bezier
 * Most common for UI animations, provides smooth start and end
 */
export const easeInOut = [0.42, 0, 0.58, 1];

/**
 * Ease out cubic bezier
 * Quick entry with gentle deceleration
 */
export const easeOut = [0.42, 0, 1, 1];

/**
 * Ease in cubic bezier
 * Slow start with quick acceleration
 */
export const easeIn = [0, 0, 0.58, 1];

/**
 * Bounce easing function
 * Spring-like overshoot effect for playful animations
 */
export const bounce = 'cubic-bezier(0.68, -0.55, 0.265, 1.55)';

/**
 * Elastic out easing function
 * Similar to bounce with elastic feel
 */
export const elasticOut = 'cubic-bezier(0.68, -0.55, 0.27, 1.55)';

/**
 * Smooth easing function
 * Smooth acceleration and deceleration
 */
export const smoothEase = 'cubic-bezier(0.4, 0, 0.2, 1)';

/**
 * Linear easing function
 * Constant speed, no acceleration or deceleration
 */
export const linear = 'linear';

/**
 * Spring-like easing (alternative)
 * Provides natural oscillation feel
 */
export const spring = 'cubic-bezier(0.17, 0.67, 0.83, 0.67)';
