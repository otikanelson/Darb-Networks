const { firebaseAuth } = require("../middlewares");
const controller = require("../controllers/admin.controller");

/**
 * Admin verification middleware
 * Ensures the authenticated user is an admin
 */
const verifyAdmin = (req, res, next) => {
  // Accept either admin marker: the database account type, or the Firebase "admin" claim
  // (set by scripts/make-admin.js). The admin page checks the Firebase claim, so checking only
  // the database here could refuse an admin the page had just let in.
  if (req.userType !== 'admin' && req.isAdminClaim !== true) {
    return res.status(403).json({
      success: false,
      message: "Only admin users can access this endpoint"
    });
  }
  next();
};

module.exports = function (app) {
  /**
   * Admin - Get dashboard statistics
   * GET /api/admin/dashboard-stats
   * 
   * Returns campaign counts, user counts, recent activity, and funding stats
   */
  app.get(
    "/api/admin/dashboard-stats",
    [firebaseAuth.verifyFirebaseToken, verifyAdmin],
    controller.getDashboardStats
  );

  /**
   * Admin - Get all campaigns for review
   * GET /api/admin/campaigns
   * 
   * Query params:
   *   - status: 'all', 'draft', 'submitted', 'approved', 'rejected', etc.
   *   - page: page number (default 1)
   *   - limit: items per page (default 20)
   */
  app.get(
    "/api/admin/campaigns",
    [firebaseAuth.verifyFirebaseToken, verifyAdmin],
    controller.getAllCampaignsForReview
  );

  /**
   * Admin - Get specific campaign for review
   * GET /api/admin/campaigns/:id
   */
  app.get(
    "/api/admin/campaigns/:id",
    [firebaseAuth.verifyFirebaseToken, verifyAdmin],
    controller.getCampaignForReview
  );

  /**
   * Admin - Approve a campaign
   * PUT /api/admin/campaigns/:id/approve
   * 
   * Body:
   *   - comments: (optional) admin comments
   *   - isFeatured: (optional) set as featured immediately
   */
  app.put(
    "/api/admin/campaigns/:id/approve",
    [firebaseAuth.verifyFirebaseToken, verifyAdmin],
    controller.approveCampaign
  );

  /**
   * Admin - Reject a campaign
   * PUT /api/admin/campaigns/:id/reject
   * 
   * Body:
   *   - comments: (required) rejection reason
   */
  app.put(
    "/api/admin/campaigns/:id/reject",
    [firebaseAuth.verifyFirebaseToken, verifyAdmin],
    controller.rejectCampaign
  );

  /**
   * Admin - Toggle featured status
   * PUT /api/admin/campaigns/:id/featured
   * 
   * Body:
   *   - isFeatured: boolean
   */
  app.put(
    "/api/admin/campaigns/:id/featured",
    [firebaseAuth.verifyFirebaseToken, verifyAdmin],
    controller.toggleFeaturedStatus
  );

  /**
   * Admin - Get all users
   * GET /api/admin/users
   * 
   * Query params:
   *   - userType: 'all', 'founder', 'investor' (never shows admin)
   *   - page: page number (default 1)
   *   - limit: items per page (default 20)
   */
  app.get(
    "/api/admin/users",
    [firebaseAuth.verifyFirebaseToken, verifyAdmin],
    controller.getAllUsers
  );

  /**
   * Admin - Verify or unverify an investor
   * PUT /api/admin/users/:id/verify
   * 
   * Body:
   *   - isVerified: boolean (true to verify, false to unverify)
   * 
   * Note: Only works on investor accounts
   */
  app.put(
    "/api/admin/users/:id/verify",
    [firebaseAuth.verifyFirebaseToken, verifyAdmin],
    controller.verifyInvestor
  );
};