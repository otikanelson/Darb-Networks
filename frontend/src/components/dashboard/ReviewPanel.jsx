import React from 'react';

const ReviewPanel = ({ campaign }) => {
  if (!campaign) return null;
  
  const submittedDate = campaign.submittedAt
    ? new Date(campaign.submittedAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'recently';

  return (
    <div className="bg-white rounded-lg border border-gray-100 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-2">Under review</h3>
      <p className="text-sm text-gray-600 mb-4">
        Submitted {submittedDate}. An admin will review it, and the result will appear here.
      </p>
      <p className="text-sm text-gray-600">
        Need to change something? Withdraw it back to draft, edit, and resubmit.
      </p>
    </div>
  );
};

export default ReviewPanel;
