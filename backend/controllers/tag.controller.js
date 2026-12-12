// Private "tagged startups".
// A tag is visible only to the user who made it: no public counts,
// no notification to the campaign owner, no ranking anywhere.

const db = require('../models');

const logger = console;
const { QueryTypes } = db.Sequelize;

// Which reasons each role may use (product decision: investors have no
// business "competitors" or "partners")
const REASONS_BY_ROLE = {
  founder: ['competitor', 'inspiration', 'partner'],
  investor: ['considering', 'inspiration'],
};

const NOTE_MAX = 140;

// Plain text only, single line, max 140 chars
const cleanNote = (note) => {
  if (note === undefined || note === null) return null;
  const text = String(note).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  return text ? text.slice(0, NOTE_MAX) : null;
};

const buildImageUrl = (url) => {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  return url.startsWith('/') ? url : `/${url}`;
};

const toNumber = (v) => Number(v) || 0;
const pct = (amount, target) => (target > 0 ? Math.min(100, Math.round((amount / target) * 100)) : 0);

const formatTag = (row) =>
  row
    ? {
        reason: row.reason || null,
        note: row.note || null,
        taggedAt: row.created_at,
        updatedAt: row.updated_at,
      }
    : null;

/** Used by getCampaignById to return the caller's own tag (or null). Never throws. */
const findTagForUser = async (userId, campaignId) => {
  if (!userId) return null;
  try {
    const [row] = await db.sequelize.query(
      'SELECT reason, note, created_at, updated_at FROM campaign_tags WHERE user_id = ? AND campaign_id = ?',
      { replacements: [userId, campaignId], type: QueryTypes.SELECT }
    );
    return formatTag(row);
  } catch (e) {
    logger.warn('findTagForUser failed:', e.message);
    return null;
  }
};

const completedMilestones = async (campaignId) => {
  try {
    const [row] = await db.sequelize.query(
      "SELECT COUNT(*) AS n FROM campaign_milestones WHERE campaign_id = ? AND status = 'completed'",
      { replacements: [campaignId], type: QueryTypes.SELECT }
    );
    return toNumber(row?.n);
  } catch {
    return 0;
  }
};

// PUT /api/campaigns/:id/tag   body: { reason, note }
const setTag = async (req, res) => {
  try {
    const campaignId = parseInt(req.params.id, 10);
    const userId = req.userId;
    const allowed = REASONS_BY_ROLE[req.userType];

    if (!allowed) {
      return res.status(403).send({ success: false, message: 'Only founders and investors can tag campaigns.' });
    }
    if (!Number.isInteger(campaignId)) {
      return res.status(400).send({ success: false, message: 'Invalid campaign id.' });
    }

    const reason = req.body?.reason ?? null;
    if (!reason || !allowed.includes(reason)) {
      return res.status(400).send({
        success: false,
        message: `Choose a reason: ${allowed.join(', ')}.`,
      });
    }
    const note = cleanNote(req.body?.note);

    const [campaign] = await db.sequelize.query(
      'SELECT id, founder_id, status, current_amount FROM campaigns WHERE id = ?',
      { replacements: [campaignId], type: QueryTypes.SELECT }
    );
    if (!campaign || campaign.status !== 'approved') {
      return res.status(404).send({ success: false, message: 'Campaign not found.' });
    }
    if (campaign.founder_id === userId) {
      return res.status(400).send({ success: false, message: "You can't tag your own campaign." });
    }

    const milestonesDone = await completedMilestones(campaignId);

    // Snapshot values are written on first tag only; editing a tag keeps them
    await db.sequelize.query(
      `INSERT INTO campaign_tags (user_id, campaign_id, reason, note, amount_at_tag, milestones_done_at_tag)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE reason = VALUES(reason), note = VALUES(note), updated_at = NOW()`,
      {
        replacements: [userId, campaignId, reason, note, toNumber(campaign.current_amount), milestonesDone],
        type: QueryTypes.INSERT,
      }
    );

    const tag = await findTagForUser(userId, campaignId);
    return res.status(200).send({ success: true, data: tag });
  } catch (error) {
    logger.error('Error in setTag:', error);
    return res.status(500).send({ success: false, message: 'Could not save tag.' });
  }
};

// DELETE /api/campaigns/:id/tag
const removeTag = async (req, res) => {
  try {
    const campaignId = parseInt(req.params.id, 10);
    if (!Number.isInteger(campaignId)) {
      return res.status(400).send({ success: false, message: 'Invalid campaign id.' });
    }
    await db.sequelize.query('DELETE FROM campaign_tags WHERE user_id = ? AND campaign_id = ?', {
      replacements: [req.userId, campaignId],
      type: QueryTypes.DELETE,
    });
    return res.status(200).send({ success: true, data: { removed: true } });
  } catch (error) {
    logger.error('Error in removeTag:', error);
    return res.status(500).send({ success: false, message: 'Could not remove tag.' });
  }
};

// GET /api/tags/mine
const getMyTags = async (req, res) => {
  try {
    const rows = await db.sequelize.query(
      `SELECT
         t.reason, t.note, t.amount_at_tag, t.milestones_done_at_tag, t.created_at, t.updated_at,
         c.id, c.title, c.category, c.status, c.main_image_url, c.target_amount, c.current_amount,
         u.fullName AS founder_name,
         (SELECT COUNT(*) FROM campaign_milestones m
            WHERE m.campaign_id = c.id AND m.status = 'completed') AS milestones_done
       FROM campaign_tags t
       JOIN campaigns c ON c.id = t.campaign_id
       LEFT JOIN users u ON u.id = c.founder_id
       WHERE t.user_id = ? AND c.status IN ('approved', 'completed', 'paused')
       ORDER BY t.updated_at DESC`,
      { replacements: [req.userId], type: QueryTypes.SELECT }
    );

    const data = rows.map((r) => {
      const target = toNumber(r.target_amount);
      const now = toNumber(r.current_amount);
      const then = toNumber(r.amount_at_tag);
      const percentNow = pct(now, target);
      const percentAtTag = pct(then, target);
      const milestonesNow = toNumber(r.milestones_done);
      const milestonesAtTag = toNumber(r.milestones_done_at_tag);

      return {
        campaign: {
          id: r.id,
          title: r.title,
          category: r.category,
          status: r.status,
          mainImageUrl: buildImageUrl(r.main_image_url),
          targetAmount: target,
          currentAmount: now,
          founderName: r.founder_name || '',
        },
        tag: formatTag(r),
        since: {
          amountChange: now - then,
          percentAtTag,
          percentNow,
          percentChange: percentNow - percentAtTag,
          milestonesAtTag,
          milestonesNow,
          milestonesChange: milestonesNow - milestonesAtTag,
        },
      };
    });

    return res.status(200).send({ success: true, data });
  } catch (error) {
    logger.error('Error in getMyTags:', error);
    return res.status(500).send({ success: false, message: 'Could not load tagged campaigns.' });
  }
};

module.exports = {
  REASONS_BY_ROLE,
  findTagForUser,
  setTag,
  removeTag,
  getMyTags,
};