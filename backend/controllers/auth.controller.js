const db = require("../models");
const { createUser, getUserByEmail, getAuth } = require("../config/firebase");
const User = db.user;
const { sendError } = require("../utils/http");
const { Op } = require("sequelize");

/**
 * STEP 4: Firebase Auth - Signup endpoint
 * 
 * NEW FLOW (Firebase):
 * 1. Frontend creates user in Firebase (email/password)
 * 2. Frontend gets Firebase ID token
 * 3. Frontend sends POST /api/auth/register with Firebase token + profile info
 * 4. Backend verifies token (via firebaseAuth middleware)
 * 5. Backend creates/updates MySQL user profile
 * 
 * Request body:
 * {
 *   firebaseToken: "...",  // Firebase ID token from client
 *   fullName: "John Doe",
 *   companyName: "Acme Inc",
 *   userType: "founder" or "investor",  // Set manually in DB, not from request
 *   phoneNumber: "...",
 *   address: "...",
 *   bvn: "...",
 *   nin: "...",
 *   cacNumber: "...",
 *   accountNumber: "...",
 *   bankName: "..."
 * }
 * 
 * Response: User profile + Firebase ID token
 */
exports.signup = async (req, res) => {
  try {
    // firebaseAuth middleware already verified token and set req.firebaseUid, req.userEmail
    const { fullName, companyName, phoneNumber, address, bvn, nin, cacNumber, accountNumber, bankName, userType, investorType, organizationName, linkedinUrl } = req.body;
    const firebaseUid = req.firebaseUid;
    const email = req.userEmail;

    if (!fullName) {
      return res.status(400).send({ success: false, message: "Full name is required" });
    }

    if (!email) {
      return res.status(400).send({ success: false, message: "Email not found in Firebase token" });
    }

    // Validate userType if provided: only 'founder' or 'investor' allowed, never 'admin'
    let finalUserType = "investor";  // Default
    if (userType) {
      if (userType === "admin") {
        return res.status(400).send({ success: false, message: "Invalid user type" });
      }
      if (userType === "founder" || userType === "investor") {
        finalUserType = userType;
      } else {
        return res.status(400).send({ success: false, message: "Invalid user type" });
      }
    }

    // Investor-specific validation
    if (finalUserType === "investor") {
      if (!investorType || !['individual', 'angel', 'organization'].includes(investorType)) {
        return res.status(400).send({ success: false, message: "Valid investorType is required for investors" });
      }

      if (investorType === "organization" && !organizationName?.trim()) {
        return res.status(400).send({ success: false, message: "Organization name is required when investorType is 'organization'" });
      }

      if (!linkedinUrl) {
        return res.status(400).send({ success: false, message: "LinkedIn URL is required for investors" });
      }

      if (!/^https:\/\/(www\.)?linkedin\.com\//.test(linkedinUrl)) {
        return res.status(400).send({ success: false, message: "LinkedIn URL must start with https://linkedin.com or https://www.linkedin.com" });
      }
    }

    // Check if user already has MySQL profile
    const existingUser = await User.findOne({ where: { firebase_uid: firebaseUid } });
    if (existingUser) {
      return res.status(400).send({ success: false, message: "User profile already exists" });
    }

    // Also check for duplicate email (in case user tries signup with same email after failed attempt)
    const existingEmail = await User.findOne({ where: { email } });
    if (existingEmail) {
      return res.status(400).send({ success: false, message: "Email already in use. Please log in instead." });
    }

    // Create new user in MySQL
    const user = await User.create({
      firebase_uid: firebaseUid,
      email,
      fullName,
      userType: finalUserType,
      companyName: companyName || null,
      phoneNumber: phoneNumber || null,
      address: address || null,
      bvn: bvn || null,
      nin: nin || null,
      cacNumber: cacNumber || null,
      accountNumber: accountNumber || null,
      bankName: bankName || null,
      investorType: finalUserType === "investor" ? investorType : null,
      organizationName: finalUserType === "investor" && investorType === "organization" ? organizationName : null,
      linkedinUrl: finalUserType === "investor" ? linkedinUrl : null,
      isActive: true,
      isVerified: false,
      isEmailVerified: false  // Set by email verification flow
    });

    res.status(201).send({
      success: true,
      message: "User profile created successfully!",
      data: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        userType: user.userType,
        companyName: user.companyName,
        investorType: user.investorType,
        organizationName: user.organizationName,
        linkedinUrl: user.linkedinUrl,
        isActive: user.isActive,
        isVerified: user.isVerified,
        isEmailVerified: user.isEmailVerified,
        firebaseUid: user.firebase_uid
      }
    });
  } catch (error) {
    return sendError(res, 500, "Error creating user profile.", error);
  }
};

