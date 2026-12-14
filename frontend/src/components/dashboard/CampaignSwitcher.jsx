import React from 'react';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import CampaignImage from '../ui/CampaignImage';
import StatusBadge from './StatusBadge';
import { fundingPercent } from '../../utils/funding';

const CampaignSwitcher = ({ campaigns, selectedId, onSelect, loading }) => {
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
        {[1, 2, 3].map((i) => (
          <div key={i} className="w-56 flex-shrink-0 h-40 bg-gray-200 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-hide">
      {campaigns.map((campaign) => (
        <motion.button
          key={campaign.id}
          onClick={() => onSelect(String(campaign.id))}
          className={`w-56 flex-shrink-0 rounded-xl border overflow-hidden text-left transition-all ${
            selectedId === String(campaign.id)
              ? 'border-gray-900 ring-1 ring-gray-900 shadow-md'
              : 'border-gray-200 hover:border-gray-400'
          } bg-white`}
          aria-pressed={selectedId === String(campaign.id)}
          whileHover={{ translateY: -2 }}
          whileTap={{ scale: 0.98 }}
        >
          <div className="aspect-video bg-gray-100">
            <CampaignImage
              campaign={campaign}
              hideTitle
              showStamp={false}
              className="w-full h-full"
              imgClassName="w-full h-full object-cover"
            />
          </div>
          <div className="p-3">
            <p className="text-sm font-semibold line-clamp-1 text-gray-900 mb-2">{campaign.title}</p>
            <div className="flex items-center justify-between gap-2">
              <StatusBadge status={campaign.status} />
              <div className="text-xs font-semibold text-gray-700">
                {campaign.status === 'draft' || campaign.status === 'rejected' ? (
                  // Readiness ring
                  <div className="flex items-center gap-1">
                    <svg className="h-6 w-6" viewBox="0 0 24 24">
                      <circle cx="12" cy="12" r="10" fill="none" stroke="#e5e7eb" strokeWidth="2" />
                      <circle
                        cx="12"
                        cy="12"
                        r="10"
                        fill="none"
                        stroke="#2563eb"
                        strokeWidth="2"
                        strokeDasharray={`${(campaign.readiness?.percent || 0) * 0.628} 62.8`}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span>{campaign.readiness?.percent || 0}%</span>
                  </div>
                ) : campaign.status === 'approved' ? (
                  // Funded percentage
                  <span>{fundingPercent(campaign.currentAmount, campaign.targetAmount)}% funded</span>
                ) : null}
              </div>
            </div>
          </div>
        </motion.button>
      ))}

      {/* New campaign button */}
      <motion.button
        onClick={() => navigate('/create-campaign')}
        className="w-56 flex-shrink-0 rounded-xl border-2 border-dashed border-gray-300 hover:border-gray-400 bg-white flex items-center justify-center transition-colors"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        <div className="flex flex-col items-center gap-2">
          <Plus className="h-6 w-6 text-gray-400" />
          <span className="text-sm font-medium text-gray-600">New campaign</span>
        </div>
      </motion.button>
    </div>
  );
};

export default CampaignSwitcher;