import { lazy, Suspense, useState } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

const DotLottie = lazy(() =>
  import('lottie-react')
    .then((m) => ({
      default: m.DotLottieReactor || m.default,
    }))
    .catch(() => null)
);

/**
 * LottiePlayer Component
 * Renders Lottie animations with accessibility and performance considerations
 *
 * @component
 * @param {Object} props - Component props
 * @param {string} props.src - Path or URL to the Lottie JSON file
 * @param {boolean} [props.loop=true] - Whether the animation should loop
 * @param {boolean} [props.autoplay=true] - Whether the animation should autoplay
 * @param {number} [props.speed=1] - Playback speed multiplier
 * @param {string} [props.className] - CSS classes to apply to the container
 * @returns {React.ReactElement} The rendered Lottie player component
 */
export const LottiePlayer = ({
  src,
  loop = true,
  autoplay = true,
  speed = 1,
  className,
}) => {
  const [error, setError] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  // Show static placeholder if user prefers reduced motion
  if (prefersReducedMotion) {
    return (
      <div
        className={className}
        style={{
          background: '#f0f0f0',
          display: 'inline-block',
        }}
        aria-label="Animation disabled: prefers reduced motion"
      />
    );
  }

  // Show error state if animation failed to load
  if (error) {
    return (
      <div
        className={className}
        style={{
          background: '#ffe0e0',
          display: 'inline-block',
          border: '1px solid #ffcccc',
        }}
        aria-label="Animation failed to load"
      />
    );
  }

  return (
    <Suspense
      fallback={
        <div
          className={className}
          style={{
            background: '#f0f0f0',
            display: 'inline-block',
          }}
          aria-label="Loading animation"
        />
      }
    >
      <div
        onError={() => setError(true)}
        style={{ display: 'inline-block' }}
      >
        <DotLottie
          src={src}
          loop={loop}
          autoplay={autoplay}
          speed={speed}
          className={className}
        />
      </div>
    </Suspense>
  );
};

export default LottiePlayer;
