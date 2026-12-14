const { verifyIdToken, getUserByEmail, getAuth } = require("../config/firebase");
const db = require("../models");
const User = db.user;

/**
 * Middleware: Verify Firebase ID token and attach user to request
 * Required middleware - returns 403 if no token, 401 if invalid
 * Sets req.userId (MySQL user ID), req.firebaseUid, req.emailVerified on success
 * Returns 503 if authentication service fails to load
 */
const verifyFirebaseToken = async (req, res, next) => {
  try {
    // Extract token from Authorization header or x-access-token
    let token = req.headers["x-access-token"] || req.headers["authorization"];

    // Remove 'Bearer ' prefix if present
    if (token && token.startsWith("Bearer ")) {
      token = token.slice(7);
    }

    if (!token) {
      return res.status(403).send({
        message: "No token provided!"
      });
    }

    // 1) Verify the token. Only a failure HERE means the session is invalid (401).
    let decodedToken;
    try {
      decodedToken = await verifyIdToken(token);
    } catch (firebaseError) {
      if (firebaseError.message && firebaseError.message.includes('Authentication service unavailable')) {
        console.error(' Auth library failed:', firebaseError.message);
        return res.status(503).json({ success: false, message: "Authentication service unavailable" });
      }
      return res.status(401).send({
        message: "Unauthorized! Invalid or expired token.",
        error: firebaseError.message
      });
    }

    // 2) Database work. Failures here (e.g. TiDB waking up on a cold start) used to be reported
    // as 401 "invalid token", and the frontend signs people out on 401, so a database hiccup
    // logged users out right after a successful login. They now return 503: try again, stay signed in.
    try {
      const firebaseUid = decodedToken.uid;

      // Look up user in MySQL by firebase_uid
      const user = await User.findOne({
        where: { firebase_uid: firebaseUid }
      });

      if (!user) {
        return res.status(401).send({
          message: "User not found in database. Profile creation may be needed."
        });
      }

      // Keep MySQL email in sync with Firebase (e.g. after verifyBeforeUpdateEmail)
      if (decodedToken.email && decodedToken.email !== user.email) {
        const taken = await User.findOne({ where: { email: decodedToken.email } });
        if (!taken) {
          await user.update({
            email: decodedToken.email,
            isEmailVerified: decodedToken.email_verified === true,
            emailVerifiedAt: decodedToken.email_verified ? new Date() : user.emailVerifiedAt
          });
          console.log(' Auto-synced email from Firebase:', user.email, '', decodedToken.email);
        } else if (taken.id !== user.id) {
          console.warn(`Email sync skipped: ${decodedToken.email} already used by user ${taken.id}`);
        }
      }

      // Attach user info to request
      req.userId = user.id;
      req.firebaseUid = firebaseUid;
      req.userEmail = user.email;
      req.userType = user.userType; // founder, investor, or admin
      req.emailVerified = decodedToken.email_verified || false;
      req.isAdminClaim = decodedToken.admin === true; // Custom claim from Firebase
      req.authTime = decodedToken.auth_time;

      // If Firebase says email is verified but MySQL doesn't, update MySQL
      if (req.emailVerified && !user.isEmailVerified) {
        await User.update({ isEmailVerified: true, emailVerifiedAt: new Date() }, { where: { id: user.id } });
        console.log(' Synced email verification from Firebase to DB for user:', user.email);
      }

      return next();
    } catch (dbError) {
      console.error("Auth lookup failed (database):", dbError.message);
      // Include the database error CODE (e.g. ER_BAD_FIELD_ERROR, ETIMEDOUT) so the cause is
      // visible from the browser. Codes contain no data or SQL, so they're safe to expose.
      const code = dbError.original?.code || dbError.parent?.code || dbError.code || dbError.name;
      return res.status(503).send({
        success: false,
        message: `Service temporarily unavailable (${code || 'database error'}). Please try again.`,
        code,
      });
    }
  } catch (error) {
    console.error("Token verification error:", error.message);
    return res.status(503).send({
      success: false,
      message: "Service temporarily unavailable. Please try again.",
    });
  }
};

/**
 * Middleware: Verify Firebase ID token but don't require matching MySQL profile
 * Useful for endpoints that allow unregistered Firebase users (e.g., profile creation)
 * Sets req.firebaseUid on success; req.userId is undefined if no MySQL user found
 * Returns 503 if authentication service fails to load
 */
