import React, { useEffect, useState, useReducedMotion } from 'react';
import { Check, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

const STEPS = [
  { id: 'draft', label: 'Draft' },
  { id: 'submitted', label: 'Submitted' },
  { id: 'review', label: 'In review' },
  { id: 'live', label: 'Live' },
];

const StatusTimeline = ({ campaign }) => {
  if (!campaign) return null;
  
  const prefersReducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (!prefersReducedMotion) setMounted(true);
  }, [prefersReducedMotion]);

  // Map campaign status to timeline state
  const getTimelineState = () => {
    switch (campaign.status) {
      case 'draft':
        return { current: 'draft', done: [] };
      case 'submitted':
        return { current: 'submitted', done: ['draft'] };
      case 'under_review':
        return { current: 'review', done: ['draft', 'submitted'] };
      case 'approved':
      case 'completed':
      case 'paused':
        return { current: null, done: ['draft', 'submitted', 'review', 'live'] };
      case 'rejected':
        return { current: null, done: ['draft', 'submitted'], rejected: 'review' };
      default:
        return { current: null, done: [] };
    }
  };

  const { current, done, rejected } = getTimelineState();

  const formatDate = (date) => {
    if (!date) return null;
    return new Date(date).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const getDate = (step) => {
    switch (step) {
      case 'draft':
        return formatDate(campaign.createdAt);
      case 'submitted':
        return formatDate(campaign.submittedAt);
      case 'live':
        return formatDate(campaign.approvedAt);
      default:
        return null;
    }
  };

  return (
    <div className="mb-8">
      {/* Timeline */}
      <div className="flex gap-4 overflow-x-auto pb-6 -mx-4 px-4 sm:mx-0 sm:px-0 md:gap-6">
        {STEPS.map((step, idx) => {
          const isDone = done.includes(step.id);
          const isCurrent = current === step.id;
          const isRejected = rejected === step.id;
          const stepDate = getDate(step.id);

          return (
            <div key={step.id} className="flex flex-col items-center flex-shrink-0">
              {/* Node */}
              <div className="flex items-center gap-3 mb-2">
                {idx > 0 && (
                  <div className={`w-8 h-0.5 ${isDone || (isCurrent && done.includes(STEPS[idx - 1].id)) ? 'bg-primary-600' : 'border-t border-dashed border-gray-300'}`} />
                )}
                <motion.div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-semibold flex-shrink-0 ${
                    isDone ? 'bg-primary-600' : isCurrent ? 'bg-white border-2 border-primary-600' : isRejected ? 'bg-red-600' : 'bg-white border-2 border-gray-300'
                  }`}
                  animate={isCurrent && mounted ? { scale: [1, 1.1, 1] } : {}}
                  transition={{ duration: 1.5, delay: 0 }}
                >
                  {isDone ? (
                    <Check className="h-5 w-5" />
                  ) : isCurrent && !prefersReducedMotion ? (
                    <div className="animate-pulse h-2 w-2 bg-primary-600 rounded-full" />
                  ) : isRejected ? (
                    <AlertCircle className="h-5 w-5" />
                  ) : null}
                </motion.div>
              </div>

              {/* Label and date */}
              <p className={`text-xs font-semibold text-center ${isDone || isCurrent ? 'text-gray-900' : 'text-gray-500'}`}>
                {isRejected ? 'Needs changes' : step.label}
              </p>
              {stepDate && <p className="text-xs text-gray-500 mt-0.5">{stepDate}</p>}
            </div>
          );
        })}
      </div>

      {/* Admin feedback */}
      {campaign.status === 'rejected' && campaign.adminComments && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <p className="text-xs font-semibold text-amber-900 mb-1">Admin feedback</p>
          <p className="text-sm text-amber-800">{campaign.adminComments}</p>
        </div>
      )}
    </div>
  );
};

export default StatusTimeline;
