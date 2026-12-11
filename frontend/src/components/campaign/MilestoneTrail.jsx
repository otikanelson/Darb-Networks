import React, { useEffect, useState, useReducedMotion } from 'react';
import { CheckCircle, Circle } from 'lucide-react';

/**
 * MilestoneTrail — Vertical timeline of campaign milestones
 * Props:
 *   - milestones: array of {id, title, description, amount, targetDate, status}
 *   - completed: number of completed milestones (for progress)
 */
const MilestoneTrail = ({ milestones = [], completed = 0 }) => {
  const prefersReducedMotion = useReducedMotion();
  const [animateOnce, setAnimateOnce] = useState(false);

  useEffect(() => {
    if (!animateOnce && !prefersReducedMotion) {
      setAnimateOnce(true);
    }
  }, [prefersReducedMotion, animateOnce]);

  if (!milestones || milestones.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <p className="text-sm">No milestones yet.</p>
      </div>
    );
  }

  const lineLength = milestones.length > 1 ? (milestones.length - 1) * 100 : 0;
  const drawnLineLength = animateOnce ? lineLength * (completed / Math.max(milestones.length, 1)) : 0;

  return (
    <div className="relative">
      {/* Vertical connecting line */}
      <div className="absolute left-6 top-10 bottom-0 w-0.5 bg-gray-200">
        {/* Drawn progress line (animates) */}
        {!prefersReducedMotion && (
          <div
            className="absolute left-0 top-0 w-full bg-primary-500 transition-all duration-700 ease-out"
            style={{ height: `${drawnLineLength}px` }}
          />
        )}
        {/* Static line for reduced motion */}
        {prefersReducedMotion && completed > 0 && (
          <div
            className="absolute left-0 top-0 w-full bg-primary-500"
            style={{ height: `${lineLength * (completed / Math.max(milestones.length, 1))}px` }}
          />
        )}
      </div>

      {/* Milestone nodes */}
      <div className="space-y-8">
        {milestones.map((milestone, idx) => {
          const isCompleted = idx < completed;
          const isCurrent = idx === completed;

          return (
            <div key={milestone.id || idx} className="relative pl-20">
              {/* Node circle */}
              <div className="absolute left-0 top-1 flex items-center justify-center">
                {isCompleted ? (
                  <div className="relative">
                    <CheckCircle className="h-14 w-14 text-primary-500 flex-shrink-0" />
                    {/* Pulsing background for completed milestone (subtle) */}
                    <div className="absolute inset-0 rounded-full border-2 border-primary-500 opacity-20" />
                  </div>
                ) : (
                  <div className={`relative h-14 w-14 rounded-full border-3 flex items-center justify-center flex-shrink-0 transition-all ${
                    isCurrent
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-300 bg-white'
                  }`}>
                    <Circle className={`h-6 w-6 ${isCurrent ? 'text-primary-500' : 'text-gray-300'}`} />
                  </div>
                )}
              </div>

              {/* Content card */}
              <div className={`rounded-lg p-4 transition-all ${
                isCompleted
                  ? 'bg-primary-50 border border-primary-100'
                  : isCurrent
                  ? 'bg-white border-2 border-primary-200 shadow-md'
                  : 'bg-gray-50 border border-gray-200'
              }`}>
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h4 className={`font-semibold text-sm ${
                    isCompleted ? 'text-primary-900' : isCurrent ? 'text-primary-700' : 'text-gray-700'
                  }`}>
                    {milestone.title}
                  </h4>
                  {isCompleted && (
                    <span className="text-xs font-semibold px-2 py-1 rounded bg-primary-100 text-primary-700">
                      Done
                    </span>
                  )}
                  {isCurrent && (
                    <span className="text-xs font-semibold px-2 py-1 rounded bg-blue-100 text-blue-700">
                      In Progress
                    </span>
                  )}
                </div>

                {milestone.description && (
                  <p className="text-xs text-gray-600 mb-2 line-clamp-2">
                    {milestone.description}
                  </p>
                )}

                <div className="flex items-center justify-between gap-2 text-xs text-gray-500">
                  {milestone.amount ? (
                    <span className="font-medium text-gray-700">
                      ₦{new Intl.NumberFormat('en-NG').format(milestone.amount)}
                    </span>
                  ) : null}
                  {milestone.targetDate && (
                    <span>
                      {new Date(milestone.targetDate).toLocaleDateString('en-NG', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MilestoneTrail;
