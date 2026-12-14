const db = require('../models');

/**
 * Recalculate a campaign's raised amount from its completed investments.
 *
 * Replaces `CALL AfterInvestmentOperation(?)` / `CALL UpdateCampaignInvestmentTotals(?)`.
 * Those stored procedures were never defined, and TiDB doesn't support stored procedures at
 * all, so every successful payment failed at this step and the whole confirmation rolled back
 * ("Error verifying payment").
 *
 * Recomputing from the investments table (instead of adding the new amount) means running it
 * twice, e.g. once from the redirect and once from the Paystack webhook, can't double-count.
 */
async function recalcCampaignTotals(campaignId, transaction) {
  await db.sequelize.query(
    `UPDATE campaigns
     SET current_amount = (
       SELECT COALESCE(SUM(i.amount), 0)
       FROM investments i
       WHERE i.campaign_id = ? AND i.payment_status = 'completed'
     )
     WHERE id = ?`,
    {
      replacements: [campaignId, campaignId],
      type: db.sequelize.QueryTypes.UPDATE,
      transaction,
    }
  );
}

module.exports = { recalcCampaignTotals };