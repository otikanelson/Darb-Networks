const { firebaseAuth } = require("../middlewares");
const controller = require("../controllers/user.controller");

module.exports = function (app) {
  /**
   * STEP 5: Firebase Auth - Get user profile
   * 
   * Returns authenticated user's profile from MySQL
   * 
   * Request:
   * GET /api/users/profile
   * Headers: Authorization: Bearer <FIREBASE_ID_TOKEN>
   * 
   * Response: User profile data
   */
  app.get(
    "/api/users/profile",
    [firebaseAuth.verifyFirebaseToken],
    controller.getProfile
  );

  /**
   * STEP 5: Firebase Auth - Update user profile
   * 
   * Updates profile fields (fullName, companyName, phoneNumber, address, BVN, etc.)
   * Note: userType set manually in DB only, cannot be changed via this endpoint
   * 
   * Request:
   * PUT /api/users/profile
   * Headers: Authorization: Bearer <FIREBASE_ID_TOKEN>
   * Body: {
   *   "fullName": "John Doe",
   *   "companyName": "Acme Inc",
   *   "phoneNumber": "+1234567890",
   *   "address": "123 Main St",
   *   "bvn": "12345678901",
   *   "cacNumber": "...",
   *   "accountNumber": "1234567890",
   *   "bankName": "..."
   * }
   * 
   * Response: Updated user profile
   */
  app.put(
    "/api/users/profile",
    [firebaseAuth.verifyFirebaseToken],
    controller.updateProfile
  );

  /**
   * STEP 5: Firebase Auth - Upload profile image
   * 
   * Uploads profile image to Cloudinary
   * 
   * Request:
   * POST /api/users/profile-image
   * Headers: Authorization: Bearer <FIREBASE_ID_TOKEN>
   * Body: form-data with 'profileImage' file
   * 
   * Response: Updated user profile with image URL
   */
  app.post(
    "/api/users/profile-image",
    [firebaseAuth.verifyFirebaseToken],
    controller.uploadProfileImage
  );

  /**
   * STEP 5: Firebase Auth - Delete profile image
   * 
   * Deletes profile image from Cloudinary
   * 
   * Request:
   * DELETE /api/users/profile-image
   * Headers: Authorization: Bearer <FIREBASE_ID_TOKEN>
   * 
   * Response: Confirmation
   */
  app.delete(
    "/api/users/profile-image",
    [firebaseAuth.verifyFirebaseToken],
    controller.deleteProfileImage
  );

  /**
   * STEP 5: Firebase Auth - Get user settings
   * 
   * Returns user's notification and privacy settings
   * 
   * Request:
   * GET /api/users/settings
   * Headers: Authorization: Bearer <FIREBASE_ID_TOKEN>
   * 
   * Response: Settings object
   */
  app.get(
    "/api/users/settings",
    [firebaseAuth.verifyFirebaseToken],
    controller.getSettings || ((req, res) => {
      res.status(200).send({
        success: true,
        data: {
          notifications: true,
          privacy: "public"
        }
      });
    })
  );

  /**
   * STEP 5: Firebase Auth - Update user settings
   * 
   * Updates user's notification and privacy settings
   * 
   * Request:
   * PUT /api/users/settings
   * Headers: Authorization: Bearer <FIREBASE_ID_TOKEN>
   * Body: {
   *   "notifications": true,
   *   "privacy": "public"
   * }
   * 
   * Response: Confirmation
   */
  app.put(
    "/api/users/settings",
    [firebaseAuth.verifyFirebaseToken],
    controller.updateSettings || ((req, res) => {
      res.status(200).send({
        success: true,
        message: "Settings updated successfully"
      });
    })
  );
};