// KEEP IN SYNC with frontend/src/utils/campaignReadiness.js
// Readiness score computation for campaign drafts.
// Must produce identical results on frontend and backend.

/**
 * Strip HTML tags and collapse whitespace
 * @param {string|null} html - HTML or plain text
 * @returns {number} - length of stripped text
 */
const textLength = (html) => {
  if (!html) return 0;
  const stripped = String(html).replace(/<[^>]*>/g, '').trim();
  return stripped.replace(/\s+/g, ' ').length;
};

/**
 * Normalize campaign from API response (camelCase/snake_case) or raw DB row
 * @param {object} campaign - raw campaign data
 * @returns {object} - normalized campaign with standard keys
 */
const normalizeCampaign = (campaign) => {
  if (!campaign) return {};
  
  return {
    id: campaign.id,
    title: campaign.title || '',
    description: campaign.description || campaign.summary || '',
    problemStatement: campaign.problemStatement || campaign.problem_statement || '',
    solution: campaign.solution || '',
    marketAnalysis: campaign.marketAnalysis || campaign.market_analysis || '',
    competitiveAdvantage: campaign.competitiveAdvantage || campaign.competitive_advantage || '',
    businessPlan: campaign.businessPlan || campaign.business_plan || '',
    financialProjections: campaign.financialProjections || campaign.financial_projections || '',
    teamInformation: campaign.teamInformation || campaign.team_information || '',
    risksAndChallenges: campaign.risksAndChallenges || campaign.risks_and_challenges || '',
    
    // Image: must be a real URL (http/https or /), not data:
    mainImageUrl: campaign.mainImageUrl || campaign.main_image_url || campaign.coverImage || campaign.cover_image || '',
    
    // Funding
    targetAmount: campaign.targetAmount || campaign.target_amount || 0,
    minimumInvestment: campaign.minimumInvestment || campaign.minimum_investment || 0,
    
    // Milestones: array OR numeric count
    milestones: campaign.milestones || [],
    milestoneCount: campaign.milestone_count || campaign.milestoneCount || null,
  };
};

/**
 * Compute campaign readiness score
 * @param {object} campaign - raw campaign object from API or DB row
 * @returns {object} - { percent, earned, total, checks }
 */
const getCampaignReadiness = (campaign) => {
  const c = normalizeCampaign(campaign);
  
  // Define checks in order
  const checksDefinition = [
    {
      key: 'cover',
      label: 'Cover image',
      weight: 2,
      section: 'media',
      done: () => {
        const url = c.mainImageUrl;
        // Real image: starts with http, https, or / (not data:)
        return typeof url === 'string' && (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/'));
      },
    },
    {
      key: 'title',
      label: 'Title',
      weight: 1,
      section: 'basics',
      done: () => c.title.trim().length >= 5,
    },
    {
      key: 'summary',
      label: 'Summary',
      weight: 1,
      section: 'basics',
      done: () => textLength(c.description) >= 150,
    },
    {
      key: 'problem',
      label: 'Problem',
      weight: 2,
      section: 'problem',
      done: () => textLength(c.problemStatement) >= 50,
    },
    {
      key: 'solution',
      label: 'Solution',
      weight: 2,
      section: 'solution',
      done: () => textLength(c.solution) >= 50,
    },
    {
      key: 'milestones',
      label: 'At least 2 milestones',
      weight: 2,
      section: 'business',
      done: () => {
        let count = 0;
        if (Array.isArray(c.milestones)) {
          count = c.milestones.filter(m => m && String(m.title || '').trim()).length;
        } else if (typeof c.milestoneCount === 'number') {
          count = c.milestoneCount;
        }
        return count >= 2;
      },
    },
    {
      key: 'goal',
      label: 'Funding goal',
      weight: 1,
      section: 'business',
      done: () => Number(c.targetAmount) > 0,
    },
    {
      key: 'minimum',
      label: 'Minimum investment',
      weight: 1,
      section: 'business',
      done: () => Number(c.minimumInvestment) > 0,
    },
    {
      key: 'financials',
      label: 'Financial projections',
      weight: 1,
      section: 'business',
      done: () => textLength(c.financialProjections) >= 50,
    },
    {
      key: 'team',
      label: 'Team',
      weight: 1,
      section: 'team',
      done: () => textLength(c.teamInformation) >= 50,
    },
  ];
  
  // Compute scores
  let total = 0;
  let earned = 0;
  const checks = checksDefinition.map(def => {
    const isDone = def.done();
    total += def.weight;
    if (isDone) earned += def.weight;
    
    return {
      key: def.key,
      label: def.label,
      weight: def.weight,
      done: isDone,
      section: def.section,
    };
  });
  
  const percent = total > 0 ? Math.round((earned / total) * 100) : 0;
  
  return { percent, earned, total, checks };
};

module.exports = { getCampaignReadiness, textLength };
