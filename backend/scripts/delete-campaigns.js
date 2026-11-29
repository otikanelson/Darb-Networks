/**
 * Delete all campaigns from database
 * Usage: node delete-campaigns.js
 */

require('dotenv').config();
const db = require("../models");

async function deleteAllCampaigns() {
  try {
    console.log("🗑  Deleting all campaigns...");

    const result = await db.sequelize.query(
      'DELETE FROM campaigns',
      { type: db.sequelize.QueryTypes.DELETE }
    );

    console.log("✓ Successfully deleted all campaigns");
    console.log("Rows affected:", result);

    process.exit(0);
  } catch (error) {
    console.error("❌ Error deleting campaigns:", error.message);
    process.exit(1);
  }
}

// Connect and delete
db.sequelize.sync().then(() => {
  deleteAllCampaigns();
}).catch(err => {
  console.error("❌ Database connection error:", err.message);
  process.exit(1);
});
