import React from 'react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip,
} from 'chart.js';
import { Line } from 'react-chartjs-2';

import { Copy } from 'lucide-react';
import toast from 'react-hot-toast';
import { CountUp } from '../../animations';
import { fundingPercent, barWidth } from '../../utils/funding';

// Chart.js v4 is tree-shaken: every piece a chart uses must be registered once
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip);

const fmt = (n) => {
  try {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(n || 0);
  } catch (e) {
    return `₦${Math.round(n || 0).toLocaleString()}`;
  }
};

const PerformancePanel = ({ campaign, analytics }) => {
  if (!campaign) return null;
  
  const raised = analytics?.amountRaised || campaign.currentAmount || 0;
  const goal = campaign.targetAmount || 0;
  const percent = fundingPercent(raised, goal);
  const endsAtDate = campaign.endsAt ? new Date(campaign.endsAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : null;

  const handleCopyLink = () => {
    const link = `${window.location.origin}/campaign/${campaign.id}`;
    navigator.clipboard.writeText(link);
    toast.success('Link copied');
  };

  return (
    <div className="space-y-6">
      {/* Funding card */}
      <div className="bg-white rounded-lg border border-gray-100 p-6">
        <h3 className="text-sm font-semibold text-gray-600 uppercase mb-4">Funding</h3>
        <div className="flex items-baseline justify-between mb-3">
          <span className="text-3xl font-bold text-gray-900">{fmt(raised)}</span>
          <span className="text-sm text-gray-500">of {fmt(goal)}</span>
        </div>
        <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden mb-3">
          <div
            className="h-full bg-primary-600 transition-all duration-700"
            style={{ width: `${barWidth(percent)}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-gray-900">{percent}% funded</span>
          <span className="text-gray-600">
            {campaign.daysLeft !== null && campaign.daysLeft !== undefined ? (
              campaign.daysLeft > 0 ? `${campaign.daysLeft} days left` : 'Ended'
            ) : (
              endsAtDate ? `Ends ${endsAtDate}` : '—'
            )}
          </span>
        </div>
      </div>

      {/* Metrics row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Views', value: analytics?.totalViews },
          { label: 'Viewers', value: analytics?.uniqueViewers },
          { label: 'Investors', value: campaign.investorCount },
          { label: 'Conv. %', value: analytics?.conversionRate, format: 'percent' },
        ].map((metric) => (
          <div key={metric.label} className="bg-white rounded-lg border border-gray-100 p-4">
            <p className="text-xs text-gray-500 font-medium mb-2">{metric.label}</p>
            <p className="text-2xl font-bold text-gray-900">
              {analytics === null && metric.label !== 'Investors' ? (
                '—'
              ) : metric.format === 'percent' ? (
                `${(metric.value || 0).toFixed(1)}%`
              ) : (
                <CountUp from={0} to={metric.value || 0} duration={1} format="plain" />
              )}
            </p>
          </div>
        ))}
      </div>

      {/* Views chart */}
      {analytics && analytics.viewsByDay && analytics.viewsByDay.length > 0 && analytics.viewsByDay.some((d) => d.views > 0) ? (
        <div className="bg-white rounded-lg border border-gray-100 p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Views (last 30 days)</h3>
          <div className="h-64">
            {typeof Line !== 'undefined' ? (
              <Line
                data={{
                  labels: analytics.viewsByDay.map((d) => d.date),
                  datasets: [
                    {
                      label: 'Views',
                      data: analytics.viewsByDay.map((d) => d.views),
                      borderColor: '#2563eb',
                      backgroundColor: 'rgba(37, 99, 235, 0.08)',
                      borderWidth: 2,
                      pointBackgroundColor: '#2563eb',
                      pointBorderColor: '#fff',
                      pointBorderWidth: 2,
                      pointRadius: 3,
                      pointHoverRadius: 5,
                      tension: 0.4,
                      fill: true,
                    },
                  ]
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { display: false },
                    tooltip: {
                      backgroundColor: 'rgba(31, 41, 55, 0.95)',
                      padding: 12,
                      titleColor: '#fff',
                      bodyColor: '#fff',
                      borderRadius: 8,
                    },
                  },
                  scales: {
                    x: {
                      grid: { display: false },
                      ticks: { color: '#9ca3af', font: { size: 11 } },
                    },
                    y: {
                      grid: { color: 'rgba(229, 231, 235, 0.3)', drawBorder: false },
                      ticks: { color: '#9ca3af', font: { size: 11 } },
                      beginAtZero: true,
                    },
                  },
                }}
              />
            ) : (
              <div className="text-center text-gray-500">Chart unavailable</div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-100 p-6 text-center">
          <p className="text-sm text-gray-600 mb-4">No views yet. Share your campaign link to get started.</p>
          <button
            onClick={handleCopyLink}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-primary-600 hover:text-primary-700"
          >
            <Copy className="h-4 w-4" />
            Copy link
          </button>
        </div>
      )}

      {/* Recent investors */}
      {analytics && analytics.recentInvestors && analytics.recentInvestors.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-100 p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Recent investors</h3>
          <div className="space-y-3">
            {analytics.recentInvestors.map((inv, idx) => (
              <div key={idx} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <div>
                  <p className="text-sm font-medium text-gray-900">{inv.fullName}</p>
                  <p className="text-xs text-gray-500">
                    {new Date(inv.date).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </div>
                <p className="text-sm font-semibold text-gray-900">{fmt(inv.amount)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default PerformancePanel;