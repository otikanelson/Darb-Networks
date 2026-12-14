import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { buildApiUrl, buildImageUrl } from '../config/apiUrl';
import ApiService from '../services/apiService';
import DOMPurify from 'dompurify';
import {
  Users,
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  Star,
  Eye,
  DollarSign,
  TrendingUp,
  Filter,
  Search,
  AlertCircle,
} from "lucide-react";
import UnifiedNavbar from "../components/layout/Navbars";
import CampaignImage from "../components/ui/CampaignImage";

const AdminDashboard = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Check admin access
  useEffect(() => {
    console.log("🔐 Checking admin access:", {
      user,
      isAuthenticated: isAuthenticated(),
    });
    // Same rule as the route guard (Firebase admin flag). This used to check userType and send
    // people to /dashboard, which could disagree with the guard and bounce between pages.
    if (!isAuthenticated() || !user?.isAdmin) {
      navigate("/", { replace: true });
      return;
    }
  }, [isAuthenticated, user, navigate]);

  const [stats, setStats] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [campaignsLoading, setCampaignsLoading] = useState(false);
  const [usersLoading, setUsersLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState("submitted");
  const [userTypeFilter, setUserTypeFilter] = useState("investor");
  const [searchTerm, setSearchTerm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [activeTab, setActiveTab] = useState("campaigns");

  // Load dashboard stats
  useEffect(() => {
    fetchDashboardStats();
  }, []);

  // Load campaigns when filter changes
  useEffect(() => {
    fetchCampaigns();
  }, [statusFilter, searchTerm]);

  // Load users when filter changes
  useEffect(() => {
    if (activeTab === "users") {
      fetchUsers();
    }
  }, [userTypeFilter, activeTab]);

  const fetchDashboardStats = async () => {
    try {
      console.log("📊 Fetching dashboard stats...");

      const result = await ApiService.get(buildApiUrl('/admin/dashboard-stats'));
      console.log("📊 Stats data:", result);
      setStats(result.data || result);
    } catch (error) {
      console.error("❌ Stats fetch failed:", error);
      setError(error.response?.data?.message || `Failed to load stats`);
    } finally {
      setLoading(false);
    }
  };

  const fetchCampaigns = async () => {
    try {
      setCampaignsLoading(true);
      setError(""); // Clear previous errors

      console.log("📋 Fetching campaigns with filter:", statusFilter);

      const params = new URLSearchParams({
        status: statusFilter,
        ...(searchTerm && { search: searchTerm }),
      });

      const url = `${buildApiUrl('/admin/campaigns')}?${params}`;
      console.log("📋 Requesting URL:", url);

      const result = await ApiService.get(url);
      console.log("📋 Campaigns data:", result);

      if (result.success && result.data) {
        setCampaigns(result.data);
        console.log(`✅ Loaded ${result.data.length} campaigns`);
      } else if (Array.isArray(result)) {
        setCampaigns(result);
        console.log(`✅ Loaded ${result.length} campaigns`);
      } else {
        console.warn("⚠️ Unexpected response format:", result);
        setCampaigns([]);
      }
    } catch (error) {
      console.error("❌ Error fetching campaigns:", error);
      const status = error.response?.status;
      setError(`Couldn't load campaigns${status ? ` (${status})` : ''}: ${error.response?.data?.message || error.message}`);
      setCampaigns([]);
    } finally {
      setCampaignsLoading(false);
    }
  };

  const handleApproveCampaign = async (
    campaignId,
    comments = "",
    isFeatured = false
  ) => {
    try {
      console.log(`✅ Approving campaign ${campaignId}`);
      // ApiService throws on non-2xx and returns only `data`, so reaching the next line means success
      await ApiService.put(
        buildApiUrl(`/admin/campaigns/${campaignId}/approve`),
        { comments, isFeatured }
      );

      setSuccess("Campaign approved successfully");
      fetchCampaigns();
      fetchDashboardStats();
      setTimeout(() => setSuccess(""), 3000);
    } catch (error) {
      console.error("❌ Error approving campaign:", error);
      setError(error.response?.data?.message || "Failed to approve campaign");
    }
  };

  const handleRejectCampaign = async (campaignId, comments) => {
    if (!comments.trim()) {
      setError("Rejection reason is required");
      return;
    }

    try {
      console.log(`❌ Rejecting campaign ${campaignId}`);
      // ApiService throws on non-2xx and returns only `data`, so reaching the next line means success
      await ApiService.put(
        buildApiUrl(`/admin/campaigns/${campaignId}/reject`),
        { comments }
      );

      setSuccess("Campaign rejected successfully");
      fetchCampaigns();
      fetchDashboardStats();
      setTimeout(() => setSuccess(""), 3000);
    } catch (error) {
      console.error("❌ Error rejecting campaign:", error);
      setError(error.response?.data?.message || "Failed to reject campaign");
    }
  };

  const fetchUsers = async () => {
    try {
      setUsersLoading(true);
      setError("");

      const params = new URLSearchParams({
        userType: userTypeFilter,
      });

      const result = await ApiService.get(
        `${buildApiUrl('/admin/users')}?${params}`
      );

      if (result.success && result.data) {
        setUsers(result.data);
      } else if (Array.isArray(result)) {
        setUsers(result);
      } else {
        setUsers([]);
      }
    } catch (error) {
      console.error("❌ Error fetching users:", error);
      const status = error.response?.status;
      setError(`Couldn't load users${status ? ` (${status})` : ''}: ${error.response?.data?.message || error.message}`);
      setUsers([]);
    } finally {
      setUsersLoading(false);
    }
  };

  const handleVerifyInvestor = async (userId, isVerified) => {
    try {
      const result = await ApiService.put(
        buildApiUrl(`/admin/users/${userId}/verify`),
        { isVerified }
      );

      if (result.success) {
        setSuccess(
          `Investor ${isVerified ? "verified" : "unverified"} successfully`
        );
        fetchUsers();
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(result.message || "Failed to update verification status");
      }
    } catch (error) {
      console.error("❌ Error updating verification:", error);
      setError(error.response?.data?.message || "Failed to update verification");
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "draft":
        return "bg-gray-100 text-gray-800";
      case "submitted":
        return "bg-yellow-100 text-yellow-800";
      case "approved":
        return "bg-primary-100 text-primary-800";
      case "rejected":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "submitted":
        return <Clock className="h-4 w-4" />;
      case "approved":
        return <CheckCircle className="h-4 w-4" />;
      case "rejected":
        return <XCircle className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  // Add debug info section for development
  const renderDebugInfo = () => {
    if (process.env.NODE_ENV !== "development") return null;

    return (
      <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h3 className="font-bold text-blue-800 mb-2">🔧 Debug Info</h3>
        <div className="text-sm text-blue-700 space-y-1">
          <div>User Type: {user?.userType}</div>
          <div>Is Authenticated: {isAuthenticated() ? "Yes" : "No"}</div>
          <div>Status Filter: {statusFilter}</div>
          <div>Campaigns Count: {campaigns.length}</div>
          <div>Loading: {campaignsLoading ? "Yes" : "No"}</div>
          <div>Error: {error || "None"}</div>
        </div>
      </div>
    );
  };

  if (!isAuthenticated() || user?.userType !== "admin") {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <UnifiedNavbar variant="admin" />

      {/* Hero banner */}
      <div className="relative overflow-hidden bg-gray-900 h-40 md:h-52">
        <img src="/assets/featured-bg.png" alt="" className="absolute inset-0 w-full h-full object-cover opacity-10" />
        <div className="absolute inset-0 bg-gradient-to-r from-gray-900 via-gray-900/85 to-primary-900/60" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 h-full flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-white">Admin Dashboard</h1>
            <p className="text-gray-400 text-xs md:text-sm mt-1">Manage campaigns and platform activity</p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Debug Info (only in development)
        {renderDebugInfo()} */}

        {/* Messages */}
        {success && (
          <div className="mb-6 p-4 bg-primary-50 border border-primary-200 rounded-lg flex items-center text-primary-700">
            <CheckCircle className="h-5 w-5 mr-2" />
            {success}
          </div>
        )}

        {/* Errors were commented out, so failed loads looked like "nothing here". Show them. */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center text-red-700">
            <AlertCircle className="h-5 w-5 mr-2 flex-shrink-0" />
            <span className="text-sm">{error}</span>
            <button 
              onClick={() => setError('')}
              className="ml-auto text-red-500 hover:text-red-700"
              aria-label="Dismiss"
            >
              ✕
            </button>
          </div>
        )}

        {/* Stats Cards */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="bg-white p-6 rounded-lg shadow-sm border animate-pulse"
              >
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        ) : (
          stats && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      Pending Review
                    </p>
                    <p className="text-2xl font-bold text-yellow-600">
                      {stats.statusCounts?.submitted || 0}
                    </p>
                  </div>
                  <Clock className="h-8 w-8 text-yellow-600" />
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      Approved
                    </p>
                    <p className="text-2xl font-bold text-primary-600">
                      {stats.statusCounts?.approved || 0}
                    </p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-primary-600" />
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      Total Users
                    </p>
                    <p className="text-2xl font-bold text-blue-600">
                      {(stats.userCounts?.founder || 0) +
                        (stats.userCounts?.investor || 0)}
                    </p>
                  </div>
                  <Users className="h-8 w-8 text-blue-600" />
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      Total Target
                    </p>
                    <p className="text-2xl font-bold text-purple-600">
                      {formatCurrency(stats.fundingStats?.total_target || 0)}
                    </p>
                  </div>
                  <DollarSign className="h-8 w-8 text-purple-600" />
                </div>
              </div>
            </div>
          )
        )}

        {/* Tabs */}
        <div className="flex gap-4 mb-6 border-b border-gray-200">
          <button
            onClick={() => setActiveTab("campaigns")}
            className={`px-4 py-3 font-medium transition-colors ${
              activeTab === "campaigns"
                ? "text-primary-600 border-b-2 border-primary-600"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Campaigns
          </button>
          <button
            onClick={() => setActiveTab("users")}
            className={`px-4 py-3 font-medium transition-colors ${
              activeTab === "users"
                ? "text-primary-600 border-b-2 border-primary-600"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Users
          </button>
        </div>

        {/* Campaign Management */}
        {activeTab === "campaigns" && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <h2 className="text-xl font-semibold text-gray-900">
                Campaign Management
              </h2>

              <div className="flex flex-col sm:flex-row gap-4">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search campaigns..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                {/* Status Filter */}
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    console.log("🔄 Changing filter to:", e.target.value);
                    setStatusFilter(e.target.value);
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="all">All Status</option>
                  <option value="submitted">Pending Review</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="draft">Drafts</option>
                </select>

                {/* Refresh Button */}
                <button
                  onClick={() => {
                    console.log("🔄 Manual refresh triggered");
                    fetchCampaigns();
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Refresh
                </button>
              </div>
            </div>
          </div>

          {/* Campaign List */}
          <div className="p-6">
            {campaignsLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className="border border-gray-200 rounded-lg p-4 animate-pulse"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                      </div>
                      <div className="h-8 bg-gray-200 rounded w-20"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : campaigns.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">
                  No campaigns found
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  {statusFilter === "submitted"
                    ? "No campaigns pending review"
                    : statusFilter === "all"
                    ? "No campaigns exist yet"
                    : `No campaigns with ${statusFilter} status`}
                </p>
                <div className="mt-4 text-xs text-gray-400">
                  Current filter: {statusFilter} | Campaigns loaded:{" "}
                  {campaigns.length}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {campaigns.map((campaign) => (
                  <CampaignReviewCard
                    key={campaign.id}
                    campaign={campaign}
                    onApprove={handleApproveCampaign}
                    onReject={handleRejectCampaign}
                    formatCurrency={formatCurrency}
                    getStatusColor={getStatusColor}
                    getStatusIcon={getStatusIcon}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
        )}

        {/* Users Management */}
        {activeTab === "users" && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <h2 className="text-xl font-semibold text-gray-900">
                User Management
              </h2>

              <div className="flex flex-col sm:flex-row gap-4">
                {/* User Type Filter */}
                <select
                  value={userTypeFilter}
                  onChange={(e) => setUserTypeFilter(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="all">All Users</option>
                  <option value="founder">Founders</option>
                  <option value="investor">Investors</option>
                </select>

                {/* Refresh Button */}
                <button
                  onClick={fetchUsers}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Refresh
                </button>
              </div>
            </div>
          </div>

          {/* Users List */}
          <div className="p-6">
            {usersLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className="border border-gray-200 rounded-lg p-4 animate-pulse"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                      </div>
                      <div className="h-8 bg-gray-200 rounded w-20"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : users.length === 0 ? (
              <div className="text-center py-12">
                <Users className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">
                  No users found
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  No users match the current filter
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {users.map((u) => (
                  <div key={u.id} className="border border-gray-200 rounded-lg p-6">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900">
                            {u.fullName}
                          </h3>
                          <span className="text-sm font-medium px-2.5 py-0.5 bg-blue-100 text-blue-800 rounded">
                            {u.userType}
                          </span>
                          {u.userType === 'investor' && u.isVerified && (
                            <span className="text-sm font-medium px-2.5 py-0.5 bg-green-100 text-green-800 rounded flex items-center gap-1">
                              <CheckCircle className="h-3 w-3" />
                              Verified
                            </span>
                          )}
                        </div>

                        <div className="text-sm text-gray-600 space-y-1">
                          <p><span className="font-medium">Email:</span> {u.email}</p>
                          <p><span className="font-medium">Phone:</span> {u.phoneNumber || '—'}</p>
                          {u.companyName && (
                            <p><span className="font-medium">Company:</span> {u.companyName}</p>
                          )}
                          {u.userType === 'investor' && u.investorType && (
                            <p><span className="font-medium">Investor Type:</span> {u.investorType}</p>
                          )}
                          {u.userType === 'investor' && u.organizationName && (
                            <p><span className="font-medium">Organization:</span> {u.organizationName}</p>
                          )}
                          {u.userType === 'investor' && u.linkedinUrl && (
                            <p>
                              <span className="font-medium">LinkedIn:</span>{' '}
                              <a href={u.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline">
                                View Profile
                              </a>
                            </p>
                          )}
                          <p className="text-gray-500">Joined: {new Date(u.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>

                      {u.userType === 'investor' && (
                        <button
                          onClick={() => handleVerifyInvestor(u.id, !u.isVerified)}
                          className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                            u.isVerified
                              ? 'bg-red-100 text-red-700 hover:bg-red-200'
                              : 'bg-green-100 text-green-700 hover:bg-green-200'
                          }`}
                        >
                          {u.isVerified ? 'Unverify' : 'Verify'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        )}
      </div>
    </div>
  );
};

// Campaign Review Card Component - keeping the same as before
const CampaignReviewCard = ({
  campaign,
  onApprove,
  onReject,
  formatCurrency,
  getStatusColor,
  getStatusIcon,
}) => {
  const [showDetails, setShowDetails] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [approveLoading, setApproveLoading] = useState(false);
  const [rejectLoading, setRejectLoading] = useState(false);

  const handleApprove = async (isFeatured = false) => {
    setApproveLoading(true);
    await onApprove(campaign.id, "", isFeatured);
    setApproveLoading(false);
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) return;

    setRejectLoading(true);
    await onReject(campaign.id, rejectReason);
    setRejectLoading(false);
    setShowRejectModal(false);
    setRejectReason("");
  };

  return (
    <>
      <div className="border border-gray-200 rounded-lg p-6 hover:border-gray-300 transition-colors">
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h3 className="text-lg font-semibold text-gray-900">
                {campaign.title}
              </h3>
              <span
                className={`inline-flex items-center px-2.5 py-0.5   text-xs font-medium ${getStatusColor(
                  campaign.status
                )}`}
              >
                {getStatusIcon(campaign.status)}
                <span className="ml-1 capitalize">{campaign.status}</span>
              </span>
              {campaign.is_featured && (
                <span className="inline-flex items-center px-2.5 py-0.5   text-xs font-medium bg-yellow-100 text-yellow-800">
                  <Star className="h-3 w-3 mr-1" />
                  Featured
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
              <div>
                <span className="font-medium">Founder:</span>{" "}
                {campaign.founder_name}
                {campaign.founder_company && (
                  <span className="block text-gray-500">
                    {campaign.founder_company}
                  </span>
                )}
              </div>
              <div>
                <span className="font-medium">Category:</span>{" "}
                {campaign.category}
                <span className="block text-gray-500">{campaign.location}</span>
              </div>
              <div>
                <span className="font-medium">Target:</span>{" "}
                {formatCurrency(campaign.target_amount)}
                <span className="block text-gray-500">
                  Min: {formatCurrency(campaign.minimum_investment)}
                </span>
              </div>
            </div>

            <div className="mt-3 text-sm text-gray-600">
              <div className="flex items-center gap-4">
                <span>
                  <Eye className="h-4 w-4 inline mr-1" />
                  {campaign.view_count || 0} views
                </span>
                <span>
                  Created: {new Date(campaign.created_at).toLocaleDateString()}
                </span>
                {campaign.submitted_at && (
                  <span>
                    Submitted:{" "}
                    {new Date(campaign.submitted_at).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>

            {campaign.admin_comments && (
              <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                <span className="text-sm font-medium text-gray-700">
                  Admin Comments:
                </span>
                <p className="text-sm text-gray-600 mt-1">
                  {campaign.admin_comments}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-2 justify-between items-center">
          <div className="flex items-center gap-4">
            {/* The full campaign page shows everything investors will see (milestones, documents,
                gallery, video, team, risks) with an approve/reject bar for admins */}
            <a
              href={`/campaign/${campaign.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-gray-800"
            >
              <Eye className="h-4 w-4" /> Review full campaign
            </a>
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="text-blue-600 hover:text-blue-700 text-sm font-medium"
            >
              {showDetails ? "Hide summary" : "Quick summary"}
            </button>
          </div>

          {campaign.status === "submitted" && (
            <div className="flex gap-2">
              <button
                onClick={() => handleApprove(false)}
                disabled={approveLoading}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 flex items-center text-sm"
              >
                <CheckCircle className="h-4 w-4 mr-1" />
                {approveLoading ? "Approving..." : "Approve"}
              </button>

              <button
                onClick={() => handleApprove(true)}
                disabled={approveLoading}
                className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors disabled:opacity-50 flex items-center text-sm"
              >
                <Star className="h-4 w-4 mr-1" />
                Approve & Feature
              </button>

              <button
                onClick={() => setShowRejectModal(true)}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center text-sm"
              >
                <XCircle className="h-4 w-4 mr-1" />
                Reject
              </button>
            </div>
          )}
        </div>

        {/* Expanded Details */}
        {showDetails && (
          <div className="mt-6 pt-6 border-t border-gray-200 space-y-4">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Description</h4>
              <div className="prose prose-sm max-w-none text-gray-600" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(campaign.description || '') }} />
            </div>

            {campaign.problem_statement && (
              <div>
                <h4 className="font-medium text-gray-900 mb-2">
                  Problem Statement
                </h4>
                <div className="prose prose-sm max-w-none text-gray-600" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(campaign.problem_statement || '') }} />
              </div>
            )}

            {campaign.solution && (
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Solution</h4>
                <div className="prose prose-sm max-w-none text-gray-600" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(campaign.solution || '') }} />
              </div>
            )}

            {campaign.business_plan && (
              <div>
                <h4 className="font-medium text-gray-900 mb-2">
                  Business Plan
                </h4>
                <div className="prose prose-sm max-w-none text-gray-600" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(campaign.business_plan || '') }} />
              </div>
            )}

            <div>
              <h4 className="font-medium text-gray-900 mb-2">
                Campaign Image
              </h4>
              <div className="max-w-md rounded-lg border border-gray-200 overflow-hidden">
                <CampaignImage
                  campaign={campaign}
                  className="w-full"
                  imgClassName="w-full h-auto object-cover"
                  variant="default"
                  alt="Campaign"
                />
              </div>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-2">
                Founder Information
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">Email:</span>{" "}
                  {campaign.founder_email}
                </div>
                {campaign.founder_phone && (
                  <div>
                    <span className="font-medium">Phone:</span>{" "}
                    {campaign.founder_phone}
                  </div>
                )}
                {campaign.founder_company && (
                  <div>
                    <span className="font-medium">Company:</span>{" "}
                    {campaign.founder_company}
                  </div>
                )}
                {campaign.founder_address && (
                  <div>
                    <span className="font-medium">Address:</span>{" "}
                    {campaign.founder_address}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Reject Campaign
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Please provide a reason for rejecting this campaign. This will
                be shared with the founder.
              </p>

              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={4}
                placeholder="Enter rejection reason..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              />

              <div className="flex justify-end gap-3 mt-4">
                <button
                  onClick={() => {
                    setShowRejectModal(false);
                    setRejectReason("");
                  }}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReject}
                  disabled={!rejectReason.trim() || rejectLoading}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                >
                  {rejectLoading ? "Rejecting..." : "Reject Campaign"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AdminDashboard;