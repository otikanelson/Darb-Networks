import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import UnifiedNavbar from "../components/layout/Navbars";
import Footer from "../components/layout/Footer";
import { buildApiUrl, buildImageUrl } from '../config/apiUrl';
import ApiService from '../services/apiService';
import FirebaseAuthService from '../services/firebaseAuthService';
import { getInitials } from '../utils/getInitials';
import { compressImage } from '../utils/imageCompression';
import toast from 'react-hot-toast';
import { 
  getAuth, 
  sendPasswordResetEmail, 
  verifyBeforeUpdateEmail,
  reauthenticateWithCredential,
  EmailAuthProvider,
  sendEmailVerification,
} from "firebase/auth";

import {
  User,
  Mail,
  Phone,
  Globe,
  Building,
  Shield,
  Lock,
  Save,
  Upload,
  Eye,
  EyeOff,
  Camera,
  Trash2,
  CreditCard,
  MapPin,
  AlertCircle,
  CheckCircle,
  XCircle,
} from "lucide-react";

// ── Password strength helpers ────────────────────────────────────────────────
const passwordStrength = (pw) => {
  const checks = {
    length:    pw.length >= 8,
    uppercase: /[A-Z]/.test(pw),
    lowercase: /[a-z]/.test(pw),
    number:    /\d/.test(pw),
    special:   /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pw),
  };
  const score = Object.values(checks).filter(Boolean).length;
  return { checks, score };
};

const StrengthBar = ({ score }) => {
  const colors = ['bg-red-400', 'bg-orange-400', 'bg-yellow-400', 'bg-blue-400', 'bg-primary-500'];
  const labels = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'];
  return (
    <div className="mt-2">
      <div className="flex gap-1 mb-1">
        {[1,2,3,4,5].map(i => (
          <div key={i} className={`h-1.5 flex-1   transition-all ${i <= score ? colors[score-1] : 'bg-gray-200'}`} />
        ))}
      </div>
      {score > 0 && <p className={`text-xs ${score < 3 ? 'text-red-500' : score < 5 ? 'text-yellow-600' : 'text-primary-600'}`}>{labels[score-1]}</p>}
    </div>
  );
};