const verifyFirebaseTokenAllowNoProfile = async (req, res, next) => {
  try {
    // Extract token from Authorization header or x-access-token
    let token = req.headers["x-access-token"] || req.headers["authorization"];

    // Remove 'Bearer ' prefix if present
    if (token && token.startsWith("Bearer ")) {
      token = token.slice(7);
    }

    if (!token) {
      console.warn(' No Firebase token provided to verifyFirebaseTokenAllowNoProfile');
      return res.status(403).send({
        message: "No token provided!"
      });
    }

    // Verify Firebase ID token
    console.log(' Verifying Firebase token (allow no profile)...');

    try {
      const decodedToken = await verifyIdToken(token);
      const firebaseUid = decodedToken.uid;
      console.log(' Firebase token verified, UID:', firebaseUid);

      // Try to find user in MySQL, but don't fail if not found
      const user = await User.findOne({
        where: { firebase_uid: firebaseUid }
      });

      // Attach available info to request
      req.firebaseUid = firebaseUid;
      req.userEmail = decodedToken.email || null;
      req.emailVerified = decodedToken.email_verified || false;

      if (user) {
        req.userId = user.id;
        req.userType = user.userType;
        console.log(' User found in database:', user.email);

        // Keep MySQL email in sync with Firebase (e.g. after verifyBeforeUpdateEmail)
        if (decodedToken.email && decodedToken.email !== user.email) {
          const taken = await User.findOne({ where: { email: decodedToken.email } });
          if (!taken) {
            await user.update({
              email: decodedToken.email,
              isEmailVerified: decodedToken.email_verified === true,
              emailVerifiedAt: decodedToken.email_verified ? new Date() : user.emailVerifiedAt
            });
            console.log(' Auto-synced email from Firebase:', user.email, '', decodedToken.email);
          } else if (taken.id !== user.id) {
            console.warn(`Email sync skipped: ${decodedToken.email} already used by user ${taken.id}`);
          }
        }

        // If Firebase says email is verified but MySQL doesn't, update MySQL
        if (req.emailVerified && !user.isEmailVerified) {
          await User.update({ isEmailVerified: true, emailVerifiedAt: new Date() }, { where: { id: user.id } });
          console.log(' Synced email verification from Firebase to DB for user:', user.email);
        }
      } else {
        console.log(' User not in database (new signup):', decodedToken.email);
      }

      next();
    } catch (firebaseError) {
      // Check if this is an auth library failure
      if (firebaseError.message && firebaseError.message.includes('Authentication service unavailable')) {
        console.error(' Auth library failed:', firebaseError.message);
        return res.status(503).json({
          success: false,
          message: "Authentication service unavailable"
        });
      }
      throw firebaseError;
    }
  } catch (error) {
    console.error(" Firebase token verification error:", error.message);
    console.error("Error code:", error.code);
    console.error("Full error:", error);
    return res.status(401).send({
      message: "Unauthorized! Invalid or expired token.",
      error: error.message,
      code: error.code
    });
  }
};

/**
 * Middleware: Optional Firebase token verification
 * Does not reject if no token; sets req.userId and req.firebaseUid if valid token present
 * Useful for endpoints that work for both authenticated and guest users
 * Gracefully handles auth library failures by treating as unauthenticated
 */
const optionalFirebaseToken = async (req, res, next) => {
  try {
    // Extract token from Authorization header or x-access-token
    let token = req.headers["x-access-token"] || req.headers["authorization"];

    // Remove 'Bearer ' prefix if present
    if (token && token.startsWith("Bearer ")) {
      token = token.slice(7);
    }

    // If no token, continue without authentication
    if (!token) {
      return next();
    }

    try {
      // Try to verify Firebase ID token
      const decodedToken = await verifyIdToken(token);
      const firebaseUid = decodedToken.uid;

      // Try to find user in MySQL
      const user = await User.findOne({
        where: { firebase_uid: firebaseUid }
      });

      // Attach available info to request
      req.firebaseUid = firebaseUid;
      req.userEmail = decodedToken.email || null;

      if (user) {
        req.userId = user.id;
        req.userType = user.userType;
      }

      next();
    } catch (firebaseError) {
      // If auth library fails, treat as unauthenticated (don't fail the request)
      if (firebaseError.message && firebaseError.message.includes('Authentication service unavailable')) {
        console.warn(' Auth service unavailable, proceeding unauthenticated');
        return next();
      }
      // For other verification errors, also treat as unauthenticated
      throw firebaseError;
    }
  } catch (error) {
    // Log error but don't reject; treat as unauthenticated
    console.warn("Optional Firebase token verification failed:", error.message);
    next();
  }
};

/**
 * Middleware: Verify Firebase token AND email verification status
 * Ensures user has verified their email before accessing endpoint
 * Required middleware - returns 403 if email not verified
 * Checks Firebase directly (source of truth) and auto-fixes DB if mismatch found
 */
const requireVerifiedEmail = async (req, res, next) => {
  try {
    if (!req.userId || !req.firebaseUid) {
      return res.status(401).send({
        message: "Authentication required. Use verifyFirebaseToken middleware first."
      });
    }

    const user = await User.findByPk(req.userId);

    if (!user) {
      return res.status(401).send({
        message: "User not found."
      });
    }

    // If database says unverified, check Firebase directly (authoritative source)
    if (!user.isEmailVerified) {
      try {
        const fbUser = await getAuth().getUser(req.firebaseUid);
        if (fbUser.emailVerified) {
          // Firebase says verified - fix the database
          await User.update({ isEmailVerified: true, emailVerifiedAt: new Date() }, { where: { id: user.id } });
          console.log(' Auto-fixed email verification mismatch for user:', user.email);
          return next();
        }
      } catch (fbError) {
        console.error('Error checking Firebase for email verification:', fbError.message);
      }

      // Firebase also says unverified or we couldn't check Firebase
      return res.status(403).send({
        message: "Please verify your email first."
      });
    }

    // Database says verified - proceed
    next();
  } catch (error) {
    console.error("Email verification check error:", error.message);
    return res.status(500).send({
      message: "Internal server error while checking email verification status.",
      error: error.message
    });
  }
};

/**
 * Middleware factory: Require recent login (password entry or re-authentication)
 * Returns 403 if auth_time is older than maxAgeSeconds
 * Uses 403 instead of 401 to prevent ApiService from auto-retrying with refreshed token
 * (refreshed tokens keep the same auth_time, so retry would be pointless)
 */
const requireRecentLogin = (maxAgeSeconds = 300) => (req, res, next) => {
  const authTime = Number(req.authTime);

  if (!authTime || Date.now() / 1000 - authTime > maxAgeSeconds) {
    return res.status(403).send({
      success: false,
      code: 'REAUTH_REQUIRED',
      message: 'Please confirm your password and try again.'
    });
  }

  next();
};

// Export the middleware functions
module.exports = {
  verifyFirebaseToken,
  verifyFirebaseTokenAllowNoProfile,
  optionalFirebaseToken,
  requireVerifiedEmail,
  requireRecentLogin
};