/**
 * STEP 4: Firebase Auth - Login endpoint
 * 
 * NEW FLOW (Firebase):
 * 1. Frontend authenticates with Firebase (email/password or OAuth)
 * 2. Frontend gets Firebase ID token
 * 3. Frontend sends POST /api/auth/login with Firebase token
 * 4. Backend verifies token (via firebaseAuth middleware)
 * 5. Backend finds/creates MySQL user and returns profile
 * 
 * Request body:
 * {
 *   firebaseToken: "..."  // Firebase ID token from client
 * }
 * 
 * Response: User profile data
 * Note: Frontend handles token storage; backend verifies on each request
 */
exports.signin = async (req, res) => {
  try {
    // firebaseAuth middleware already verified token and set req.firebaseUid, req.userEmail
    const firebaseUid = req.firebaseUid;
    const email = req.userEmail;

    if (!firebaseUid || !email) {
      return res.status(400).send({
        success: false,
        message: "Firebase authentication required"
      });
    }

    // Find user in MySQL by firebase_uid
    const user = await User.findOne({ where: { firebase_uid: firebaseUid } });

    if (!user) {
      return res.status(401).send({
        success: false,
        message: "User profile not found. Please create a profile first via /api/auth/register.",
        code: "PROFILE_NOT_FOUND"
      });
    }

    if (!user.isActive) {
      return res.status(401).send({
        success: false,
        message: "Account is inactive. Please contact support."
      });
    }

    // Update last login timestamp
    await User.update({ lastLoginAt: new Date() }, { where: { id: user.id } });

    res.status(200).send({
      success: true,
      message: "Login successful",
      data: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        userType: user.userType,
        companyName: user.companyName,
        phoneNumber: user.phoneNumber,
        address: user.address,
        profileImageUrl: user.profileImageUrl,
        isActive: user.isActive,
        isVerified: user.isVerified,
        isEmailVerified: user.isEmailVerified,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    return sendError(res, 500, "Some error occurred during login.", error);
  }
};

/**
 * STEP 4: Firebase Auth - Verify token endpoint
 * 
 * Returns current user profile based on Firebase ID token
 * No body required; Firebase token verified by middleware
 * 
 * Response: User profile data
 */
exports.verifyToken = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).send({
        success: false,
        message: "Authentication required"
      });
    }

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).send({
        success: false,
        message: "User not found"
      });
    }

    res.status(200).send({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        userType: user.userType,
        companyName: user.companyName,
        phoneNumber: user.phoneNumber,
        address: user.address,
        profileImageUrl: user.profileImageUrl,
        isActive: user.isActive,
        isVerified: user.isVerified,
        isEmailVerified: user.isEmailVerified,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    return sendError(res, 500, "Error retrieving user.", error);
  }
};

/**
 * STEP 4: Firebase Auth - Verify email endpoint
 * 
 * Marks user's email as verified in MySQL (after Firebase confirms)
 * Only succeeds if Firebase token claims email_verified is true
 * 
 * Request:
 * POST /api/auth/verify-email
 * Headers: Authorization: Bearer <FIREBASE_ID_TOKEN>
 * Body: {} (empty)
 * 
 * Response: Updated user profile
 * 
 * Note: This is called AFTER Firebase confirms email verification.
 * Frontend flows:
 * 1. User clicks "Verify Email" link from Firebase email
 * 2. Firebase marks email as verified in Firebase Auth
 * 3. Frontend calls auth.currentUser.reload() then getIdToken(true)
 * 4. Frontend calls this endpoint with verified Firebase token
 * 5. Backend verifies email_verified claim and updates isEmailVerified = true
 */
