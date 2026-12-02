# STEP 5 Code Reference Guide

## File Location
`d:\Projects\Darb-Networks\frontend\src\pages\UserDashboard.jsx` (700 lines)

## Import Changes

### New Imports (lines 1-19)
```javascript
// Added recharts
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

// Added new icons
Copy, ExternalLink, Users, Target, Calendar, AlertCircle, ChevronDown

// Added image URL helper
import { buildApiUrl, buildImageUrl } from "../config/apiUrl";
```

## Helper Functions (lines 21-70)

### Format Helpers
```javascript
const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 }).format(amount);
};

const formatPercent = (value) => {
  return `${(value || 0).toFixed(1)}%`;
};
```

## State Management (lines 73-90)

### Founder State (NEW)
```javascript
const [founderCampaigns, setFounderCampaigns] = useState([]);
const [selectedCampaignId, setSelectedCampaignId] = useState(null);
const [campaignAnalytics, setCampaignAnalytics] = useState(null);
const [loadingAnalytics, setLoadingAnalytics] = useState(false);
```

### Investor State (KEPT)
```javascript
const [campaignData, setCampaignData] = useState({
  viewed: [], favorites: [], funded: [],
});
const [activeTab, setActiveTab] = useState("viewed");
```

## Key Functions

### Line 108-121: loadFounderCampaigns()
```javascript
const loadFounderCampaigns = async () => {
  try {
    setLoading(true);
    const data = await CampaignService.getCreatedCampaigns();
    const all = data.all || [];
    setFounderCampaigns(all);

    // Auto-select first campaign if available
    if (all.length > 0 && !selectedCampaignId) {
      const firstId = all[0].id;
      setSelectedCampaignId(firstId);
      loadCampaignAnalytics(firstId);
    }
  } catch (error) {
    console.error("Error loading founder campaigns:", error);
    toast.error("Failed to load campaigns");
  } finally {
    setLoading(false);
  }
};
```

### Line 123-137: loadCampaignAnalytics()
```javascript
const loadCampaignAnalytics = async (campaignId) => {
  if (!campaignId) return;
  try {
    setLoadingAnalytics(true);
    const response = await ApiService.get(`/api/campaigns/${campaignId}/analytics`);
    setCampaignAnalytics(response);
  } catch (error) {
    console.error("Error loading campaign analytics:", error);
    setCampaignAnalytics(null);
  } finally {
    setLoadingAnalytics(false);
  }
};
```

## Founder View Structure (lines 170-521)

### Campaign Selection Dropdown (lines 295-315)
```javascript
{founderCampaigns.length > 1 && (
  <div className="mb-8">
    <label className="block text-sm font-medium text-gray-700 mb-2">Select Campaign</label>
    <div className="relative">
      <select
        value={selectedCampaignId || ""}
        onChange={(e) => handleSelectCampaign(e.target.value)}
        className="w-full md:w-80 px-4 py-2.5 border border-gray-300 rounded-lg..."
      >
        <option value="">Choose a campaign...</option>
        {founderCampaigns.map((campaign) => (
          <option key={campaign.id} value={campaign.id}>
            {campaign.title} ({campaign.status})
          </option>
        ))}
      </select>
      <ChevronDown className="absolute right-3 top-3 h-5 w-5 text-gray-400 pointer-events-none" />
    </div>
  </div>
)}
```

