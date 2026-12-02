/**
 * Motion Layer Root Barrel Export
 * Provides centralized access to all animation utilities, components, hooks, and configurations
 * 
 * Usage:
 * import { TIMING, fadeInVariant, useAnimationControls } from 'src/animations';
 */

// Configuration exports
export {
  TIMING,
  EASING,
  DELAY,
  getStaggerDelay,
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
} from './config/index.js';

// Utils exports (populated in task 2)
export * from './utils/index.js';

// Hooks exports (populated in task 3)
export * from './hooks/index.js';

// Components exports (populated in tasks 4-9)
export * from './components/index.js';

// Context exports (populated as needed)
export * from './context/index.js';
