import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useReducedMotion } from '../hooks/useReducedMotion';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * MilestonePath Component
 * 
 * Renders an SVG path connecting milestone dots with animation support.
 * Supports both load-based animation (Framer Motion) and scroll-based animation (GSAP).
 * 
 * @component
 * @param {Object} props
 * @param {Array} [props.milestones=[]] - Array of milestone objects
 * @param {number} [props.progress=1] - Progress value from 0 to 1
 * @param {string} [props.orientation='horizontal'] - Layout direction: 'horizontal' or 'vertical'
 * @param {string} [props.mode='load'] - Animation mode: 'load' (Framer Motion) or 'scroll' (GSAP ScrollTrigger)
 * @param {string} [props.className] - Additional CSS classes
 * @returns {JSX.Element} SVG element with animated path and milestone dots
 */
export const MilestonePath = ({
  milestones = [],
  progress = 1,
  orientation = 'horizontal',
  mode = 'load',
  className
}) => {
  const svgRef = useRef(null);
  const pathRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const isHorizontal = orientation === 'horizontal';
  const width = isHorizontal ? milestones.length * 120 : 100;
  const height = isHorizontal ? 100 : milestones.length * 120;

  // Calculate dot positions
  const dotPositions = milestones.map((_, i) => ({
    x: isHorizontal ? (i + 1) * (width / (milestones.length + 1)) : width / 2,
    y: isHorizontal ? height / 2 : (i + 1) * (height / (milestones.length + 1))
  }));

  // Create SVG path connecting dots
  const pathD = dotPositions.reduce((d, pos, i) => {
    if (i === 0) return `M ${pos.x} ${pos.y}`;
    return `${d} L ${pos.x} ${pos.y}`;
  }, '');

  // Setup scroll-based animation
  useEffect(() => {
    if (mode === 'scroll' && pathRef.current && !prefersReducedMotion) {
      const pathElement = pathRef.current;
      const pathLength = pathElement.getTotalLength();

      gsap.set(pathElement, { strokeDasharray: pathLength, strokeDashoffset: pathLength });

      ScrollTrigger.create({
        trigger: svgRef.current,
        onUpdate: (self) => {
          gsap.set(pathElement, {
            strokeDashoffset: pathLength * (1 - self.getVelocity() / 300)
          });
        },
        onLeave: () => {
          gsap.to(pathElement, {
            strokeDashoffset: 0,
            duration: 0.5
          });
        }
      });

      return () => {
        ScrollTrigger.getAll().forEach(trigger => trigger.kill());
      };
    }
  }, [mode, prefersReducedMotion]);

  // Calculate which dots should be "active" based on progress
  const activeDots = Math.floor(progress * milestones.length);

  return (
    <svg
      ref={svgRef}
      width={width}
      height={height}
      className={className}
      style={{ overflow: 'visible' }}
      viewBox={`0 0 ${width} ${height}`}
    >
      {/* Path */}
      {mode === 'load' ? (
        <motion.path
          ref={pathRef}
          d={pathD}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          pathLength={prefersReducedMotion ? progress : 0}
          animate={{ pathLength: progress }}
          transition={{
            duration: prefersReducedMotion ? 0 : 1.5,
            ease: 'easeInOut'
          }}
        />
      ) : (
        <path
          ref={pathRef}
          d={pathD}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
      )}

      {/* Milestone Dots */}
      {dotPositions.map((pos, i) => {
        const isActive = i < activeDots;
        const isCurrent = i === activeDots;

        return (
          <g key={i}>
            {/* Glow effect for active dots */}
            {(isActive || isCurrent) && !prefersReducedMotion && (
              <motion.circle
                cx={pos.x}
                cy={pos.y}
                r={6}
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                opacity={0.3}
                initial={{ r: 6 }}
                animate={{
                  r: [6, 10, 6],
                  opacity: [0.3, 0.1, 0.3]
                }}
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                  ease: 'easeInOut'
                }}
              />
            )}

            {/* Main dot */}
            <motion.circle
              cx={pos.x}
              cy={pos.y}
              r={isActive ? 6 : isCurrent ? 5 : 4}
              fill="currentColor"
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{
                scale: isActive ? 1.2 : isCurrent ? 1.1 : 1,
                opacity: 1
              }}
              transition={{
                delay: prefersReducedMotion ? 0 : i * 0.1,
                duration: prefersReducedMotion ? 0 : 0.6
              }}
            />
          </g>
        );
      })}
    </svg>
  );
};

export default MilestonePath;
