// Helper service for updating campaign statistics
const db = require("../models");

class CampaignStatsService {
  /**
   * Update campaign view count
   */
  static async updateViewCount(campaignId) {
    try {
      await db.sequelize.query(
        `UPDATE campaigns 
         SET view_count = (
           SELECT COUNT(*) 
           FROM campaign_views 
           WHERE campaign_id = ?
         ) 
         WHERE id = ?`,
        {
          replacements: [campaignId, campaignId],
          type: db.sequelize.QueryTypes.UPDATE
        }
      );
      console.log(`✅ Updated view count for campaign ${campaignId}`);
    } catch (error) {
      console.error('❌ Error updating view count:', error);
    }
  }

  /**
   * Update campaign favorite count
   */
  static async updateFavoriteCount(campaignId) {
    try {
      await db.sequelize.query(
        `UPDATE campaigns 
         SET favorite_count = (
           SELECT COUNT(*) 
           FROM campaign_favorites 
           WHERE campaign_id = ?
         ) 
         WHERE id = ?`,
        {
          replacements: [campaignId, campaignId],
          type: db.sequelize.QueryTypes.UPDATE
        }
      );
      console.log(`✅ Updated favorite count for campaign ${campaignId}`);
    } catch (error) {
      console.error('❌ Error updating favorite count:', error);
    }
  }

  /**
   * Update campaign investment statistics
   */
  static async updateInvestmentStats(campaignId) {
    try {
      await db.sequelize.query(
        `UPDATE campaigns 
         SET 
           current_amount = (
             SELECT COALESCE(SUM(amount), 0) 
             FROM campaign_investments 
             WHERE campaign_id = ? AND payment_status = 'completed'
           ),
           investor_count = (
             SELECT COUNT(DISTINCT investor_id) 
             FROM campaign_investments 
             WHERE campaign_id = ? AND payment_status = 'completed'
           )
         WHERE id = ?`,
        {
          replacements: [campaignId, campaignId, campaignId],
          type: db.sequelize.QueryTypes.UPDATE
        }
      );
      console.log(`✅ Updated investment stats for campaign ${campaignId}`);
    } catch (error) {
      console.error('❌ Error updating investment stats:', error);
    }
  }

  /**
   * Update all statistics for a campaign
   */
  static async updateAllStats(campaignId) {
    try {
      await Promise.all([
        this.updateViewCount(campaignId),
        this.updateFavoriteCount(campaignId),
        this.updateInvestmentStats(campaignId)
      ]);
      console.log(`✅ Updated all stats for campaign ${campaignId}`);
    } catch (error) {
      console.error('❌ Error updating all stats:', error);
    }
  }

  /**
   * Recalculate statistics for all campaigns (maintenance function)
   */
  static async recalculateAllCampaignStats() {
    try {
      console.log('🔄 Recalculating all campaign statistics...');

      const campaigns = await db.sequelize.query(
        'SELECT id FROM campaigns',
        { type: db.sequelize.QueryTypes.SELECT }
      );

      for (const campaign of campaigns) {
        await this.updateAllStats(campaign.id);
      }

      console.log(`✅ Recalculated stats for ${campaigns.length} campaigns`);
      return { success: true, campaignsUpdated: campaigns.length };

    } catch (error) {
      console.error('❌ Error recalculating all campaign stats:', error);
      throw error;
    }
  }

  /**
   * Get campaign statistics
   */
  static async getCampaignStats(campaignId) {
    try {
      const [stats] = await db.sequelize.query(
        `SELECT 
           view_count,
           favorite_count,
           current_amount,
           investor_count,
           target_amount,
           (current_amount / target_amount * 100) as funding_percentage
         FROM campaigns 
         WHERE id = ?`,
        {
          replacements: [campaignId],
          type: db.sequelize.QueryTypes.SELECT
        }
      );

      return stats || {
        view_count: 0,
        favorite_count: 0,
        current_amount: 0,
        investor_count: 0,
        target_amount: 0,
        funding_percentage: 0
      };
    } catch (error) {
      console.error('❌ Error getting campaign stats:', error);
      return null;
    }
  }

  /**
   * Get detailed campaign analytics with views chart and recent investors
   */
  static async getCampaignAnalytics(campaignId) {
    try {
      // Get basic campaign stats
      const [campaign] = await db.sequelize.query(
        `SELECT 
           view_count as totalViews,
           favorite_count as favorites,
           investor_count as investorCount,
           current_amount as amountRaised,
           target_amount as targetAmount
         FROM campaigns 
         WHERE id = ?`,
        {
          replacements: [campaignId],
          type: db.sequelize.QueryTypes.SELECT
        }
      );

      if (!campaign) {
        return null;
      }

      // Calculate unique viewers (from campaign_views table if it exists)
      const [viewStats] = await db.sequelize.query(
        `SELECT COUNT(DISTINCT user_id) as uniqueViewers
         FROM campaign_views 
         WHERE campaign_id = ?`,
        {
          replacements: [campaignId],
          type: db.sequelize.QueryTypes.SELECT
        }
      ).catch(() => [{ uniqueViewers: campaign.totalViews }]);

      // Calculate conversion rate
      const conversionRate = campaign.totalViews > 0
        ? Math.round((campaign.investorCount / campaign.totalViews) * 100 * 100) / 100
        : 0;

      // Get views by day for last 30 days
      const viewsByDay = await db.sequelize.query(
        `SELECT 
           DATE(viewed_at) as date,
           COUNT(*) as views
         FROM campaign_views 
         WHERE campaign_id = ? AND viewed_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
         GROUP BY DATE(viewed_at)
         ORDER BY date ASC`,
        {
          replacements: [campaignId],
          type: db.sequelize.QueryTypes.SELECT
        }
      ).catch(() => []);

      // Fill missing days with 0 views
      const last30Days = [];
      for (let i = 29; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        const dayData = viewsByDay.find(d => {
          const dDate = new Date(d.date).toISOString().split('T')[0];
          return dDate === dateStr;
        });
        last30Days.push({
          date: dateStr,
          views: dayData?.views || 0
        });
      }

      // Get recent investors (last 10 completed investments)
      const recentInvestors = await db.sequelize.query(
        `SELECT 
           u.fullName,
           i.amount,
           i.payment_confirmed_at as date,
           u.isVerified
         FROM investments i
         JOIN users u ON i.investor_id = u.id
         WHERE i.campaign_id = ? AND i.payment_status = 'completed'
         ORDER BY i.payment_confirmed_at DESC
         LIMIT 10`,
        {
          replacements: [campaignId],
          type: db.sequelize.QueryTypes.SELECT
        }
      ).catch(() => []);

      return {
        totalViews: campaign.totalViews,
        uniqueViewers: viewStats.uniqueViewers || campaign.totalViews,
        favorites: campaign.favorites,
        investorCount: campaign.investorCount,
        amountRaised: campaign.amountRaised,
        targetAmount: campaign.targetAmount,
        conversionRate,
        viewsByDay: last30Days,
        recentInvestors: recentInvestors.map(inv => ({
          fullName: inv.fullName,
          amount: inv.amount,
          date: inv.date,
          isVerified: inv.isVerified || false
        }))
      };
    } catch (error) {
      console.error('❌ Error getting campaign analytics:', error);
      return null;
    }
  }
}

module.exports = CampaignStatsService;