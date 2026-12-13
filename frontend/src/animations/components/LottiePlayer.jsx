import React, { Component, Suspense, lazy, useEffect, useState } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

// lottie-react's default export is the <Lottie> component. It needs the animation JSON as
// `animationData`; it does NOT accept a `src` path. The old version passed `src`, which threw
// during render and took the whole page down (e.g. after submitting a campaign).
const Lottie = lazy(() => import('lottie-react'));

// Cache fetched animations so revisiting a page doesn't refetch the JSON
const cache = new Map();

/** Keeps a broken animation from crashing the page it sits on */
class AnimationBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.warn('Animation failed to render:', error?.message);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * LottiePlayer
 * @param {string} src            Path/URL to a Lottie JSON file (e.g. /animations/success-check.json)
 * @param {object} [animationData] Already-loaded JSON (skips the fetch)
 * @param {boolean} [loop=true]
 * @param {boolean} [autoplay=true] (autoPlay is accepted too)
 * @param {string} [className]
 * Renders an empty box (never an error) if the file is missing, invalid, or motion is reduced.
 */
export const LottiePlayer = ({ src, animationData, loop = true, autoplay, autoPlay, className }) => {
  const prefersReducedMotion = useReducedMotion();
  const [data, setData] = useState(animationData || (src && cache.get(src)) || null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (animationData || !src || cache.has(src)) return undefined;
    let alive = true;
    fetch(src)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        cache.set(src, json);
        if (alive) setData(json);
      })
      .catch((err) => {
        console.warn(`Could not load animation ${src}:`, err.message);
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [src, animationData]);

  const placeholder = <div className={className} aria-hidden="true" />;

  if (prefersReducedMotion || failed || !data) return placeholder;

  return (
    <AnimationBoundary fallback={placeholder}>
      <Suspense fallback={placeholder}>
        <Lottie
          animationData={data}
          loop={loop}
          autoplay={autoplay ?? autoPlay ?? true}
          className={className}
          aria-hidden="true"
        />
      </Suspense>
    </AnimationBoundary>
  );
};

export default LottiePlayer;