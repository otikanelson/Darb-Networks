import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Check, X } from 'lucide-react';

const STEPS = [
  { id: 'draft', label: 'Draft' },
  { id: 'submitted', label: 'Submitted' },
  { id: 'review', label: 'In review' },
  { id: 'live', label: 'Live' },
];

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : null;

// Map a campaign status to: which steps are done, which is current, which failed
const stateFor = (status) => {
  switch (status) {
    case 'draft':
      return { done: [], current: 'draft' };
    case 'submitted':
      return { done: ['draft'], current: 'submitted' };
    case 'under_review':
      return { done: ['draft', 'submitted'], current: 'review' };
    case 'approved':
    case 'completed':
    case 'paused':
      return { done: ['draft', 'submitted', 'review', 'live'], current: null };
    case 'rejected':
      return { done: ['draft', 'submitted'], current: null, failed: 'review' };
    default:
      return { done: [], current: null };
  }
};

/**
 * Campaign lifecycle as a path: Draft → Submitted → In review → Live.
 * Horizontal on ≥ sm, vertical on mobile. The current step pulses once.
 */
const StatusTimeline = ({ campaign }) => {
  const reduce = useReducedMotion();
  if (!campaign) return null;

  const { done, current, failed } = stateFor(campaign.status);
  const dates = {
    draft: fmtDate(campaign.createdAt),
    submitted: fmtDate(campaign.submittedAt),
    review: failed ? fmtDate(campaign.rejectedAt) : null,
    live: fmtDate(campaign.approvedAt),
  };

  return (
    <div className="mb-8 rounded-2xl border border-gray-100 bg-white p-5 sm:p-6">
      <ol className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-0">
        {STEPS.map((step, i) => {
          const isDone = done.includes(step.id);
          const isCurrent = current === step.id;
          const isFailed = failed === step.id;
          const isLast = i === STEPS.length - 1;
          // Connector to the next step is "travelled" if this step and the next are done
          const nextDone = !isLast && done.includes(STEPS[i + 1].id);
          const label = isFailed ? 'Needs changes' : step.label;

          return (
            <li key={step.id} className="relative flex items-center gap-3 sm:flex-1 sm:flex-col sm:items-center sm:gap-2 sm:text-center">
              {/* connector (desktop: to the right; mobile: below) */}
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={`absolute left-[15px] top-8 h-5 w-0.5 sm:left-[calc(50%+20px)] sm:top-4 sm:h-0.5 sm:w-[calc(100%-40px)] ${
                    nextDone ? 'bg-primary-500' : 'border-l-2 border-dashed border-gray-200 sm:border-l-0 sm:border-t-2'
                  }`}
                />
              )}

              {/* node */}
              <span className="relative flex h-8 w-8 flex-shrink-0 items-center justify-center">
                {isCurrent && !reduce && (
                  <motion.span
                    className="absolute inset-0 rounded-full bg-primary-300"
                    initial={{ scale: 1, opacity: 0.6 }}
                    animate={{ scale: 1.9, opacity: 0 }}
                    transition={{ duration: 1.1, ease: 'easeOut' }}
                  />
                )}
                <span
                  className={`relative flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                    isDone
                      ? 'bg-primary-600 text-white'
                      : isFailed
                      ? 'bg-red-600 text-white'
                      : isCurrent
                      ? 'border-2 border-primary-600 bg-white text-primary-700'
                      : 'border-2 border-gray-300 bg-white text-gray-400'
                  }`}
                >
                  {isDone ? <Check className="h-4 w-4" /> : isFailed ? <X className="h-4 w-4" /> : i + 1}
                </span>
              </span>

              {/* label + date */}
              <span>
                <span className={`block text-sm font-semibold ${isFailed ? 'text-red-700' : isDone || isCurrent ? 'text-gray-900' : 'text-gray-400'}`}>
                  {label}
                </span>
                {dates[step.id] && <span className="block text-xs text-gray-500">{dates[step.id]}</span>}
              </span>
            </li>
          );
        })}
      </ol>

      {campaign.status === 'rejected' && campaign.adminComments && (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="mb-1 text-sm font-semibold text-amber-900">Admin feedback</p>
          <p className="text-sm leading-relaxed text-amber-800">{campaign.adminComments}</p>
        </div>
      )}
    </div>
  );
};

export default StatusTimeline;