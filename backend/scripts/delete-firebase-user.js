/**
 * Delete a Firebase user by email
 * Usage: node delete-firebase-user.js <email>
 * Example: node delete-firebase-user.js otikanelson29@gmail.com
 */

require('dotenv').config();
const { getAuth } = require("../config/firebase");

async function deleteFirebaseUser(email) {
  try {
    if (!email) {
      console.error("❌ Email required. Usage: node delete-firebase-user.js <email>");
      process.exit(1);
    }

    console.log(`🔍 Looking for Firebase user with email: ${email}`);
    
    const auth = getAuth();
    
    // Get user by email
    const userRecord = await auth.getUserByEmail(email);
    console.log(`✅ Found user: ${userRecord.uid}`);
    
    // Delete the user
    console.log(`🗑️  Deleting Firebase user...`);
    await auth.deleteUser(userRecord.uid);
    
    console.log(`✅ Successfully deleted Firebase user: ${email}`);
    console.log("");
    console.log("You can now try to signup with this email address again.");
    
    process.exit(0);
  } catch (error) {
    if (error.code === 'auth/user-not-found') {
      console.log(`⚠️  No Firebase user found with email: ${email}`);
      console.log("The email is already available for signup.");
    } else {
      console.error("❌ Error:", error.message);
    }
    process.exit(1);
  }
}

const email = process.argv[2];
deleteFirebaseUser(email);
