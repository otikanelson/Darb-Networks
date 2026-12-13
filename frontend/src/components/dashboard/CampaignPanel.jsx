import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit, Eye, Copy, AlertTriangle, LogOut, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { buildApiUrl } from '../../config/apiUrl';
import ApiService from '../../services/apiService';
import DeleteDraftModal from '../campaign/DeleteDraftModal';
import StatusTimeline from './StatusTimeline';
import ReadinessChecklist from './ReadinessChecklist';
import ReviewPanel from './ReviewPanel';
import PerformancePanel from './PerformancePanel';
import ConfirmDialog from './ConfirmDialog';
import StatusBadge from './StatusBadge';

const PanelSkeleton = () => (
  <div className="space-y-4">
    <div className="h-20 bg-gray-200 rounded-lg animate-pulse" />
    <div className="h-32 bg-gray-200 rounded-lg animate-pulse" />
  </div>
);

const CampaignPanel = ({ campaignId, onChanged }) => {
  const navigate = useNavigate();
  const [campaign, setCampaign] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showWithdrawDialog, setShowWithdrawDialog] = useState(false);

  useEffect(() => {
    if (!campaignId) return;
    loadCampaign();
  }, [campaignId]);

  const loadCampaign = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await ApiService.get(buildApiUrl(`/campaigns/${campaignId}`));
      
      if (!data) {
        throw new Error('Campaign not found');
      }
      
      setCampaign(data);

      // Load analytics if approved
      if (data.status === 'approved') {
        try {
          const analyticsData = await ApiService.get(buildApiUrl(`/campaigns/${campaignId}/analytics`));
          setAnalytics(analyticsData || {});
        } catch (err) {
          console.error('Analytics load failed:', err);
          setAnalytics({});
        }
      } else {
        setAnalytics(null);
      }
    } catch (err) {
      console.error('Campaign load error:', err);
      setError(err.message || 'Failed to load campaign');
      setCampaign(null);
      setAnalytics(null);
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    try {
      await ApiService.post(buildApiUrl(`/campaigns/${campaignId}/withdraw`), {});
      toast.success('Moved back to draft');
      // Refresh this panel too: the parent only reloads the campaign list, and this panel keeps
      // its own copy of the campaign, so it kept showing "Submitted" and the Withdraw button.
      await loadCampaign();
      onChanged?.();
    } catch (err) {
      throw new Error(err.response?.data?.message || 'Failed to withdraw');
    }
  };

  const handleCopyLink = () => {
    const link = `${window.location.origin}/campaign/${campaignId}`;
    navigator.clipboard.writeText(link);
    toast.success('Link copied');
  };

  if (loading) return <PanelSkeleton />;

  if (error) {
    return (
      <div className="bg-white rounded-lg border border-gray-100 p-6 text-center">
        <AlertTriangle className="h-8 w-8 text-red-500 mx-auto mb-2" />
        <p className="text-sm text-gray-600 mb-4">{error}</p>
        <button onClick={loadCampaign} className="text-sm font-medium text-primary-600 hover:text-primary-700">
          Try again
        </button>
      </div>
    );
  }

  if (!campaign) return null;

  return (
    <>
      {/* Title row & actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">{campaign.title}</h2>
          <StatusBadge status={campaign.status} />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => navigate(`/campaign/${campaignId}`)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border border-gray-200 bg-white hover:bg-gray-50"
          >
            <Eye className="h-4 w-4" />
            {campaign.status === 'approved' ? 'View page' : 'Preview'}
          </button>

          {campaign.status === 'approved' && (
            <button
              onClick={handleCopyLink}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border border-gray-200 bg-white hover:bg-gray-50"
            >
              <Copy className="h-4 w-4" />
              Copy link
            </button>
          )}

          {(campaign.status === 'draft' || campaign.status === 'rejected') && (
            <button
              onClick={() => navigate(`/edit-campaign/${campaignId}`)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg bg-gray-900 text-white hover:bg-gray-800"
            >
              <Edit className="h-4 w-4" />
              Edit
            </button>
          )}

          {(campaign.status === 'submitted' || campaign.status === 'under_review') && (
            <button
              onClick={() => setShowWithdrawDialog(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border border-gray-200 bg-white hover:bg-gray-50"
            >
              <LogOut className="h-4 w-4" />
              Withdraw
            </button>
          )}

          {(campaign.status === 'draft' || campaign.status === 'rejected') && (
            <button
              onClick={() => setShowDeleteModal(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-red-600 hover:text-red-700 ml-auto"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          )}
        </div>
      </div>

      {/* Timeline */}
      <StatusTimeline campaign={campaign} />

      {/* Status-specific body */}
      {campaign.status === 'draft' || campaign.status === 'rejected' ? (
        <ReadinessChecklist campaign={campaign} />
      ) : campaign.status === 'submitted' || campaign.status === 'under_review' ? (
        <ReviewPanel campaign={campaign} />
      ) : campaign.status === 'approved' || campaign.status === 'completed' || campaign.status === 'paused' ? (
        <PerformancePanel campaign={campaign} analytics={analytics} />
      ) : (
        <div className="bg-white rounded-lg border border-gray-100 p-6 text-center">
          <p className="text-sm text-gray-600">Status: {campaign.status}</p>
        </div>
      )}

      {/* Modals */}
      <DeleteDraftModal open={showDeleteModal} campaign={campaign} onClose={() => setShowDeleteModal(false)} onDeleted={onChanged} />

      <ConfirmDialog
        open={showWithdrawDialog}
        title="Withdraw from review?"
        body="It goes back to draft. You can edit it and resubmit anytime."
        confirmLabel="Withdraw"
        onConfirm={handleWithdraw}
        onClose={() => setShowWithdrawDialog(false)}
      />
    </>
  );
};

export default CampaignPanel;