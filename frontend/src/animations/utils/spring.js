/**
 * Spring Animation Presets
 * Provides pre-configured spring physics for consistent motion feel
 * Used for useSpring() animations in CountUp and other motion components
 */

/**
 * Gentle spring preset
 * Slower, more controlled bounce - good for subtle animations
 */
export const springGentle = {
  damping: 20,
  mass: 1,
  stiffness: 100,
  velocity: 0,
};

/**
 * Default spring preset
 * Balanced motion with moderate bounce - good for general UI animations
 */
export const springDefault = {
  damping: 10,
  mass: 1,
  stiffness: 100,
  velocity: 0,
};

/**
 * Bouncy spring preset
 * Faster, more energetic bounce - good for playful animations
 */
export const springBouncy = {
  damping: 6,
  mass: 1,
  stiffness: 100,
  velocity: 0,
};
