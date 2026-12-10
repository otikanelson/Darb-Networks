import React from 'react';
import { motion } from 'framer-motion';

/**
 * DarbLoader Component
 * Clean, professional loading indicator with animated dots
 * Uses brand colors for visual consistency
 */

const DarbLoader = ({ size = 48, variant = 'spinner' }) => {
  const dotSize = size * 0.15;
  const containerSize = size * 1.5;

  if (variant === 'spinner') {
    // Bouncing dots spinner - clean and professional
    return (
      <div className="flex items-center justify-center gap-2" style={{ height: size }}>
        {[0, 1, 2].map((index) => (
          <motion.div
            key={index}
            animate={{ y: [0, -size * 0.4, 0] }}
            transition={{
              duration: 0.6,
              repeat: Infinity,
              delay: index * 0.1,
              ease: 'easeInOut',
            }}
            className="bg-primary-500 "
            style={{ width: dotSize, height: dotSize }}
          />
        ))}
      </div>
    );
  }

  if (variant === 'pulse') {
    // Pulsing dots variant
    return (
      <div className="flex items-center justify-center gap-2" style={{ height: size }}>
        {[0, 1, 2].map((index) => (
          <motion.div
            key={index}
            animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }}
            transition={{
              duration: 1,
              repeat: Infinity,
              delay: index * 0.1,
              ease: 'easeInOut',
            }}
            className="bg-primary-500 "
            style={{ width: dotSize, height: dotSize }}
          />
        ))}
      </div>
    );
  }

  // Rotating circular dots - orbital variant
  return (
    <div className="flex items-center justify-center">
      <div className="relative" style={{ width: containerSize, height: containerSize }}>
        {/* Three orbiting dots */}
        {[0, 1, 2].map((index) => (
          <motion.div
            key={index}
            animate={{ rotate: 360 }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: 'linear',
            }}
            className="absolute inset-0"
            style={{ width: containerSize, height: containerSize }}
          >
            <div
              className="absolute bg-primary-500 "
              style={{
                width: dotSize,
                height: dotSize,
                top: 0,
                left: '50%',
                transform: `translateX(-50%) rotate(${index * 120}deg) translateY(${containerSize * 0.3}px)`,
              }}
            />
          </motion.div>
        ))}

        {/* Center dot for reference */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="bg-primary-400 "
            style={{ width: dotSize * 0.7, height: dotSize * 0.7 }}
          />
        </div>
      </div>
    </div>
  );
};

export default DarbLoader;
