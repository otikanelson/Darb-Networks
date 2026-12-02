#!/usr/bin/env node

/**
 * Admin Role Promotion Script
 * Usage: node scripts/make-admin.js <email> [--revoke] [--force]
 * 
 * Examples:
 *   node scripts/make-admin.js admin@example.com          # Promote to admin
 *   node scripts/make-admin.js admin@example.com --revoke   # Revoke admin (requires --force if last admin)
 *   node scripts/make-admin.js admin@example.com --revoke --force  # Force revoke last admin
 */

require('dotenv').config();
const db = require("../models");
const { getUserByEmail, getAuth } = require("../config/firebase");

const args = process.argv.slice(2);
const email = args[0];
const isRevoke = args.includes('--revoke');
const isForce = args.includes('--force');

async function main() {
  try {
    // Validate arguments
    if (!email) {
      console.error('❌ Email required. Usage: node scripts/make-admin.js <email> [--revoke] [--force]');
      process.exit(1);
    }

    if (!email.includes('@')) {
      console.error('❌ Invalid email format');
      process.exit(1);
    }

    console.log(`\n🔐 Admin Role Management Script`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`Email: ${email}`);
    console.log(`Action: ${isRevoke ? 'REVOKE' : 'PROMOTE'}`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

    // 1. Look up Firebase user
    console.log('📱 Looking up Firebase user...');
    const firebaseUser = await getUserByEmail(email);

    if (!firebaseUser) {
      console.error('❌ User not found in Firebase');
      console.error('   → Sign up on the site first: https://darb-network.com/signup\n');
      process.exit(1);
    }

    console.log(`✅ Firebase user found: ${firebaseUser.uid}`);

    // 2. Check email verification
    if (!firebaseUser.emailVerified) {
      console.error('❌ Email not verified in Firebase');
      console.error('   → User must verify email first at https://darb-network.com\n');
      process.exit(1);
    }

    console.log('✅ Email verified');

    // 3. Look up MySQL user
    console.log('💾 Looking up MySQL user...');
    const [dbUser] = await db.sequelize.query(
      'SELECT id, firebase_uid, userType FROM users WHERE firebase_uid = ?',
      {
        replacements: [firebaseUser.uid],
        type: db.sequelize.QueryTypes.SELECT
      }
    );

    if (!dbUser) {
      console.error('❌ User profile not found in MySQL');
      console.error('   → User must log in on the site once first\n');
      process.exit(1);
    }

    console.log(`✅ MySQL user found: ID ${dbUser.id}, current type: ${dbUser.userType}`);

    // 4. Get current claims
    const auth = getAuth();
    const idTokenResult = await auth.createCustomToken(firebaseUser.uid);

    // Get current claims by creating a session and reading them
    // For now, we'll handle claims in both directions
    let existingClaims = {};
    try {
      const currentUser = await auth.getUser(firebaseUser.uid);
      existingClaims = currentUser.customClaims || {};
    } catch (err) {
      console.log('⚠️  Could not read existing claims, proceeding with fresh set');
    }

    if (isRevoke) {
      // REVOKE: Remove admin claim and revert to investor
      console.log('\n🔽 REVOKING admin role...\n');

      // Check if this is the last admin
      const [adminCount] = await db.sequelize.query(
        'SELECT COUNT(*) as count FROM users WHERE userType = "admin"',
        { type: db.sequelize.QueryTypes.SELECT }
      );

      if (adminCount.count <= 1 && !isForce) {
        console.error('❌ Cannot revoke the LAST admin without --force flag');
        console.error('   Usage: node scripts/make-admin.js <email> --revoke --force\n');
        process.exit(1);
      }

      if (adminCount.count <= 1 && isForce) {
        console.warn('⚠️  WARNING: Revoking the last admin. Use --force to confirm.\n');
      }

      // Remove admin claim
      const newClaims = { ...existingClaims };
      delete newClaims.admin;

      console.log('  → Removing admin custom claim from Firebase...');
      await auth.setCustomUserClaims(firebaseUser.uid, newClaims);

      console.log('  → Reverting userType to "investor" in MySQL...');
      await db.sequelize.query(
        'UPDATE users SET userType = ? WHERE firebase_uid = ?',
        {
          replacements: ['investor', firebaseUser.uid],
          type: db.sequelize.QueryTypes.UPDATE
        }
      );

      console.log('  → Revoking refresh tokens to end active sessions...');
      await auth.revokeRefreshTokens(firebaseUser.uid);

      console.log('\n✅ Admin role revoked successfully');
      console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      console.log(`Email:       ${email}`);
      console.log(`UID:         ${firebaseUser.uid}`);
      console.log(`Previous:    admin`);
      console.log(`New:         investor`);
      console.log(`Sessions:    revoked (must log in again)`);
      console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

    } else {
      // PROMOTE: Add admin claim and set userType to admin
      console.log('\n🔼 PROMOTING to admin role...\n');

      // Set admin claim
      const newClaims = { ...existingClaims, admin: true };

      console.log('  → Adding admin custom claim to Firebase...');
      await auth.setCustomUserClaims(firebaseUser.uid, newClaims);

      console.log('  → Setting userType to "admin" in MySQL...');
      await db.sequelize.query(
        'UPDATE users SET userType = ? WHERE firebase_uid = ?',
        {
          replacements: ['admin', firebaseUser.uid],
          type: db.sequelize.QueryTypes.UPDATE
        }
      );

      console.log('  → Revoking refresh tokens to end active sessions...');
      await auth.revokeRefreshTokens(firebaseUser.uid);

      console.log('\n✅ Admin role granted successfully');
      console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      console.log(`Email:       ${email}`);
      console.log(`UID:         ${firebaseUser.uid}`);
      console.log(`Previous:    ${dbUser.userType}`);
      console.log(`New:         admin`);
      console.log(`Sessions:    revoked (must log in again)`);
      console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      console.log(`\nℹ️  User must log in again to get the new role.\n`);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    if (process.env.NODE_ENV === 'development') {
      console.error(error);
    }
    process.exit(1);
  }
}

main().finally(() => {
  // Force exit after script completes (Firebase keeps connections open)
  process.exit(0);
});
