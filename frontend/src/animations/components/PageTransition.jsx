import { motion, AnimatePresence } from 'framer-motion';
import { useReducedMotion } from '../hooks/useReducedMotion';

/**
 * PageTransition Component
 * Provides smooth page entrance and exit animations for route transitions
 * Respects prefers-reduced-motion for accessibility compliance
 * 
 * Features:
 * - Fade and slide animations on entrance (opacity 0→1, y 8px→0)
 * - Exit animations with AnimatePresence (opacity 1→0, y 0→-8px)
 * - Customizable duration for entrance and exit
 * - Instant display when prefers-reduced-motion is enabled
 * 
 * @component
 * @example
 * // Wrap route content with default animations
 * <PageTransition>
 *   <RouteComponent />
 * </PageTransition>
 * 
 * @example
 * // Custom durations and className
 * <PageTransition duration={0.8} exitDuration={0.3} className="page-wrapper">
 *   <RouteComponent />
 * </PageTransition>
 */

export const PageTransition = ({ 
  children, 
  duration = 0.6, 
  exitDuration = 0.15, 
  className 
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key="page"
        className={className}
        initial={{ 
          opacity: prefersReducedMotion ? 1 : 0, 
          y: prefersReducedMotion ? 0 : 8 
        }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{
          duration: prefersReducedMotion ? 0 : duration,
          exit: { duration: prefersReducedMotion ? 0 : exitDuration }
        }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
};