const Profile = () => {
  const { user, updateUserContext, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Profile data state - only editable fields
  const [profileData, setProfileData] = useState({
    fullName: "",
    email: "",
    phoneNumber: "",
    address: "",
    companyName: "",
    investorType: "",
    organizationName: "",
    linkedinUrl: "",
  });

  // Password change state - simplified (no longer used for backend password update)
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  // Email change state - simplified (Firebase handles verification)
  const [emailData, setEmailData] = useState({
    newEmail: "",
    currentPassword: "",
  });

  // UI state
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Email verification state
  const [verificationCooldown, setVerificationCooldown] = useState(0);

  // Status states
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Editing state
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState("profile");

  // Image state
  const [profileImage, setProfileImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageUploading, setImageUploading] = useState(false);

  // Load user data on mount
  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }

    const init = async () => {
      // 1. Always load the profile first; never make it depend on the sync
      await fetchUserProfile();

      // 2. Then, in the background, sync verification if Firebase is ahead of the DB
      try {
        const auth = getAuth();
        if (!auth.currentUser) return;
        await auth.currentUser.reload();
        
        // Sync email if changed in Firebase
        if (auth.currentUser.email && user && auth.currentUser.email !== user.email) {
          console.log('📧 Email changed in Firebase. Syncing from', user.email, 'to', auth.currentUser.email);
          await FirebaseAuthService.syncEmailChange();
          await fetchUserProfile(); // refresh with new email
        }
        
        // Sync email verification status if Firebase is ahead of the DB
        if (auth.currentUser.emailVerified && !user?.isEmailVerified) {
          await auth.currentUser.getIdToken(true);
          await ApiService.post(buildApiUrl('/auth/verify-email'), {});
          await fetchUserProfile(); // refresh the "Verified" badge
        }
      } catch (err) {
        console.error('Profile sync failed:', err);
      }
    };

    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // run once on mount; depending on `user` re-runs it on every context update

  const fetchUserProfile = async () => {
    try {
      setLoading(true);
      setErrors({});

      const userData = await ApiService.get(buildApiUrl('/users/profile'));
      
      setProfileData({
        fullName: userData.fullName || '',
        email: userData.email || '',
        phoneNumber: userData.phoneNumber || '',
        address: userData.address || '',
        companyName: userData.companyName || '',
        investorType: userData.investorType || '',
        organizationName: userData.organizationName || '',
        linkedinUrl: userData.linkedinUrl || '',
        userType: userData.userType || '',
      });

      // Update the global auth context with fresh data
      if (updateUserContext) {
        updateUserContext(userData);
      }

      // Set image preview if available
      if (userData.profileImageUrl) {
        const imageUrl = buildImageUrl(userData.profileImageUrl);
        setImagePreview(imageUrl);
      }
    } catch (error) {
      console.error('Failed to load profile:', error);
      toast.error('Could not load your profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Handle profile form changes
  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Clear errors for this field
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  // Handle password form changes
  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  // Handle email form changes
  const handleEmailChange = (e) => {
    const { name, value } = e.target;
    setEmailData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  // Handle image selection
  const handleImageSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    console.log("Selected file:", file);

    // Validate file
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, image: "Image must be less than 5MB" }));
      return;
    }

    if (!["image/jpeg", "image/png", "image/jpg"].includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        image: "Only JPG and PNG formats are allowed",
      }));
      return;
    }

    // Compress the image before preview
    try {
      setImageUploading(true);
      const compressed = await compressImage(file, {
        maxSizeMB: 1.5,
        maxWidthOrHeight: 1920,
        useWebWorker: true,
        fileType: 'image/jpeg',
        quality: 0.85,
      });

      console.log("Original size:", (file.size / 1024).toFixed(2), "KB");
      console.log("Compressed size:", (compressed.size / 1024).toFixed(2), "KB");

      setProfileImage(compressed);

      // Create preview URL
      const previewUrl = URL.createObjectURL(compressed);
      console.log("Created preview URL:", previewUrl);
      setImagePreview(previewUrl);

      if (errors.image) {
        setErrors((prev) => ({ ...prev, image: null }));
      }
    } catch (error) {
      console.error("Image compression failed:", error);
      setErrors((prev) => ({
        ...prev,
        image: "Failed to compress image: " + error.message,
      }));
    } finally {
      setImageUploading(false);
    }
  };

  // Upload profile image
  const uploadProfileImage = async () => {
    if (!profileImage) return;

    try {
      setImageUploading(true);
      setErrors((prev) => ({ ...prev, image: null }));

      const result = await ApiService.uploadFiles(
        buildApiUrl('/users/profile-image'),
        { profileImage: profileImage }
      );
      
      const newImageUrl = buildImageUrl(result.profileImageUrl || result.user?.profileImageUrl);
      setImagePreview(newImageUrl);
      setProfileImage(null);

      if (result.user) {
        await updateUserContext(result.user);
      }

      toast.success('Profile image updated');
      // Refresh to verify save
      setTimeout(() => fetchUserProfile(), 1000);
    } catch (error) {
      console.error('Error uploading image:', error);
      toast.error(error.response?.data?.message || 'Failed to upload image');
      setErrors((prev) => ({ ...prev, image: error.message }));
    } finally {
      setImageUploading(false);
    }
  };

  const isFounder = user?.userType?.toLowerCase() === "founder";

  useEffect(() => {
    if (user && user.profileImageUrl && !imagePreview) {
      const imageUrl = buildImageUrl(user.profileImageUrl);
      console.log("Syncing profile image from context:", imageUrl);
      setImagePreview(imageUrl);
    }
  }, [user, user?.profileImageUrl]);



  // Delete profile image
  const deleteProfileImage = async () => {
    try {
      await ApiService.delete(buildApiUrl('/users/profile-image'));
      setImagePreview(null);
      setProfileImage(null);
      await updateUserContext({ profileImageUrl: null });
      toast.success('Profile image removed');
    } catch (error) {
      console.error('Error deleting image:', error);
      toast.error(error.response?.data?.message || 'Failed to delete image');
      setErrors((prev) => ({ ...prev, image: error.message }));
    }
  };

  // Handle profile update
  const handleProfileUpdate = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setErrors({});

      const updatedProfile = await ApiService.put(buildApiUrl('/users/profile'), profileData);
      await updateUserContext(updatedProfile);
      setIsEditing(false);
      toast.success('Profile updated successfully');
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error(error.response?.data?.message || 'Failed to update profile');
      setErrors({ general: error.message || "Failed to update profile" });
    } finally {
      setLoading(false);
    }
  };

  // Handle password update (Firebase)
  const handlePasswordUpdate = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setErrors({});

      const auth = getAuth();
      const user = auth.currentUser;

      if (!user) {
        toast.error("Not authenticated. Please log in again.");
        return;
      }

      // Reauthenticate before changing password
      if (!passwordData.currentPassword) {
        setErrors({ password: "Please enter your current password to continue" });
        setLoading(false);
        return;
      }

      try {
        const credential = EmailAuthProvider.credential(
          user.email,
          passwordData.currentPassword
        );
        await reauthenticateWithCredential(user, credential);
      } catch (reauthError) {
        setLoading(false);
        
        // Map Firebase reauthentication errors
        if (reauthError.code === "auth/wrong-password") {
          setErrors({ password: "Current password is incorrect" });
          toast.error("Current password is incorrect");
        } else if (reauthError.code === "auth/too-many-requests") {
          setErrors({ password: "Too many failed attempts. Please try again later." });
          toast.error("Too many failed attempts. Please try again later.");
        } else if (reauthError.code === "auth/user-not-found") {
          setErrors({ password: "User account not found" });
          toast.error("User account not found");
        } else {
          setErrors({ password: "Authentication failed. Please try again." });
          toast.error("Authentication failed. Please try again.");
        }
        return;
      }

      // Send password reset email via Firebase
      await sendPasswordResetEmail(auth, user.email);

      toast.success("Password reset email sent! Check your inbox to set a new password.");
      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (error) {
      console.error("Error sending password reset:", error);
      let errorMessage = "Failed to send password reset email";
      
      if (error.code === "auth/user-not-found") {
        errorMessage = "User not found";
      } else if (error.code === "auth/invalid-email") {
        errorMessage = "Invalid email address";
      } else if (error.code === "auth/too-many-requests") {
        errorMessage = "Too many requests. Please try again later.";
      }
      
      setErrors({ password: errorMessage });
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Handle send verification email
  const handleSendVerificationEmail = async () => {
    if (verificationCooldown > 0) return;
    
    try {
      setLoading(true);
      const auth = getAuth();
      const returnTo = new URLSearchParams(window.location.search).get('returnTo');
      
      console.log('📧 Sending verification email to:', auth.currentUser?.email);
      console.log('🔄 Return URL after verification:', returnTo);
      
      if (auth.currentUser) {
        // Build continue URL for Firebase to redirect back after verification
        const continueUrl = window.location.origin + (returnTo ? decodeURIComponent(returnTo) : '/profile?tab=account');
        
        console.log('📬 Verification email continue URL:', continueUrl);
        
        await sendEmailVerification(auth.currentUser, {
          url: continueUrl,
          handleCodeInApp: true,
        });
        
        console.log('✅ Verification email sent successfully');
        toast.success('✅ Verification email sent! Check your inbox.');
        setVerificationCooldown(60);
        
        // Countdown timer
        const interval = setInterval(() => {
          setVerificationCooldown(prev => {
            if (prev <= 1) {
              clearInterval(interval);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      }
    } catch (error) {
      console.error('❌ Error sending verification email:', error);
      toast.error('Failed to send verification email. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Handle email update (Firebase)
  const handleEmailUpdate = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setErrors({});

      // Email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(emailData.newEmail)) {
        setErrors({ email: "Invalid email format" });
        toast.error("Invalid email format");
        setLoading(false);
        return;
      }

      const auth = getAuth();
      const user = auth.currentUser;

      if (!user) {
        toast.error("Not authenticated. Please log in again.");
        setLoading(false);
        return;
      }

      // Reauthenticate before changing email
      if (!emailData.currentPassword) {
        setErrors({ email: "Please enter your password to continue" });
        toast.error("Password required to change email");
        setLoading(false);
        return;
      }

      try {
        const credential = EmailAuthProvider.credential(
          user.email,
          emailData.currentPassword
        );
        await reauthenticateWithCredential(user, credential);
      } catch (reauthError) {
        setLoading(false);
        
        // Map Firebase reauthentication errors
        if (reauthError.code === "auth/wrong-password") {
          setErrors({ email: "Incorrect password. Email change requires current password verification." });
          toast.error("Incorrect password");
        } else if (reauthError.code === "auth/too-many-requests") {
          setErrors({ email: "Too many failed attempts. Please try again later." });
          toast.error("Too many failed attempts. Please try again later.");
        } else if (reauthError.code === "auth/user-not-found") {
          setErrors({ email: "User account not found" });
          toast.error("User account not found");
        } else {
          setErrors({ email: "Authentication failed. Please try again." });
          toast.error("Authentication failed. Please try again.");
        }
        return;
      }

      // Send verification email to new email via Firebase
      await verifyBeforeUpdateEmail(user, emailData.newEmail);

      toast.success(`Verification email sent to ${emailData.newEmail}!\n\nCheck your inbox and click the link to confirm. After confirming, you'll need to log in again with your new email.`, {
        duration: 6000,
      });
      setEmailData({ newEmail: "", currentPassword: "" });
      
      // The email will be updated in Firebase once user verifies
      // Backend middleware will auto-sync it to MySQL on next request
    } catch (error) {
      console.error("Error updating email:", error);
      let errorMessage = "Failed to update email";
      
      if (error.code === "auth/email-already-in-use") {
        errorMessage = "Email already in use";
      } else if (error.code === "auth/invalid-email") {
        errorMessage = "Invalid email address";
      } else if (error.code === "auth/requires-recent-login") {
        errorMessage = "Please log in again before changing your email";
      } else if (error.code === "auth/too-many-requests") {
        errorMessage = "Too many requests. Please try again later.";
      }
      
      setErrors({ email: errorMessage });
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !profileData.email) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-700 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <UnifiedNavbar variant="profile" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          Profile Settings
        </h1>

        {/* Tab Navigation */}
        <div className="border-b border-gray-200 mb-8">
          <nav className="flex space-x-8">
            {["profile", "security", "account"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab
                    ? "border-primary-500 text-primary-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
                {tab === "security" && " & Password"}
                {tab === "account" && " & Email"}
              </button>
            ))}
          </nav>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              {/* Profile Image Section */}
              <div className="flex flex-col items-center mb-6">
                <div className="relative mb-4">
                  <div className="h-32 w-32   overflow-hidden bg-gray-200 flex items-center justify-center border-4 border-white shadow-lg">
                    {imagePreview ? (
                      <>
                        <img
                          src={imagePreview}
                          alt="Profile"
                          className="h-full w-full object-cover"
                          style={{ display: "block" }}
                          onLoad={(e) => {
                            console.log("✅ Image loaded in UI:", imagePreview);
                            e.target.style.display = "block";
                            e.target.nextElementSibling.style.display = "none";
                          }}
                          onError={(e) => {
                            console.error(
                              "❌ Image failed in UI:",
                              imagePreview
                            );
                            e.target.style.display = "none";
                            e.target.nextElementSibling.style.display = "flex";
                          }}
                        />
                        {/* Hidden fallback that shows if image fails */}
                        <span
                          className="text-4xl font-medium text-gray-500 absolute inset-0 flex items-center justify-center"
                          style={{ display: "none" }}
                        >
                          {getInitials(profileData.fullName, profileData.email)}
                        </span>
                      </>
                    ) : (
                      <span className="text-4xl font-medium text-gray-500">
                        {getInitials(profileData.fullName, profileData.email)}
                      </span>
                    )}
                  </div>

                  {/* Upload Controls */}
                  <div className="absolute bottom-0 right-0 flex space-x-1">
                    <label className="bg-primary-700 text-white p-2   cursor-pointer hover:bg-primary-800 transition-colors shadow-md">
                      <Camera className="h-4 w-4" />
                      <input
                        type="file"
                        className="hidden"
                        accept="image/jpeg,image/png,image/jpg"
                        onChange={handleImageSelect}
                      />
                    </label>

                    {imagePreview && (
                      <button
                        onClick={deleteProfileImage}
                        className="bg-red-600 text-white p-2   hover:bg-red-700 transition-colors shadow-md"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Upload button for selected image */}
                {profileImage && (
                  <button
                    onClick={uploadProfileImage}
                    disabled={imageUploading}
                    className="mb-4 px-4 py-2 bg-primary-700 text-white rounded-lg hover:bg-primary-800 disabled:opacity-50 flex items-center"
                  >
                    {imageUploading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 mr-2" />
                        Upload Image
                      </>
                    )}
                  </button>
                )}

                {errors.image && (
                  <div className="mb-2 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start justify-between">
                    <p className="text-sm text-red-600 flex-1">
                      {errors.image}
                    </p>
                    <button
                      onClick={() => setErrors((prev) => ({ ...prev, image: null }))}
                      className="ml-2 text-red-400 hover:text-red-600"
                      aria-label="Dismiss error"
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                  </div>
                )}

                <h2 className="text-xl font-bold text-gray-900">
                  {profileData.fullName}
                </h2>
                <p className="text-gray-500 mb-2">{profileData.email}</p>

                <div className="inline-flex items-center px-3 py-1 text-sm font-medium bg-blue-100 text-blue-800 mb-4 rounded">
                  {user?.userType === "founder"
                    ? "Founder"
                    : user?.userType === "investor"
                    ? "Investor"
                    : user?.isAdmin
                    ? "Admin"
                    : "Investor"}
                </div>
              </div>

              {/* Account Info */}
              <div className="border-t border-gray-200 pt-6">
                <h3 className="font-medium text-gray-900 mb-4">
                  Account Information
                </h3>
                <div className="space-y-3">
                  <div className="flex items-center text-sm">
                    <User className="h-5 w-5 text-gray-400 mr-3" />
                    <span className="text-gray-600">
                      Member since{" "}
                      {new Date(
                        user?.createdAt || Date.now()
                      ).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center text-sm gap-2">
                    <Mail className="h-5 w-5 text-gray-400" />
                    <span className="text-gray-600">{profileData.email}</span>
                    {(user?.emailVerified || user?.isEmailVerified) ? (
                      <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Verified</span>
                    ) : (
                      <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">Not verified</span>
                    )}
                  </div>
                  {profileData.phoneNumber && (
                    <div className="flex items-center text-sm">
                      <Phone className="h-5 w-5 text-gray-400 mr-3" />
                      <span className="text-gray-600">
                        {profileData.phoneNumber}
                      </span>
                    </div>
                  )}
                  {profileData.address && (
                    <div className="flex items-center text-sm">
                      <MapPin className="h-5 w-5 text-gray-400 mr-3" />
                      <span className="text-gray-600">
                        {profileData.address}
                      </span>
                    </div>
                  )}
                  {profileData.companyName && (
                    <div className="flex items-center text-sm">
                      <Building className="h-5 w-5 text-gray-400 mr-3" />
                      <span className="text-gray-600">
                        {profileData.companyName}
                      </span>
                    </div>
                  )}
                  {user?.userType === 'investor' && profileData.investorType && (
                    <div className="flex items-center text-sm">
                      <CreditCard className="h-5 w-5 text-gray-400 mr-3" />
                      <span className="text-gray-600">
                        {profileData.investorType.charAt(0).toUpperCase() + profileData.investorType.slice(1)} Investor
                      </span>
                    </div>
                  )}
                  {user?.userType === 'investor' && profileData.linkedinUrl && (
                    <div className="flex items-center text-sm">
                      <Globe className="h-5 w-5 text-gray-400 mr-3" />
                      <a href={profileData.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline">
                        LinkedIn Profile
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Profile Tab */}
            {activeTab === "profile" && (
              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">
                    Personal Information
                  </h2>
                  {!isEditing ? (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="px-4 py-2 bg-primary-700 text-white rounded-lg hover:bg-primary-800 transition-colors"
                    >
                      Edit Profile
                    </button>
                  ) : (
                    <button
                      onClick={() => setIsEditing(false)}
                      className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <form onSubmit={handleProfileUpdate}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    {/* Basic Information */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Full Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="fullName"
                        value={profileData.fullName}
                        onChange={handleProfileChange}
                        disabled={!isEditing}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:bg-gray-50"
                        placeholder="Your full name"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        name="phoneNumber"
                        value={profileData.phoneNumber}
                        onChange={handleProfileChange}
                        disabled={!isEditing}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:bg-gray-50"
                        placeholder="Your phone number"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Company Name
                      </label>
                      <input
                        type="text"
                        name="companyName"
                        value={profileData.companyName}
                        onChange={handleProfileChange}
                        disabled={!isEditing}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:bg-gray-50"
                        placeholder="Your company name"
                      />
                    </div>

                    {user?.userType === 'investor' && (
                      <>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Investor Type
                          </label>
                          <select
                            name="investorType"
                            value={profileData.investorType}
                            onChange={handleProfileChange}
                            disabled={!isEditing}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:bg-gray-50"
                          >
                            <option value="">Select investor type</option>
                            <option value="individual">Individual</option>
                            <option value="angel">Angel investor</option>
                            <option value="organization">Organization</option>
                          </select>
                        </div>

                        {profileData.investorType === 'organization' && (
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Organization Name
                            </label>
                            <input
                              type="text"
                              name="organizationName"
                              value={profileData.organizationName}
                              onChange={handleProfileChange}
                              disabled={!isEditing}
                              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:bg-gray-50"
                              placeholder="Your organization name"
                            />
                          </div>
                        )}

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            LinkedIn Profile URL
                          </label>
                          <input
                            type="url"
                            name="linkedinUrl"
                            value={profileData.linkedinUrl}
                            onChange={handleProfileChange}
                            disabled={!isEditing}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:bg-gray-50"
                            placeholder="https://www.linkedin.com/in/yourprofile"
                          />
                        </div>
                      </>
                    )}
                  </div>

                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Address
                    </label>
                    <textarea
                      name="address"
                      value={profileData.address}
                      onChange={handleProfileChange}
                      disabled={!isEditing}
                      rows={3}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:bg-gray-50"
                      placeholder="Your full address"
                    />
                  </div>

                  {isEditing && (
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={loading}
                        className="px-6 py-3 bg-primary-700 text-white rounded-lg hover:bg-primary-800 transition-colors disabled:opacity-50 flex items-center"
                      >
                        {loading ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save className="h-5 w-5 mr-2" />
                            Save Changes
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </form>
              </div>
            )}

            {/* Security Tab */}
            {activeTab === "security" && (
              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">
                  Security & Password
                </h2>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                  <p className="text-sm text-blue-800">
                    <Lock className="h-4 w-4 inline mr-2" />
                    For security, verify your current password before changing it. We'll send you a password reset email.
                  </p>
                </div>

                <form onSubmit={handlePasswordUpdate}>
                  {errors.password && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start justify-between">
                      <p className="text-sm text-red-600 flex-1">{errors.password}</p>
                      <button
                        type="button"
                        onClick={() => setErrors((prev) => ({ ...prev, password: null }))}
                        className="ml-2 text-red-400 hover:text-red-600"
                        aria-label="Dismiss error"
                      >
                        <XCircle className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  <div className="space-y-4 mb-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Current Password <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type={showCurrentPassword ? "text" : "password"}
                          name="currentPassword"
                          value={passwordData.currentPassword}
                          onChange={handlePasswordChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                          placeholder="Enter your current password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                          className="absolute right-3 top-2.5 text-gray-500 hover:text-gray-700"
                        >
                          {showCurrentPassword ? (
                            <EyeOff className="h-5 w-5" />
                          ) : (
                            <Eye className="h-5 w-5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const auth = getAuth();
                            await sendPasswordResetEmail(auth, auth.currentUser?.email);
                            toast.success("Password reset email sent! Check your inbox.");
                          } catch (error) {
                            toast.error("Failed to send password reset email");
                          }
                        }}
                        className="text-sm text-primary-600 hover:text-primary-700 font-medium"
                      >
                        Forgot password?
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={loading || !passwordData.currentPassword}
                      className="px-6 py-3 bg-primary-700 text-white rounded-lg hover:bg-primary-800 transition-colors disabled:opacity-50 flex items-center"
                    >
                      {loading ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                          Sending...
                        </>
                      ) : (
                        <>
                          <Lock className="h-5 w-5 mr-2" />
                          Send Password Reset Email
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Account Tab */}
            {activeTab === "account" && (
              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">
                  Account & Email Settings
                </h2>

                {/* Email Verification Section */}
                <div className="mb-8">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    Email Verification
                  </h3>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    {/* Email & Status - stack on mobile, side-by-side on desktop */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">
                          {profileData.email}
                        </p>
                        <p className="text-sm text-gray-500 mt-1">
                          {(user?.emailVerified || user?.isEmailVerified) ? (
                            <span className="flex items-center text-green-600 font-medium">
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Email Verified
                            </span>
                          ) : (
                            <span className="flex items-center text-yellow-600 font-medium">
                              <AlertCircle className="h-4 w-4 mr-1" />
                              Email Not Verified
                            </span>
                          )}
                        </p>
                      </div>
                      {/* Action buttons - stack on mobile, side-by-side on desktop */}
                      {!(user?.emailVerified || user?.isEmailVerified) && (
                        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                          <button
                            type="button"
                            onClick={handleSendVerificationEmail}
                            disabled={loading || verificationCooldown > 0}
                            className="w-full sm:w-auto px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50 transition"
                          >
                            {loading ? 'Sending...' : verificationCooldown > 0 ? `Resend (${verificationCooldown}s)` : 'Send Verification'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const auth = getAuth();
                              await auth.currentUser?.reload();
                              await updateUserContext({ syncEmailVerification: true });
                              console.log('✅ Verification status refreshed');
                            }}
                            className="w-full sm:w-auto px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition"
                          >
                            Refresh
                          </button>
                        </div>
                      )}
                    </div>
                    {!(user?.emailVerified || user?.isEmailVerified) && (
                      <p className="text-sm text-gray-600 mt-4">
                        A verification email will be sent to <span className="font-medium">{profileData.email}</span>. 
                        Click the link in the email to verify your account. {new URLSearchParams(window.location.search).get('returnTo') && 'You\'ll be returned to your campaign after verification.'}
                      </p>
                    )}
                  </div>
                </div>

                <form onSubmit={handleEmailUpdate}>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    Change Email Address
                  </h3>

                  {errors.email && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start justify-between">
                      <p className="text-sm text-red-600 flex-1">{errors.email}</p>
                      <button
                        type="button"
                        onClick={() => setErrors((prev) => ({ ...prev, email: null }))}
                        className="ml-2 text-red-400 hover:text-red-600"
                        aria-label="Dismiss error"
                      >
                        <XCircle className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  <div className="space-y-4 mb-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        New Email Address <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="email"
                        name="newEmail"
                        value={emailData.newEmail}
                        onChange={handleEmailChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        placeholder="Enter new email address"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Current Password <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type={showCurrentPassword ? "text" : "password"}
                          name="currentPassword"
                          value={emailData.currentPassword}
                          onChange={handleEmailChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                          placeholder="Enter your current password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                          className="absolute right-3 top-2.5 text-gray-500 hover:text-gray-700"
                        >
                          {showCurrentPassword ? (
                            <EyeOff className="h-5 w-5" />
                          ) : (
                            <Eye className="h-5 w-5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                    <div className="flex">
                      <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5 mr-2" />
                      <div>
                        <h4 className="text-sm font-medium text-blue-800">
                          How Email Changes Work
                        </h4>
                        <p className="text-sm text-blue-700 mt-1">
                          We'll send a verification link to your new email address. 
                          Click the link to confirm the change. Your email will be updated 
                          after you verify it.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={loading || !emailData.newEmail || !emailData.currentPassword}
                      className="px-6 py-3 bg-primary-700 text-white rounded-lg hover:bg-primary-800 transition-colors disabled:opacity-50 flex items-center"
                    >
                      {loading ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                          Sending...
                        </>
                      ) : (
                        <>
                          <Mail className="h-5 w-5 mr-2" />
                          Send Verification Email
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default Profile;
