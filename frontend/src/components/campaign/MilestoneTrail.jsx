import { motion, useReducedMotion } from 'framer-motion';
import { Check } from 'lucide-react';

const fmt = (n) => {
  try {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(n || 0);
  } catch (e) {
    return `₦${Math.round(n || 0).toLocaleString()}`;
  }
};

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : null;

const STATUS = {
  completed: { label: 'Completed', pill: 'bg-primary-50 text-primary-700' },
  active: { label: 'In progress', pill: 'bg-blue-50 text-blue-700' },
  failed: { label: 'Missed', pill: 'bg-red-50 text-red-700' },
  pending: { label: 'Upcoming', pill: 'bg-gray-100 text-gray-600' },
};

const normalize = (m, i) => ({
  id: m.id ?? i,
  title: m.title || `Milestone ${i + 1}`,
  description: m.description || '',
  targetAmount: Number(m.targetAmount ?? m.target_amount ?? m.amount) || 0,
  targetDate: m.targetDate || m.target_date || null,
  completedAt: m.completedAt || m.completed_at || null,
  status: STATUS[m.status] ? m.status : 'pending',
});

/**
 * Milestones as a vertical "darb" (path): nodes connected by a rail that is solid
 * where the journey has been travelled and dashed where it hasn't.
 */
const MilestoneTrail = ({ milestones = [] }) => {
  const reduce = useReducedMotion();
  const items = milestones.map(normalize);
  const done = items.filter((m) => m.status === 'completed').length;

  if (!items.length) return null;

  return (
    <div>
      <p className="mb-6 text-sm text-gray-500">
        <span className="font-semibold text-gray-900">{done}</span> of {items.length} milestones completed
      </p>

      <ol>
        {items.map((m, i) => {
          const isLast = i === items.length - 1;
          const travelled = m.status === 'completed';
          const s = STATUS[m.status];

          return (
            <li key={m.id} className="relative flex gap-4 pb-8 last:pb-0">
              {/* rail */}
              {!isLast && (
                <div className="absolute left-[15px] top-8 bottom-0 w-0.5" aria-hidden="true">
                  <div className="h-full w-full border-l-2 border-dashed border-gray-200" />
                  {travelled && (
                    <motion.div
                      className="absolute inset-0 origin-top bg-primary-500"
                      initial={reduce ? false : { scaleY: 0 }}
                      whileInView={{ scaleY: 1 }}
                      viewport={{ once: true, amount: 0.6 }}
                      transition={{ duration: 0.5, delay: i * 0.15, ease: 'easeOut' }}
                    />
                  )}
                </div>
              )}

              {/* node */}
              <div className="relative z-10 flex h-8 w-8 flex-shrink-0 items-center justify-center">
                {m.status === 'active' && !reduce && (
                  <motion.span
                    className="absolute inset-0 rounded-full bg-primary-300"
                    initial={{ scale: 1, opacity: 0.6 }}
                    whileInView={{ scale: 1.8, opacity: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                  />
                )}
                <span
                  className={`relative flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                    m.status === 'completed'
                      ? 'bg-primary-600 text-white'
                      : m.status === 'active'
                      ? 'border-2 border-primary-600 bg-white text-primary-700'
                      : m.status === 'failed'
                      ? 'border-2 border-red-400 bg-white text-red-600'
                      : 'border-2 border-gray-300 bg-white text-gray-500'
                  }`}
                >
                  {m.status === 'completed' ? <Check className="h-4 w-4" /> : i + 1}
                </span>
              </div>

              {/* content */}
              <div className="min-w-0 flex-1 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-semibold text-gray-900">{m.title}</h4>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${s.pill}`}>{s.label}</span>
                </div>
                {m.description && <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{m.description}</p>}
                {(m.targetAmount > 0 || m.targetDate || m.completedAt) && (
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                    {m.targetAmount > 0 && <span>Target {fmt(m.targetAmount)}</span>}
                    {m.targetDate && <span>Due {fmtDate(m.targetDate)}</span>}
                    {m.completedAt && <span className="text-primary-700">Completed {fmtDate(m.completedAt)}</span>}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

export default MilestoneTrail;