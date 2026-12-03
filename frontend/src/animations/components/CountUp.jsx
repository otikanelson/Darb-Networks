import { useCountUp } from '../hooks/useCountUp';
import { useReducedMotion } from '../hooks/useReducedMotion';

/**
 * CountUp Component
 * Animates numerical values from start to end value with customizable duration and formatting
 * 
 * @param {Object} props - Component props
 * @param {number} props.from - Starting value (default: 0)
 * @param {number} props.to - Target/ending value (default: 100)
 * @param {number} props.duration - Animation duration in seconds (default: 1)
 * @param {string} props.format - Format type: 'plain', 'currency' (₦), 'percent' (%) (default: 'plain')
 * @param {number} props.delay - Initial delay in seconds before animation starts (default: 0)
 * @param {number} props.threshold - Intersection observer threshold for animation trigger (default: 0.2)
 * @param {string} props.className - CSS class name for the wrapper element
 * @returns {JSX.Element} Styled span with animated value
 */
export const CountUp = ({
  from = 0,
  to = 100,
  duration = 1,
  format = 'plain',
  delay = 0,
  threshold = 0.2,
  className
}) => {
  const { displayValue, ref, inView } = useCountUp({ 
    from, 
    to, 
    duration, 
    format, 
    delay 
  });
  
  const prefersReducedMotion = useReducedMotion();

  // Calculate final formatted value
  const getFinalValue = () => {
    let finalValue = to;
    if (format === 'currency') {
      finalValue = `₦${Number(to).toLocaleString()}`;
    } else if (format === 'percent') {
      finalValue = `${to}%`;
    }
    return finalValue;
  };

  const finalValue = getFinalValue();

  return (
    <span ref={ref} className={className}>
      {prefersReducedMotion ? finalValue : (inView ? displayValue : from)}
    </span>
  );
};
