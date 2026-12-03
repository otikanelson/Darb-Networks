import { motion } from 'framer-motion';
import { useInView } from '../hooks/useInView';
import { useReducedMotion } from '../hooks/useReducedMotion';

/**
 * FadeIn Component
 * Provides smooth entrance animations with fade and optional slide/scale effects
 * Respects prefers-reduced-motion for accessibility compliance
 * 
 * @component
 * @example
 * // Basic fade-in
 * <FadeIn>
 *   <p>Content fades in on scroll</p>
 * </FadeIn>
 * 
 * @example
 * // Slide up with custom duration
 * <FadeIn variant="slideUp" duration={0.8} delay={0.2}>
 *   <Card />
 * </FadeIn>
 */

const variants = {
  fadeIn: { 
    initial: { opacity: 0, y: 12 }, 
    animate: { opacity: 1, y: 0 } 
  },
  slideUp: { 
    initial: { opacity: 0, y: 24 }, 
    animate: { opacity: 1, y: 0 } 
  },
  slideDown: { 
    initial: { opacity: 0, y: -24 }, 
    animate: { opacity: 1, y: 0 } 
  },
  slideLeft: { 
    initial: { opacity: 0, x: 24 }, 
    animate: { opacity: 1, x: 0 } 
  },
  slideRight: { 
    initial: { opacity: 0, x: -24 }, 
    animate: { opacity: 1, x: 0 } 
  },
  scaleIn: { 
    initial: { opacity: 0, scale: 0.95 }, 
    animate: { opacity: 1, scale: 1 } 
  }
};

export const FadeIn = ({ 
  variant = 'fadeIn', 
  delay = 0, 
  duration = 0.5, 
  threshold = 0.2,
  triggerOnce = true,
  children, 
  className 
}) => {
  const { ref, inView } = useInView({ threshold, triggerOnce });
  const prefersReducedMotion = useReducedMotion();

  const variantConfig = variants[variant] || variants.fadeIn;

  return (
    <motion.div
      ref={ref}
      initial={prefersReducedMotion ? 'animate' : 'initial'}
      animate={inView ? 'animate' : 'initial'}
      variants={variantConfig}
      transition={{ 
        duration, 
        delay: prefersReducedMotion ? 0 : delay, 
        ease: 'easeOut' 
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};
