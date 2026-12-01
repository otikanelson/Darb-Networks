const db = require("../models");
const { createUser, getUserByEmail } = require("../config/firebase");
const User = db.user;
const { sendError } = require("../utils/http");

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
    const { fullName, companyName, phoneNumber, address, bvn, nin, cacNumber, accountNumber, bankName, userType } = req.body;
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
    if (!userId) {
      return res.status(401).send({
        success: false,
        message: "Authentication required"
      });
    }

    // Check if Firebase token claims email is verified
    if (!req.emailVerified) {
      return res.status(400).send({
        success: false,
        message: "Email not verified yet. Please click the verification link in your email first."
      });
    }

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).send({
        success: false,
        message: "User not found"
      });
    }

    // Update email verification status
    await User.update({ isEmailVerified: true, emailVerifiedAt: new Date() }, { where: { id: userId } });

    // Fetch updated user
    const updatedUser = await User.findByPk(userId);

    res.status(200).send({
      success: true,
      message: "Email verified successfully!",
      data: {
        id: updatedUser.id,
        email: updatedUser.email,
        fullName: updatedUser.fullName,
        isEmailVerified: updatedUser.isEmailVerified,
        createdAt: updatedUser.createdAt
      }
    });
  } catch (error) {
    return sendError(res, 500, "Error verifying email.", error);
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
  logout: exports.logout
};
