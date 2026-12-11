import React, { useEffect, useState } from 'react';
import DarbLoader from '../components/DarbLoader';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { buildApiUrl } from '../config/apiUrl';
import ApiService from '../services/apiService';
import UnifiedNavbar from '../components/layout/Navbars';
import CampaignEditor from '../components/ui/CampaignEditor';
import { PageTransition } from '../animations/components/PageTransition';
import { AlertTriangle } from 'lucide-react';

const EditCampaign = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();

  const [initialData, setInitialData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated()) { navigate('/login'); return; }
    if (!user) return; // wait for the profile to load before deciding anything
    if (user.userType !== 'founder') { navigate('/dashboard'); return; }
    loadCampaign();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, user]);

  const loadCampaign = async () => {
    setLoading(true);
    setError('');
    try {
      // ApiService already unwraps { success, data } and returns the campaign itself.
      // Non-2xx responses throw, so anything we get here is a real campaign object.
      const campaign = await ApiService.get(buildApiUrl(`/campaigns/${id}`));

      if (!campaign || !campaign.id) {
        throw new Error('Campaign not found');
      }

      // Only draft and rejected campaigns can be edited
      if (!['draft', 'rejected'].includes(campaign.status)) {
        navigate('/dashboard');
        return;
      }

      // Ownership is enforced by the backend: GET only returns unapproved campaigns
      // to their founder (or an admin), and PUT checks founder_id again.
      setInitialData(campaign);
    } catch (e) {
      const status = e.response?.status;
      setError(
        status === 404
          ? "This campaign doesn't exist or you don't have access to it."
          : e.response?.data?.message || e.message || 'Failed to load campaign'
      );
    } finally {
      setLoading(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <DarbLoader size={40} variant="spinner" />
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4 px-6 text-center">
      <AlertTriangle className="h-12 w-12 text-red-400" />
      <p className="text-gray-700">{error}</p>
      <div className="flex gap-3">
        <button
          onClick={loadCampaign}
          className="px-5 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
        >
          Try again
        </button>
        <button
          onClick={() => navigate('/dashboard')}
          className="px-5 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
        >
          Back to My Campaigns
        </button>
      </div>
    </div>
  );

  return (
    <PageTransition>
      <UnifiedNavbar variant="dashboard" />
      <CampaignEditor mode="edit" initialData={initialData} campaignId={id} />
    </PageTransition>
  );
};

export default EditCampaign;