import React from 'react';

const STATUS_CONFIG = {
  draft: { label: 'Draft', bg: 'bg-gray-100 text-gray-700' },
  submitted: { label: 'Submitted', bg: 'bg-amber-100 text-amber-700' },
  under_review: { label: 'In review', bg: 'bg-amber-100 text-amber-700' },
  approved: { label: 'Live', bg: 'bg-primary-100 text-primary-700' },
  rejected: { label: 'Needs changes', bg: 'bg-red-100 text-red-700' },
  paused: { label: 'Paused', bg: 'bg-gray-100 text-gray-700' },
  completed: { label: 'Completed', bg: 'bg-primary-100 text-primary-700' },
  cancelled: { label: 'Cancelled', bg: 'bg-gray-100 text-gray-700' },
};

const StatusBadge = ({ status }) => {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.draft;
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${config.bg}`}>
      {config.label}
    </span>
  );
};

export default StatusBadge;
