import ApiService from './apiService';
import { buildApiUrl } from '../config/apiUrl';

/**
 * Private campaign tags. Only the signed-in user ever sees their own tags.
 * ApiService already unwraps `response.data.data`, so these return the payload directly.
 */

// Reason labels per role. Must match backend REASONS_BY_ROLE in tag.controller.js
export const TAG_REASONS = {
  founder: [
    { id: 'competitor', label: 'Competitor', hint: 'Keep an eye on them' },
    { id: 'inspiration', label: 'Inspiration', hint: 'Something to learn from' },
    { id: 'partner', label: 'Potential partner', hint: 'Could work together' },
  ],
  investor: [
    { id: 'considering', label: 'Considering investing', hint: 'On my shortlist' },
    { id: 'inspiration', label: 'Inspiration', hint: 'Interesting model' },
  ],
};

const ALL_LABELS = {
  competitor: 'Competitor',
  inspiration: 'Inspiration',
  partner: 'Potential partner',
  considering: 'Considering investing',
};

export const reasonLabel = (id) => ALL_LABELS[id] || 'Saved';

export const NOTE_MAX = 140;

const TagService = {
  /** Create or update the tag on a campaign. Returns { reason, note, taggedAt, updatedAt } */
  setTag(campaignId, { reason, note }) {
    return ApiService.put(buildApiUrl(`/campaigns/${campaignId}/tag`), { reason, note: note || null });
  },

  removeTag(campaignId) {
    return ApiService.delete(buildApiUrl(`/campaigns/${campaignId}/tag`));
  },

  /** Returns [{ campaign, tag, since }] newest first */
  async getMine() {
    const data = await ApiService.get(buildApiUrl('/tags/mine'));
    return Array.isArray(data) ? data : [];
  },
};

export default TagService;