### Campaign Header Section (lines 317-370)
```javascript
<div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden mb-8">
  <div className="relative h-72 md:h-96 overflow-hidden">
    {selectedCampaign.main_image_url ? (
      <img
        src={buildImageUrl(selectedCampaign.main_image_url)}
        alt={selectedCampaign.title}
        className="w-full h-full object-cover"
      />
    ) : (
      <div className="w-full h-full bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center">
        <FileText className="h-12 w-12 text-gray-400" />
      </div>
    )}
    
    {/* Status Badge */}
    <div className="absolute top-4 left-4 z-10">
      <StatusBadge status={selectedCampaign.status} />
    </div>
    
    {/* Admin Feedback Alert (if rejected) */}
    {selectedCampaign.admin_comments && selectedCampaign.status === "rejected" && (
      <div className="bg-red-500/90 backdrop-blur-sm rounded-lg px-4 py-3 mb-3 max-w-2xl">
        <div className="flex gap-3">
          <AlertCircle className="h-5 w-5 text-white flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-white text-sm">Admin Feedback</p>
            <p className="text-red-50 text-sm mt-1">{selectedCampaign.admin_comments}</p>
          </div>
        </div>
      </div>
    )}
  </div>
  
  {/* Action Buttons */}
  <div className="px-6 py-4 border-t border-gray-100 flex flex-wrap gap-3">
    <button onClick={() => navigate(`/campaign/${selectedCampaign.id}`)} className="...">
      <ExternalLink className="h-4 w-4" />
      View Public Page
    </button>
    <button onClick={() => handleCopyLink(selectedCampaign.id)} className="...">
      <Copy className="h-4 w-4" />
      Copy Link
    </button>
    {["draft", "rejected"].includes(selectedCampaign.status) && (
      <button onClick={() => navigate(`/edit-campaign/${selectedCampaign.id}`)} className="...">
        <Edit className="h-4 w-4" />
        Edit
      </button>
    )}
  </div>
</div>
```

### Funding Section (lines 387-430)
```javascript
<div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
  {/* Funding Progress Card */}
  <div className="md:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-lg font-semibold text-gray-900">Funding Progress</h3>
      <DollarSign className="h-5 w-5 text-primary-600" />
    </div>
    {loadingAnalytics ? (
      <div className="h-32 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary-600 border-t-transparent" />
      </div>
    ) : (
      <>
        <div className="mb-4">
          <div className="flex items-baseline justify-between mb-2">
            <span className="text-2xl font-bold text-gray-900">
              {formatCurrency(campaignAnalytics?.amountRaised || 0)}
            </span>
            <span className="text-sm text-gray-500">
              of {formatCurrency(selectedCampaign.target_amount || 0)}
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
            <div
              className="bg-gradient-to-r from-primary-500 to-primary-600 h-full transition-all duration-500"
              style={{
                width: `${Math.min(
                  ((campaignAnalytics?.amountRaised || 0) / (selectedCampaign.target_amount || 1)) * 100,
                  100
                )}%`,
              }}
            />
          </div>
          <p className="text-xs text-gray-500 mt-2">
            {Math.round(
              ((campaignAnalytics?.amountRaised || 0) / (selectedCampaign.target_amount || 1)) * 100
            )}% funded
          </p>
        </div>
      </>
    )}
  </div>

  {/* Key Metrics Cards */}
  <div className="space-y-4">
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
      <p className="text-xs text-gray-500 font-medium mb-1">Investors</p>
      <p className="text-2xl font-bold text-gray-900">
        {loadingAnalytics ? "—" : campaignAnalytics?.investorCount || 0}
      </p>
    </div>
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
      <p className="text-xs text-gray-500 font-medium mb-1">Min Investment</p>
      <p className="text-sm font-semibold text-gray-900">
        {formatCurrency(selectedCampaign.minimum_investment || 0)}
      </p>
    </div>
  </div>
</div>
```

### Engagement Metrics (lines 432-451)
```javascript
<div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
    <p className="text-xs text-gray-500 font-medium mb-2">Total Views</p>
    <p className="text-3xl font-bold text-gray-900">
      <AnimCount value={campaignAnalytics.totalViews} />
    </p>
  </div>
  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
    <p className="text-xs text-gray-500 font-medium mb-2">Unique Viewers</p>
    <p className="text-3xl font-bold text-gray-900">
      <AnimCount value={campaignAnalytics.uniqueViewers} />
    </p>
  </div>
  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
    <p className="text-xs text-gray-500 font-medium mb-2">Saves</p>
    <p className="text-3xl font-bold text-gray-900">
      <AnimCount value={campaignAnalytics.favorites} />
    </p>
  </div>
  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
    <p className="text-xs text-gray-500 font-medium mb-2">Conversion Rate</p>
    <p className="text-3xl font-bold text-primary-600">
      {formatPercent(campaignAnalytics.conversionRate)}
    </p>
  </div>
</div>
```

