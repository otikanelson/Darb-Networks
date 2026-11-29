/**
 * Clean database: Keep only admin user, delete all other users and campaigns
 * Usage: node clean-database.js
 */

require('dotenv').config();
const mysql = require('mysql2/promise');

async function cleanDatabase() {
  let connection;
  
  try {
    console.log("🔄 Connecting to TiDB...");
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
      waitForConnections: true,
      connectionLimit: 1,
      queueLimit: 0,
    });

    console.log("✅ Connected to database");

    // 1. Delete all campaigns
    console.log("🗑️  Deleting all campaigns...");
    const [campaignsResult] = await connection.execute('DELETE FROM campaigns');
    console.log(`✅ Deleted ${campaignsResult.affectedRows} campaigns`);

    // 2. Delete all users except admin
    console.log("🗑️  Deleting all users except admin...");
    const [usersResult] = await connection.execute(
      "DELETE FROM users WHERE email != ? OR id != ?",
      ['admin@darb.com', 1]
    );
    console.log(`✅ Deleted ${usersResult.affectedRows} users`);

    // 3. Verify only admin remains
    console.log("📋 Verifying database...");
    const [users] = await connection.execute("SELECT id, email, userType FROM users");
    console.log(`✅ Total users in database: ${users.length}`);
    users.forEach(user => {
      console.log(`   - ID: ${user.id}, Email: ${user.email}, Type: ${user.userType}`);
    });

    const [campaigns] = await connection.execute("SELECT COUNT(*) as count FROM campaigns");
    console.log(`✅ Total campaigns in database: ${campaigns[0].count}`);

    console.log("");
    console.log("✨ Database cleanup complete!");
    console.log("   - Admin user preserved (admin@darb.com)");
    console.log("   - All other users deleted");
    console.log("   - All campaigns deleted");

    await connection.end();
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.message);
    if (connection) await connection.end();
    process.exit(1);
  }
}

cleanDatabase();
