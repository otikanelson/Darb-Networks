import React, { createContext, useContext, useMemo } from 'react';

/**
 * MotionContext - Provides motion layer configuration and browser capabilities
 * Tracks:
 * - CSS transform support
 * - GPU acceleration capability
 * - User's motion preferences (prefers-reduced-motion)
 * 
 * This context is separate from the layout transition management and focuses
 * on animation capabilities and user accessibility preferences
 */
const MotionContext = createContext();

/**
 * TransitionProvider - Motion Layer Provider Component
 * Wraps the app to provide motion configuration to all child components
 * 
 * @param {Object} props - Component props
 * @param {React.ReactNode} props.children - Child components
 * @returns {JSX.Element} Provider wrapped component tree
 */
export const TransitionProvider = ({ children }) => {
  // Detect browser capabilities and user preferences
  const browserCapabilities = useMemo(() => {
    // Check if we're in a browser environment
    const isClient = typeof window !== 'undefined';

    // Detect CSS transform support
    const supportsTransform = isClient ? 
      checkTransformSupport() : false;

    // Detect GPU acceleration support
    const supportsGPU = isClient ?
      checkGPUSupport() : false;

    // Check user's motion preferences for accessibility
    const prefersReducedMotion = isClient ? 
      window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;

    return {
      supportsTransform,
      supportsGPU,
      prefersReducedMotion,
      isClient,
    };
  }, []);

  return (
    <MotionContext.Provider value={browserCapabilities}>
      {children}
    </MotionContext.Provider>
  );
};

/**
 * useMotionContext - Hook to access motion layer configuration
 * 
 * @returns {Object} Browser capabilities and motion configuration
 * @throws {Error} If used outside of TransitionProvider
 */
export const useMotionContext = () => {
  const context = useContext(MotionContext);
  if (!context) {
    throw new Error('useMotionContext must be used within TransitionProvider');
  }
  return context;
};

/**
 * Helper function to detect CSS transform support
 * Most modern browsers support CSS transforms, but we check for edge cases
 * 
 * @returns {boolean} Whether CSS transforms are supported
 */
function checkTransformSupport() {
  const element = document.createElement('div');
  const prefixes = ['webkit', 'moz', 'ms', 'o', ''];
  
  for (let i = 0; i < prefixes.length; i++) {
    const prop = prefixes[i] === '' ? 
      'transform' : 
      `${prefixes[i]}Transform`;
    
    if (prop in element.style) {
      return true;
    }
  }
  
  return false;
}

/**
 * Helper function to detect GPU acceleration support
 * Checks for WebGL and hardware acceleration capabilities
 * 
 * @returns {boolean} Whether GPU acceleration is supported
 */
function checkGPUSupport() {
  try {
    // Try to create a WebGL context
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    
    if (gl) {
      return true;
    }
  } catch (e) {
    // GPU check failed, return false
  }
  
  return false;
}
