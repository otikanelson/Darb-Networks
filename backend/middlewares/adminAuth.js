const db = require("../models");
const User = db.user;

// Verify admin role - requires BOTH Firebase custom claim AND MySQL userType to be admin
exports.verifyAdmin = async (req, res, next) => {
  try {
    const userId = req.userId;
    const isAdminClaim = req.isAdminClaim; // From Firebase custom claims
    const userType = req.userType; // From MySQL

    if (!userId) {
      return res.status(401).send({
        success: false,
        message: "Authentication required"
      });
    }

    // Require BOTH: Firebase claim AND MySQL userType
    if (isAdminClaim !== true || userType !== 'admin') {
      console.log("❌ Admin access denied for user:", userId, {
        isAdminClaim,
        userType
      });
      return res.status(403).send({
        success: false,
        message: "Admin access required"
      });
    }

    next();
  } catch (error) {
    console.error('❌ Admin verification error:', error.message);
    res.status(500).send({
      success: false,
      message: "Error verifying admin status"
    });
  }
};