exports.verifyEmail = async (req, res) => {
  try {
    const userId = req.userId;
    const firebaseUid = req.firebaseUid;

    if (!userId || !firebaseUid) {
      return res.status(401).send({
        success: false,
        message: "Authentication required"
      });
    }

    // Ask Firebase directly; always up to date, unlike the token
    const firebaseUser = await getAuth().getUser(firebaseUid);

    if (!firebaseUser.emailVerified) {
      return res.status(400).send({
        success: false,
        code: "EMAIL_NOT_VERIFIED",
        message: "Email not verified yet. Click the link in your inbox, then try again."
      });
    }

    await User.update(
      { isEmailVerified: true, emailVerifiedAt: new Date() },
      { where: { id: userId } }
    );

    const updatedUser = await User.findByPk(userId);
    return res.status(200).send({
      success: true,
      message: "Email verified",
      data: {
        id: updatedUser.id,
        email: updatedUser.email,
        isEmailVerified: updatedUser.isEmailVerified,
        emailVerifiedAt: updatedUser.emailVerifiedAt
      }
    });
  } catch (error) {
    return sendError(res, 500, "Error verifying email.", error);
  }
};

/**
 * STEP 4: Firebase Auth - Sync email change endpoint
 * 
 * Syncs email change from Firebase Auth to MySQL after user verifies new email
 * Called after verifyBeforeUpdateEmail() completes on the frontend
 * 
 * Flow:
 * 1. User changes email and verifies it in Firebase (via verifyBeforeUpdateEmail link)
 * 2. Firebase Auth updates the email address
 * 3. Frontend calls this endpoint to sync the new email to MySQL
 * 4. Backend reads email from Firebase token and updates MySQL user record
 * 
 * Request:
 * POST /api/auth/sync-email
 * Headers: Authorization: Bearer <FIREBASE_ID_TOKEN_WITH_NEW_EMAIL>
 * Body: {} (empty)
 * 
 * Response: Updated user profile
 */
exports.syncEmailChange = async (req, res) => {
  try {
    const userId = req.userId;
    const firebaseUid = req.firebaseUid;
    const newEmail = req.userEmail; // From Firebase token (always up to date)

    if (!userId || !firebaseUid || !newEmail) {
      return res.status(401).send({
        success: false,
        message: "Authentication required"
      });
    }

    // Check if email already exists for another user
    const existingUser = await User.findOne({
      where: { email: newEmail, firebase_uid: { [Op.ne]: firebaseUid } }
    });

    if (existingUser) {
      return res.status(400).send({
        success: false,
        message: "Email already in use by another account"
      });
    }

    // Update the email in MySQL
    await User.update(
      { email: newEmail },
      { where: { id: userId } }
    );

    const updatedUser = await User.findByPk(userId);
    return res.status(200).send({
      success: true,
      message: "Email updated successfully",
      data: {
        id: updatedUser.id,
        email: updatedUser.email,
        fullName: updatedUser.fullName,
        userType: updatedUser.userType,
        companyName: updatedUser.companyName,
        phoneNumber: updatedUser.phoneNumber,
        address: updatedUser.address,
        profileImageUrl: updatedUser.profileImageUrl,
        isActive: updatedUser.isActive,
        isVerified: updatedUser.isVerified,
        isEmailVerified: updatedUser.isEmailVerified,
        createdAt: updatedUser.createdAt
      }
    });
  } catch (error) {
    return sendError(res, 500, "Error syncing email change.", error);
  }
};

/**
 * STEP 4: Firebase Auth - Logout endpoint
 * 
 * Note: Firebase logout is handled on frontend (clear token from localStorage)
 * Backend doesn't store sessions, so logout is mainly informational
 * This endpoint can track logout events if needed (optional)
 * 
 * Response: Confirmation
 */
exports.logout = async (req, res) => {
  try {
    // Optional: Update lastLogoutAt timestamp for audit trail
    if (req.userId) {
      await User.update({ lastLogoutAt: new Date() }, { where: { id: req.userId } });
    }

    res.status(200).send({
      success: true,
      message: "Logged out successfully"
    });
  } catch (error) {
    return sendError(res, 500, "Error during logout.", error);
  }
};

module.exports = {
  signup: exports.signup,
  signin: exports.signin,
  verifyToken: exports.verifyToken,
  verifyEmail: exports.verifyEmail,
  syncEmailChange: exports.syncEmailChange,
  logout: exports.logout
};
