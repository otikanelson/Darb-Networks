import React from 'react';
import { Check, Circle, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

const ReadinessChecklist = ({ campaign }) => {
  const navigate = useNavigate();
  const readiness = campaign.readiness || { percent: 0, checks: [] };
  const checks = readiness.checks || [];

  // Sort: not-done first, then done
  const sortedChecks = [...checks].sort((a, b) => (a.done ? 1 : -1));

  const handleFixClick = (section) => {
    if (section) {
      navigate(`/edit-campaign/${campaign.id}?section=${section}`);
    } else {
      navigate(`/edit-campaign/${campaign.id}`);
    }
  };

  return (
    <div className="bg-white rounded-lg border border-gray-100 p-6 mb-8">
      <div className="flex gap-8">
        {/* Left: Readiness ring */}
        <div className="flex flex-col items-center flex-shrink-0">
          <div className="relative w-24 h-24 mb-3">
            <svg className="w-full h-full" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="45" fill="none" stroke="#e5e7eb" strokeWidth="3" />
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke="#2563eb"
                strokeWidth="3"
                strokeDasharray={`${(readiness.percent || 0) * 2.826} 282.6`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-2xl font-bold text-gray-900">{readiness.percent || 0}%</span>
            </div>
          </div>
          <p className="text-xs font-medium text-gray-600 text-center">ready</p>
        </div>

        {/* Right: Checks list */}
        <div className="flex-1 min-w-0">
          <div className="space-y-3">
            {sortedChecks.length > 0 ? (
              sortedChecks.map((check, idx) => (
                <motion.div
                  key={check.key || idx}
                  className="flex items-center gap-3 text-sm"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  {check.done ? (
                    <Check className="h-5 w-5 text-primary-600 flex-shrink-0" />
                  ) : (
                    <Circle className="h-5 w-5 text-gray-300 flex-shrink-0" />
                  )}
                  <span className={check.done ? 'text-gray-600 line-through' : 'text-gray-900 font-medium'}>
                    {check.label}
                  </span>
                  {check.weight === 2 && !check.done && (
                    <span className="text-xs font-semibold px-2 py-0.5 bg-red-100 text-red-700 rounded ml-auto flex-shrink-0">
                      High impact
                    </span>
                  )}
                  {!check.done && (
                    <button
                      onClick={() => handleFixClick(check.section)}
                      className="text-primary-600 hover:text-primary-700 font-medium text-xs ml-auto flex-shrink-0 flex items-center gap-1"
                    >
                      Fix <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                </motion.div>
              ))
            ) : (
              <p className="text-sm text-gray-500">Loading checks...</p>
            )}
          </div>

          {/* Footer button */}
          <div className="mt-6 pt-4 border-t border-gray-100">
            {readiness.percent === 100 ? (
              <p className="text-sm text-primary-700 font-medium">✓ Everything's in place. Submit it for review from the editor.</p>
            ) : (
              <button
                onClick={() => navigate(`/edit-campaign/${campaign.id}`)}
                className="text-sm font-medium text-primary-600 hover:text-primary-700 flex items-center gap-2"
              >
                Continue editing <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReadinessChecklist;
