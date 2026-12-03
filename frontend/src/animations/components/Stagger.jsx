import { motion } from 'framer-motion';
import { useInView } from '../hooks/useInView';
import { useReducedMotion } from '../hooks/useReducedMotion';

const variants = {
  fadeIn: { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 } },
  slideUp: { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 } },
  slideDown: { initial: { opacity: 0, y: -24 }, animate: { opacity: 1, y: 0 } },
  scaleIn: { initial: { opacity: 0, scale: 0.95 }, animate: { opacity: 1, scale: 1 } }
};

export const Stagger = ({
  staggerDelay = 0.1,
  delayChildren = 0,
  variant = 'fadeIn',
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
      className={className}
    >
      {Array.isArray(children) ? children.map((child, i) => (
        <motion.div
          key={i}
          initial={prefersReducedMotion ? 'animate' : 'initial'}
          animate={inView ? 'animate' : 'initial'}
          variants={variantConfig}
          transition={{
            duration,
            delay: prefersReducedMotion ? 0 : (delayChildren + i * staggerDelay),
            ease: 'easeOut'
          }}
        >
          {child}
        </motion.div>
      )) : (
        <motion.div
          initial={prefersReducedMotion ? 'animate' : 'initial'}
          animate={inView ? 'animate' : 'initial'}
          variants={variantConfig}
          transition={{ duration, delay: prefersReducedMotion ? 0 : delayChildren, ease: 'easeOut' }}
        >
          {children}
        </motion.div>
      )}
    </motion.div>
  );
};
