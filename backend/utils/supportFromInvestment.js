const db = require('../models');

const MAX_LEN = 280;

/**
 * Turn the optional "Message to Creator" typed in the payment form into a
 * public word of support, once the payment is confirmed.
 *
 * - Runs after the payment transaction commits, and never throws:
 *   a failure here must not undo or fail a confirmed payment.
 * - Skips duplicates, because both the verify step and the Paystack
 *   webhook can confirm the same payment.
 */
async function postSupportFromInvestment(investment) {
  try {
    const message = String(investment?.investor_message || '')
      .replace(/<[^>]*>/g, '')
      .trim()
      .slice(0, MAX_LEN);
    if (!message || !investment.campaign_id || !investment.investor_id) return;

    await db.sequelize.query(
      `INSERT INTO campaign_support (campaign_id, user_id, message)
       SELECT ?, ?, ? FROM DUAL
       WHERE NOT EXISTS (
         SELECT 1 FROM campaign_support
         WHERE campaign_id = ? AND user_id = ? AND message = ?
       )`,
      {
        replacements: [
          investment.campaign_id, investment.investor_id, message,
          investment.campaign_id, investment.investor_id, message,
        ],
        type: db.sequelize.QueryTypes.INSERT,
      }
    );
  } catch (error) {
    console.error('Could not post investor message as support:', error.message);
  }
}

module.exports = { postSupportFromInvestment };