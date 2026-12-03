/**
 * GPU Acceleration Utilities
 * Optimizes animations by leveraging GPU acceleration when available
 * Only animates GPU-friendly properties: transform, opacity, strokeDashoffset
 */

import { useEffect } from 'react';

/**
 * Detects if the device supports GPU acceleration
 * @returns {boolean} True if GPU acceleration is likely supported
 */
export const shouldUseGPU = () => {
  if (typeof window === 'undefined') {
    return false;
  }

  // Check for GPU support via CSS support detection
  const element = document.createElement('div');
  const style = element.style;

  // Test for will-change support and other GPU-friendly properties
  const hasWillChange = style.willChange !== undefined;
  const hasTransform3d = CSS.supports('transform', 'translate3d(0, 0, 0)');

  return hasWillChange && hasTransform3d;
};

/**
 * React hook that applies GPU acceleration to a ref element
 * Applies will-change CSS on mount, removes on unmount
 * Should only be used with GPU-friendly properties: transform, opacity, strokeDashoffset
 * @param {React.RefObject} ref - Ref to the element to accelerate
 * @param {string} properties - CSS property names to apply will-change to (comma-separated)
 * @example
 * const ref = useRef(null);
 * useGPUAcceleration(ref, 'transform, opacity');
 */
export const useGPUAcceleration = (ref, properties = 'transform, opacity') => {
  useEffect(() => {
    if (!ref.current || !shouldUseGPU()) {
      return;
    }

    // Apply will-change for GPU acceleration
    ref.current.style.willChange = properties;

    // Cleanup: remove will-change on unmount
    return () => {
      if (ref.current) {
        ref.current.style.willChange = 'auto';
      }
    };
  }, [ref, properties]);
};
