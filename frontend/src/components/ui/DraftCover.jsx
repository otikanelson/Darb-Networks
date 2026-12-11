import React, { useState, useEffect, useId, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useReducedMotion } from 'framer-motion';
import { getCampaignReadiness } from '../../utils/campaignReadiness';

/**
 * Seeded PRNG for deterministic path generation
 * Based on mulberry32
 */
const mulberry32 = (a) => {
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/**
 * Generate deterministic color palette from category
 * Returns { paperBg, gridStroke, pathStroke }
 */
const getPaletteFromCategory = (category) => {
  const palettes = [
    // Brand primary
    { paperBg: '#f0fdf4', gridStroke: '#d1fae5', pathStroke: '#10b981' },
    // Teal
    { paperBg: '#f0fdfa', gridStroke: '#ccfbf1', pathStroke: '#14b8a6' },
    // Sky
    { paperBg: '#f0f9ff', gridStroke: '#cffafe', pathStroke: '#0ea5e9' },
    // Sand
    { paperBg: '#fefdf8', gridStroke: '#fef3c7', pathStroke: '#d97706' },
    // Slate
    { paperBg: '#f8fafc', gridStroke: '#e2e8f0', pathStroke: '#475569' },
    // Violet
    { paperBg: '#faf5ff', gridStroke: '#ede9fe', pathStroke: '#a78bfa' },
  ];

  // Simple hash of category name to palette index
  let hash = 0;
  for (let i = 0; i < category.length; i++) {
    hash = ((hash << 5) - hash) + category.charCodeAt(i);
    hash = hash & hash; // Convert to 32bit integer
  }
  const idx = Math.abs(hash) % palettes.length;
  return palettes[idx];
};

/**
 * Generate smooth cubic Bezier path from seeded PRNG
 */
const generatePath = (seed) => {
  const rng = mulberry32(seed);
  const startX = 40;
  const endX = 560;
  const minY = 120;
  const maxY = 300;

  // Generate 3 waypoints
  const waypoints = Array(3)
    .fill(null)
    .map(() => ({
      x: startX + (endX - startX) * rng(),
      y: minY + (maxY - minY) * rng(),
    }));

  // Cubic Bezier path: start → waypoint1 → waypoint2 → waypoint3 → end
  const path = `M ${startX} 200 C ${waypoints[0].x} ${waypoints[0].y}, ${waypoints[1].x} ${waypoints[1].y}, ${waypoints[2].x} ${waypoints[2].y} C ${endX * 0.95} ${minY + (maxY - minY) * 0.3}, ${endX * 0.98} ${maxY}, ${endX} 200`;

  return path;
};

/**
 * DraftCover component
 * Renders a blueprint-style cover with a progress path
 */
const DraftCover = ({
  campaign,
  percent,
  variant = 'card',
  showStamp,
  className = '',
}) => {
  const instanceId = useId();
  const shouldReduceMotion = useReducedMotion();
  
  // Compute readiness if percent not provided
  const displayPercent = useMemo(() => {
    if (percent !== undefined) return percent;
    if (!campaign) return 0;
    const { percent: computed } = getCampaignReadiness(campaign);
    return computed;
  }, [campaign, percent]);

  // Determine if we show stamp (draft badge + percent chip)
  const isShowStamp = useMemo(() => {
    if (showStamp !== undefined) return showStamp;
    if (!campaign) return false;
    return campaign.status === 'draft' || campaign.status === 'rejected';
  }, [campaign, showStamp]);

  // Get deterministic palette from category
  const palette = useMemo(() => {
    const cat = campaign?.category || 'default';
    return getPaletteFromCategory(cat);
  }, [campaign?.category]);

  // Generate deterministic path from campaign ID
  const path = useMemo(() => {
    const seed = campaign?.id ? parseInt(campaign.id.slice(0, 8), 16) : 12345;
    return generatePath(seed);
  }, [campaign?.id]);

  // Unique IDs for SVG patterns in this instance
  const patternId = `grid-pattern-${instanceId}`;
  const pathLengthRef = React.useRef(100);

  const isHero = variant === 'hero';
  const shouldAnimate = isHero && !shouldReduceMotion;
  const statusLabel = campaign?.status === 'rejected' ? 'NEEDS CHANGES' : 'DRAFT';

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${className}`}
      style={{ backgroundColor: palette.paperBg }}
      role="img"
      aria-label={`${campaign?.title || 'Draft'} — ${
        isShowStamp ? 'draft cover' : 'cover'
      }, ${displayPercent}% ready`}
    >
      {/* SVG Blueprint */}
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 600 400"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern
            id={patternId}
            x="0"
            y="0"
            width="20"
            height="20"
            patternUnits="userSpaceOnUse"
          >
            {/* Minor grid lines */}
            <line
              x1="0"
              y1="0"
              x2="20"
              y2="0"
              stroke={palette.gridStroke}
              strokeWidth="0.5"
              opacity="0.08"
            />
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="20"
              stroke={palette.gridStroke}
              strokeWidth="0.5"
              opacity="0.08"
            />
          </pattern>
          <pattern
            id={`grid-major-${instanceId}`}
            x="0"
            y="0"
            width="100"
            height="100"
            patternUnits="userSpaceOnUse"
          >
            {/* Major grid lines */}
            <line
              x1="0"
              y1="0"
              x2="100"
              y2="0"
              stroke={palette.gridStroke}
              strokeWidth="1"
              opacity="0.15"
            />
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="100"
              stroke={palette.gridStroke}
              strokeWidth="1"
              opacity="0.15"
            />
          </pattern>
        </defs>

        {/* Background */}
        <rect width="600" height="400" fill={palette.paperBg} />

        {/* Minor grid */}
        <rect width="600" height="400" fill={`url(#${patternId})`} />

        {/* Major grid */}
        <rect
          width="600"
          height="400"
          fill={`url(#grid-major-${instanceId})`}
        />

        {/* Dashed full path (background) */}
        <path
          d={path}
          fill="none"
          stroke={palette.pathStroke}
          strokeWidth="4"
          strokeDasharray="2 10"
          opacity="0.4"
          strokeLinecap="round"
        />

        {/* Solid progress path (animated) */}
        {shouldAnimate ? (
          <motion.path
            d={path}
            fill="none"
            stroke={palette.pathStroke}
            strokeWidth="4"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={`${displayPercent} 100`}
            initial={{ strokeDasharray: '0 100' }}
            animate={{ strokeDasharray: `${displayPercent} 100` }}
            transition={{ duration: 1, ease: 'easeOut' }}
          />
        ) : (
          <path
            d={path}
            fill="none"
            stroke={palette.pathStroke}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={`${displayPercent} 100`}
            pathLength={100}
          />
        )}

        {/* Start circle (filled) */}
        <circle cx="40" cy="200" r="7" fill={palette.pathStroke} />

        {/* End circle (hollow, filled if 100%) */}
        <circle
          cx="560"
          cy="200"
          r="9"
          fill={displayPercent === 100 ? palette.pathStroke : 'none'}
          stroke={palette.pathStroke}
          strokeWidth="2"
        />
      </svg>

      {/* Title overlay */}
      <div className="absolute inset-0 flex flex-col justify-end p-4 sm:p-6">
        <h3
          className={`font-bold text-gray-900 leading-tight line-clamp-2 ${
            isHero ? 'text-2xl sm:text-3xl' : 'text-base'
          }`}
        >
          {campaign?.title || '(Untitled)'}
        </h3>
      </div>

      {/* Stamp (top-right: DRAFT label) */}
      {isShowStamp && (
        <div className="absolute top-4 right-4">
          <div
            className="font-mono text-xs font-semibold uppercase tracking-widest text-center px-3 py-1.5 border border-current opacity-60 transform -rotate-6"
            style={{ color: palette.pathStroke }}
          >
            {statusLabel}
          </div>
        </div>
      )}

      {/* Percent chip (top-left) */}
      {isShowStamp && (
        <div className="absolute top-4 left-4">
          <div
            className="font-semibold text-xs px-2.5 py-1 rounded-full text-white"
            style={{ backgroundColor: palette.pathStroke }}
          >
            {displayPercent}% ready
          </div>
        </div>
      )}
    </div>
  );
};

export default DraftCover;
