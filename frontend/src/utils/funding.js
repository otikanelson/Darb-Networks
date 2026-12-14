/**
 * Funding percentage for display.
 * Whole numbers normally, but small amounts keep one decimal so they
 * don't round to 0% (e.g. N70,000 of N25,000,000 shows as 0.3%).
 */
export const fundingPercent = (raised, target) => {
  const r = Number(raised) || 0;
  const t = Number(target) || 0;
  if (t <= 0 || r <= 0) return 0;
  const p = Math.min(100, (r / t) * 100);
  if (p < 1) return Math.max(0.1, Math.round(p * 10) / 10);
  return Math.round(p);
};

/** Bar width in %: once any money is in, always show a visible sliver. */
export const barWidth = (pct) => (pct > 0 ? Math.max(pct, 2) : 0);