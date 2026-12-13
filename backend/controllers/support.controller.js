// Words of support: short public messages under a live campaign (GoFundMe-style).
// Plain text only, 280 chars. Shows the author's name and role, never investment amounts,
// so posting support doesn't reveal whether or how much someone invested.

const db = require('../models');

const logger = console;
const { QueryTypes } = db.Sequelize;

const MAX_LEN = 280;
const PAGE_SIZE = 10;
const COOLDOWN_SECONDS = 60; // one message per user per campaign per minute

const clean = (text) =>
  String(text || '')
    .replace(/<[^>]*>/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

const avatarUrl = (url) => {
  if (!url) return null;
  if (/^(https?:|data:)/i.test(url)) return url;
  return url.startsWith('/') ? url : `/${url}`;
};

const format = (row, viewerId, campaignFounderId, viewerType) => ({
  id: row.id,
  message: row.message,
  createdAt: row.created_at,
  author: {
    name: row.fullName || 'Darb member',
    avatar: avatarUrl(row.profileImageUrl),
    // 'owner' = this campaign's founder; other founders/investors keep their account type
    role: row.user_id === campaignFounderId ? 'owner' : row.userType,
  },
  canDelete: !!viewerId && (row.user_id === viewerId || campaignFounderId === viewerId || viewerType === 'admin'),
});

const getCampaign = async (id) => {
  const [c] = await db.sequelize.query('SELECT id, founder_id, status FROM campaigns WHERE id = ?', {
    replacements: [id],
    type: QueryTypes.SELECT,
  });
  return c;
};

// GET /api/campaigns/:id/support?before=<id>   (public; newest first, 10 per page)
const listSupport = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const before = parseInt(req.query.before, 10) || null;
    const campaign = await getCampaign(id);
    if (!campaign) return res.status(404).send({ success: false, message: 'Campaign not found' });

    const rows = await db.sequelize.query(
      `SELECT s.id, s.user_id, s.message, s.created_at, u.fullName, u.userType, u.profileImageUrl
       FROM campaign_support s JOIN users u ON u.id = s.user_id
       WHERE s.campaign_id = ? ${before ? 'AND s.id < ?' : ''}
       ORDER BY s.id DESC LIMIT ${PAGE_SIZE + 1}`,
      { replacements: before ? [id, before] : [id], type: QueryTypes.SELECT }
    );
    const [{ total } = { total: 0 }] = await db.sequelize.query(
      'SELECT COUNT(*) AS total FROM campaign_support WHERE campaign_id = ?',
      { replacements: [id], type: QueryTypes.SELECT }
    );

    const page = rows.slice(0, PAGE_SIZE);
    return res.status(200).send({
      success: true,
      data: {
        items: page.map((r) => format(r, req.userId, campaign.founder_id, req.userType)),
        total: Number(total) || 0,
        hasMore: rows.length > PAGE_SIZE,
      },
    });
  } catch (error) {
    logger.error('Error in listSupport:', error);
    return res.status(500).send({ success: false, message: 'Could not load words of support' });
  }
};

// POST /api/campaigns/:id/support   body: { message }
const addSupport = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const message = clean(req.body?.message);

    if (req.userType === 'admin') {
      return res.status(403).send({ success: false, message: "Admins can't post words of support." });
    }
    if (!message) return res.status(400).send({ success: false, message: 'Write a message first.' });
    if (message.length > MAX_LEN) {
      return res.status(400).send({ success: false, message: `Keep it under ${MAX_LEN} characters.` });
    }

    const campaign = await getCampaign(id);
    if (!campaign || campaign.status !== 'approved') {
      return res.status(404).send({ success: false, message: 'Campaign not found' });
    }

    const [recent] = await db.sequelize.query(
      `SELECT id FROM campaign_support
       WHERE campaign_id = ? AND user_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL ${COOLDOWN_SECONDS} SECOND)
       LIMIT 1`,
      { replacements: [id, req.userId], type: QueryTypes.SELECT }
    );
    if (recent) {
      return res.status(429).send({ success: false, message: 'You just posted. Give it a minute.' });
    }

    const [insertId] = await db.sequelize.query(
      'INSERT INTO campaign_support (campaign_id, user_id, message) VALUES (?, ?, ?)',
      { replacements: [id, req.userId, message], type: QueryTypes.INSERT }
    );

    const [row] = await db.sequelize.query(
      `SELECT s.id, s.user_id, s.message, s.created_at, u.fullName, u.userType, u.profileImageUrl
       FROM campaign_support s JOIN users u ON u.id = s.user_id WHERE s.id = ?`,
      { replacements: [insertId], type: QueryTypes.SELECT }
    );
    return res.status(201).send({ success: true, data: format(row, req.userId, campaign.founder_id, req.userType) });
  } catch (error) {
    logger.error('Error in addSupport:', error);
    return res.status(500).send({ success: false, message: 'Could not post your message' });
  }
};

// DELETE /api/campaigns/:id/support/:supportId
const deleteSupport = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const supportId = parseInt(req.params.supportId, 10);
    const campaign = await getCampaign(id);
    if (!campaign) return res.status(404).send({ success: false, message: 'Campaign not found' });

    const [row] = await db.sequelize.query(
      'SELECT id, user_id FROM campaign_support WHERE id = ? AND campaign_id = ?',
      { replacements: [supportId, id], type: QueryTypes.SELECT }
    );
    if (!row) return res.status(404).send({ success: false, message: 'Message not found' });

    const allowed = row.user_id === req.userId || campaign.founder_id === req.userId || req.userType === 'admin';
    if (!allowed) return res.status(403).send({ success: false, message: "You can't remove this message." });

    await db.sequelize.query('DELETE FROM campaign_support WHERE id = ?', {
      replacements: [supportId],
      type: QueryTypes.DELETE,
    });
    return res.status(200).send({ success: true, data: { removed: true } });
  } catch (error) {
    logger.error('Error in deleteSupport:', error);
    return res.status(500).send({ success: false, message: 'Could not remove the message' });
  }
};

module.exports = { MAX_LEN, listSupport, addSupport, deleteSupport };