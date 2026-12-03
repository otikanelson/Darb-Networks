import { useState, useEffect } from 'react';
import { useInView } from './useInView';

export const useCountUp = ({ from = 0, to = 100, duration = 1, format = 'plain', delay = 0 } = {}) => {
  const { ref, inView } = useInView({ triggerOnce: true });
  const [displayValue, setDisplayValue] = useState(from);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!inView || started) return;

    setStarted(true);
    const startTime = Date.now() + delay * 1000;
    const durationMs = duration * 1000;
    
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      const current = from + (to - from) * progress;
      
      let formatted = Math.round(current);
      if (format === 'currency') formatted = `₦${formatted.toLocaleString()}`;
      else if (format === 'percent') formatted = `${formatted}%`;
      
      setDisplayValue(formatted);
      
      if (progress >= 1) clearInterval(interval);
    }, 16);

    return () => clearInterval(interval);
  }, [inView, started, from, to, duration, format, delay]);

  return { displayValue, ref, inView };
};
