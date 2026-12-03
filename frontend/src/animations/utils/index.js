/**
 * Animation Utilities Barrel Export
 * Re-exports utility functions for animation operations
 */

// Reduced Motion Detection
export { detectReducedMotion, shouldReduceMotion } from './reducedMotion';

// Easing Functions
export {
    easeInOut,
    easeOut,
    easeIn,
    bounce,
    elasticOut,
    smoothEase,
    linear,
    spring,
} from './easing';

// Spring Presets
export { springGentle, springDefault, springBouncy } from './spring';

// GPU Acceleration
export { useGPUAcceleration, shouldUseGPU } from './gpu';