### Views Chart (lines 453-480)
```javascript
{campaignAnalytics.viewsByDay && campaignAnalytics.viewsByDay.length > 0 && (
  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-8">
    <h3 className="text-lg font-semibold text-gray-900 mb-6">Views Over Time (Last 30 Days)</h3>
    <div className="h-80">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={campaignAnalytics.viewsByDay}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="date"
            stroke="#9ca3af"
            style={{ fontSize: "0.75rem" }}
            tick={{ fill: "#9ca3af" }}
          />
          <YAxis stroke="#9ca3af" style={{ fontSize: "0.75rem" }} tick={{ fill: "#9ca3af" }} />
          <Tooltip
            contentStyle={{
              backgroundColor: "#1f2937",
              border: "1px solid #374151",
              borderRadius: "8px",
              color: "#fff",
            }}
            formatter={(value) => [value, "Views"]}
          />
          <Line
            type="monotone"
            dataKey="views"
            stroke="#3b82f6"
            strokeWidth={3}
            dot={{ fill: "#3b82f6", r: 4 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  </div>
)}
```

### Recent Investors (lines 482-510)
```javascript
{campaignAnalytics.recentInvestors && campaignAnalytics.recentInvestors.length > 0 && (
  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-8">
    <h3 className="text-lg font-semibold text-gray-900 mb-6">Recent Investors</h3>
    <div className="space-y-3">
      {campaignAnalytics.recentInvestors.map((investor, idx) => (
        <div key={idx} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center">
              <Users className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="font-medium text-gray-900 flex items-center gap-2">
                {investor.fullName}
                {investor.isVerified && <CheckCircle className="h-4 w-4 text-green-500" />}
              </p>
              <p className="text-xs text-gray-500">
                {new Date(investor.date).toLocaleDateString()}
              </p>
            </div>
          </div>
          <p className="font-semibold text-gray-900">{formatCurrency(investor.amount)}</p>
        </div>
      ))}
    </div>
  </div>
)}
```

### Start Another Campaign Link (lines 512-520)
```javascript
{founderCampaigns.length > 0 && (
  <div className="text-center py-6 border-t border-gray-100">
    <button
      onClick={() => navigate("/pages/CreateCampaign")}
      className="text-primary-600 hover:text-primary-700 font-medium text-sm transition-colors"
    >
      Start another campaign →
    </button>
  </div>
)}
```

## Investor View (lines 523-700)

Completely preserved from original, includes:
- Three tabs: Viewed, Favorites, Funded
- Stat cards (animated counters)
- Campaign grid
- Empty states
- Favorite toggle functionality

## Component Export (line 699-700)
```javascript
export default MyCampaigns;
```

## Key Conditionals

### Founder vs Investor Check (line 165)
```javascript
if (isFounder) {
  // Founder view (lines 167-521)
} else if (isInvestor) {
  // Investor view (lines 523-700)
}
```

### Campaign Count Logic (lines 282-293)
```javascript
founderCampaigns.length === 0 ? (
  // Empty state
) : (
  <>
    {/* Campaign dropdown selector (if multiple) */}
    {/* Selected campaign display (if selected) */}
  </>
)
```

## Usage Patterns

### API Call Pattern
```javascript
const response = await ApiService.get(`/api/campaigns/${campaignId}/analytics`);
setCampaignAnalytics(response);
```

### Error Handling Pattern
```javascript
try {
  // action
} catch (error) {
  console.error("Error message:", error);
  toast.error("User friendly message");
} finally {
  setLoading(false);
}
```

### Conditional Rendering Pattern
```javascript
{campaignAnalytics && campaignAnalytics.property && (
  // Only render if data exists
)}
```

## Styling Notes

- Rounded cards: `rounded-2xl`
- Borders: `border border-gray-100`
- Shadow: `shadow-sm`
- Padding: `p-4`, `p-6` (consistent spacing)
- Primary color: `text-primary-600`, `bg-primary-500`
- Status colors: Status badge uses object lookup
- Responsive: `md:` prefix for tablet+ breakpoints
- Icons: All from lucide-react library

## Performance Considerations

- Animations use framer-motion with optimized transitions
- Chart renders only if data exists (conditional rendering)
- Counters animate on mount/update with 30ms intervals
- Images are lazy-loaded with proper alt text
- No unnecessary re-renders (proper dependency arrays)
