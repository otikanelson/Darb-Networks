import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  sendEmailVerification,
  applyActionCode,
  checkActionCode,
  deleteUser as firebaseDeleteUser,
  updateProfile
} from 'firebase/auth';
import axios from 'axios';
import { auth, googleProvider, facebookProvider } from '../config/firebaseConfig';
import ApiService from './apiService';
import { API_ENDPOINTS } from '../config/apiConfig';

class FirebaseAuthService {
  /**
   * Store current user data in localStorage
   * @param {Object} user - User profile data from backend
   */
  static setCurrentUser(user) {
    localStorage.setItem('currentUser', JSON.stringify(user));
  }

  /**
   * Get current user data from localStorage
   * @returns {Object|null} User profile data or null
   */
  static getCurrentUser() {
    const user = localStorage.getItem('currentUser');
    return user && user !== 'null' ? JSON.parse(user) : null;
  }

  /**
   * Remove current user data from localStorage
   */
  static removeCurrentUser() {
    localStorage.removeItem('currentUser');
  }

  /**
   * Register a new user with Firebase and backend
   * 
   * Flow:
   * 1. Create user in Firebase (email/password)
   * 2. Get Firebase ID token
   * 3. Send token + profile data to backend
   * 4. Backend creates MySQL profile linked to Firebase UID
   * 
   * @param {Object} userData - Registration data including email, password, fullName, etc.
   * @returns {Promise<Object>} User profile from backend
   */
  static async register(userData) {
    try {
      const { email, password, fullName, companyName, phoneNumber, address, userType } = userData;

      // Step 1: Create user in Firebase
      const firebaseUserCredential = await createUserWithEmailAndPassword(auth, email, password);
      const firebaseUser = firebaseUserCredential.user;

      // Step 2: Get Firebase ID token
      const firebaseIdToken = await firebaseUser.getIdToken();

      // Step 3: Create profile on backend using raw axios (NOT ApiService)
      // to avoid token conflicts with addAuthHeader
      const backendData = {
        fullName,
        companyName: companyName || null,
        phoneNumber: phoneNumber || null,
        address: address || null,
        userType: userType || 'investor' // Default to investor for self-registration
      };

      // Use raw axios to avoid ApiService token merging issues
      const response = await axios.post(
        API_ENDPOINTS.AUTH.REGISTER,
        backendData,
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${firebaseIdToken}`
          }
        }
      );

      if (response.data && response.data.success && response.data.data) {
        const user = {
          id: response.data.data.id,
          email: response.data.data.email,
          fullName: response.data.data.fullName,
          userType: response.data.data.userType,
          companyName: response.data.data.companyName,
          phoneNumber: response.data.data.phoneNumber,
          address: response.data.data.address,
          profileImageUrl: response.data.data.profileImageUrl,
          isActive: response.data.data.isActive,
          isVerified: response.data.data.isVerified,
          isEmailVerified: response.data.data.isEmailVerified,
          createdAt: response.data.data.createdAt
        };
        this.setCurrentUser(user);
        return user;
      }
      throw new Error('Backend registration failed');
    } catch (error) {
      console.error('Registration error:', error);

      // Clean up Firebase user if backend registration fails
      const firebaseUser = auth.currentUser;
      if (firebaseUser) {
        try {
          console.log('Attempting to delete Firebase user due to backend error:', firebaseUser.uid);
          await firebaseDeleteUser(firebaseUser);
          console.log('Successfully deleted Firebase user');
        } catch (cleanupError) {
          console.error('Failed to clean up Firebase user:', cleanupError);
          // Even if cleanup fails, still throw the original error
          throw new Error(`Registration failed and cleanup error: ${cleanupError.message}`);
        }
      }

      if (error.code === 'auth/email-already-in-use') {
        throw new Error('Email already in use. Please log in instead.');
      } else if (error.code === 'auth/weak-password') {
        throw new Error('Password too weak. Please use a stronger password.');
      } else if (error.code === 'auth/invalid-email') {
        throw new Error('Invalid email address.');
      } else if (error.response?.data?.message) {
        throw new Error(error.response.data.message);
      }
      throw error;
    }
  }

  /**
   * Log in an existing user with Firebase
   * 
   * Flow:
   * 1. Authenticate with Firebase (email/password)
   * 2. Get Firebase ID token
   * 3. Send token to backend to get profile
   * 
   * Note: Token is NOT stored in localStorage. It's obtained fresh from Firebase
   * on each API request via the axios interceptor.
   * 
   * @param {Object} credentials - Login credentials (email, password)
   * @returns {Promise<Object>} User profile from backend
   */
  static async login(credentials) {
    try {
      const { email, password } = credentials;

      // Step 1: Sign in with Firebase
      const firebaseUserCredential = await signInWithEmailAndPassword(auth, email, password);
      const firebaseUser = firebaseUserCredential.user;

      // Step 2: Get Firebase ID token
      const firebaseIdToken = await firebaseUser.getIdToken();

      // Step 3: Get user profile from backend
      const headers = {
        'Authorization': `Bearer ${firebaseIdToken}`
      };

      const response = await ApiService.post(API_ENDPOINTS.AUTH.LOGIN, {}, { headers });

      // ApiService.handleResponse extracts just the data, so response is the user object
      if (response && response.id && response.email) {
        const user = {
          id: response.id,
          email: response.email,
          fullName: response.fullName,
          userType: response.userType,
          companyName: response.companyName,
          phoneNumber: response.phoneNumber,
          address: response.address,
          profileImageUrl: response.profileImageUrl,
          isActive: response.isActive,
          isVerified: response.isVerified,
          isEmailVerified: response.isEmailVerified,
          createdAt: response.createdAt
        };
        this.setCurrentUser(user);
        return user;
      }
      throw new Error('Failed to retrieve profile');
    } catch (error) {
      console.error('Login error:', error);

      if (error.code === 'auth/user-not-found') {
        throw new Error('No account found with this email.');
      } else if (error.code === 'auth/wrong-password') {
        throw new Error('Incorrect password.');
      } else if (error.code === 'auth/invalid-email') {
        throw new Error('Invalid email address.');
      } else if (error.code === 'auth/too-many-requests') {
        throw new Error('Too many login attempts. Please try again later.');
      } else if (error.response?.data?.message) {
        throw new Error(error.response.data.message);
      }
      throw error;
    }
  }

  /**
   * Verify token and get current user profile
   * Note: Token is obtained fresh from Firebase, not retrieved from localStorage
   * @returns {Promise<Object|false>} User profile or false if invalid
   */
  static async verifyToken() {
    try {
      const firebaseUser = auth.currentUser;
      if (!firebaseUser) return false;

      const firebaseIdToken = await firebaseUser.getIdToken();
      const headers = {
        'Authorization': `Bearer ${firebaseIdToken}`
      };

      const response = await ApiService.get(API_ENDPOINTS.AUTH.PROFILE, { headers });

      // ApiService.handleResponse extracts just the data, so response is the user object
      if (response && response.id && response.email) {
        const user = {
          id: response.id,
          email: response.email,
          fullName: response.fullName,
          userType: response.userType,
          companyName: response.companyName,
          phoneNumber: response.phoneNumber,
          address: response.address,
          profileImageUrl: response.profileImageUrl,
          isActive: response.isActive,
          isVerified: response.isVerified,
          isEmailVerified: response.isEmailVerified,
          createdAt: response.createdAt
        };
        this.setCurrentUser(user);
        return user;
      }
      return false;
    } catch (error) {
      console.error('Token verification error:', error);
      this.logout();
      return false;
    }
  }

  /**
   * Send email verification to current user
   * @returns {Promise<void>}
   */
  static async sendEmailVerification() {
    try {
      const firebaseUser = auth.currentUser;
      if (!firebaseUser) {
        throw new Error('No user logged in');
      }

      await sendEmailVerification(firebaseUser);
      console.log('Email verification sent');
    } catch (error) {
      console.error('Email verification error:', error);
      throw error;
    }
  }

  /**
   * Verify email after user clicks email link
   * Flow:
   * 1. User clicks email verification link from Firebase
   * 2. Frontend calls auth.currentUser.reload() to sync Firebase Auth state
   * 3. Frontend calls getIdToken(true) to get fresh token with updated claims
   * 4. Frontend sends fresh token to backend /verify-email
   * 5. Backend verifies email_verified claim in token
   * 
   * @returns {Promise<void>}
   */
  static async verifyEmail() {
    try {
      const firebaseUser = auth.currentUser;
      if (!firebaseUser) {
        throw new Error('Not authenticated');
      }

      // Reload user to sync Firebase Auth state after email verification
      await firebaseUser.reload();

      // Get fresh ID token with updated email_verified claim
      const firebaseIdToken = await firebaseUser.getIdToken(true);

      const headers = {
        'Authorization': `Bearer ${firebaseIdToken}`
      };

      const response = await ApiService.post(
        API_ENDPOINTS.AUTH.VERIFY_EMAIL,
        {},
        { headers }
      );

      if (response && response.success) {
        // Update local user data
        const currentUser = this.getCurrentUser();
        if (currentUser) {
          currentUser.isEmailVerified = true;
          this.setCurrentUser(currentUser);
        }
        return response.data;
      }
      throw new Error('Email verification failed');
    } catch (error) {
      console.error('Email verification error:', error);
      throw error;
    }
  }

  /**
   * Sync email verification status to backend
   * Called after user verifies email via Firebase link
   * Updates DB and returns updated profile
   * Gets fresh Firebase token before calling backend (forces email_verified claim update)
   */
  static async verifyEmail() {
    try {
      console.log('📡 Syncing email verification to backend...');

      // Get a fresh Firebase token BEFORE calling backend
      // This forces Firebase to issue a new token with the latest email_verified claim
      if (auth.currentUser) {
        await auth.currentUser.reload(); // Reload to get latest user data from Firebase
        const newToken = await auth.currentUser.getIdToken(true); // Force refresh token
        console.log('🔄 Fresh Firebase token obtained. Email verified in token:', auth.currentUser.emailVerified);
      }

      const response = await ApiService.post(
        API_ENDPOINTS.AUTH.VERIFY_EMAIL,
        {}
      );

      console.log('Backend response:', response);

      // ApiService.handleResponse unwraps the response, so we get the data directly
      // Backend returns { success: true, data: { id, email, ... } }
      // but ApiService extracts just the data part
      if (response && (response.id || response.email)) {
        console.log('✅ Email verification synced to backend:', response);
        return response;
      }

      // If response exists but doesn't have expected fields, log it
      if (response) {
        console.error('❌ Unexpected backend response format:', response);
      }
      throw new Error('Email verification sync failed');
    } catch (error) {
      console.error('❌ Email verification sync error:', error);
      throw error;
    }
  }

  /**
   * Log out the current user
   */
  static async logout() {
    try {
      // Sign out from Firebase
      await signOut(auth);
    } catch (error) {
      console.error('Firebase sign out error:', error);
    } finally {
      // Clear local storage regardless
      this.removeCurrentUser();
    }
  }

  /**
   * Check if user is authenticated
   * Checks if there's a currently signed-in Firebase user
   * @returns {boolean} True if user is signed in
   */
  static isAuthenticated() {
    return !!auth.currentUser && !!this.getCurrentUser();
  }

  /**
   * Listen to Firebase auth state changes
   * @param {Function} callback - Function to call with auth state
   * @returns {Function} Unsubscribe function
   */
  static onAuthStateChanged(callback) {
    return onAuthStateChanged(auth, callback);
  }

  /**
   * Get current Firebase user
   * @returns {Object|null} Firebase user object or null
   */
  static getCurrentFirebaseUser() {
    return auth.currentUser;
  }

  /**
   * Sign in with Google
   * @returns {Promise<Object>} User profile from backend or redirect to register
   */
  static async signInWithGoogle() {
    try {
      const firebaseUserCredential = await signInWithPopup(auth, googleProvider);
      const firebaseUser = firebaseUserCredential.user;

      // Get Firebase ID token (not stored, obtained fresh on each request)
      const firebaseIdToken = await firebaseUser.getIdToken();

      // Try to log in (get existing profile)
      const headers = {
        'Authorization': `Bearer ${firebaseIdToken}`
      };

      try {
        const response = await ApiService.post(
          API_ENDPOINTS.AUTH.LOGIN,
          {},
          { headers }
        );

        // ApiService.handleResponse extracts just the data, so response is the user object
        if (response && response.id && response.email) {
          const user = {
            id: response.id,
            email: response.email,
            fullName: response.fullName,
            userType: response.userType,
            companyName: response.companyName,
            phoneNumber: response.phoneNumber,
            address: response.address,
            profileImageUrl: response.profileImageUrl,
            isActive: response.isActive,
            isVerified: response.isVerified,
            isEmailVerified: response.isEmailVerified,
            createdAt: response.createdAt
          };
          this.setCurrentUser(user);
          return user;
        }
      } catch (loginError) {
        // If 401, user profile doesn't exist - redirect to registration
        if (loginError.response?.status === 401) {
          throw new Error('PROFILE_NOT_FOUND');
        }
        throw loginError;
      }

      throw new Error('Failed to retrieve profile');
    } catch (error) {
      console.error('Google sign in error:', error);
      if (error.message === 'PROFILE_NOT_FOUND') {
        throw new Error('profile_not_found');
      }
      if (error.code === 'auth/popup-closed-by-user') {
        throw new Error('Sign in cancelled.');
      } else if (error.code === 'auth/popup-blocked') {
        throw new Error('Sign in popup was blocked. Please allow popups.');
      }
      throw error;
    }
  }

  /**
   * Sign in with Facebook
   * @returns {Promise<Object>} User profile from backend
   */
  static async signInWithFacebook() {
    try {
      const firebaseUserCredential = await signInWithPopup(auth, facebookProvider);
      const firebaseUser = firebaseUserCredential.user;

      // Get Firebase ID token (not stored, obtained fresh on each request)
      const firebaseIdToken = await firebaseUser.getIdToken();

      // Create or get profile from backend
      const headers = {
        'Authorization': `Bearer ${firebaseIdToken}`
      };

      const response = await ApiService.post(
        API_ENDPOINTS.AUTH.LOGIN,
        {},
        { headers }
      );

      // ApiService.handleResponse extracts just the data, so response is the user object
      if (response && response.id && response.email) {
        const user = {
          id: response.id,
          email: response.email,
          fullName: response.fullName,
          userType: response.userType,
          companyName: response.companyName,
          phoneNumber: response.phoneNumber,
          address: response.address,
          profileImageUrl: response.profileImageUrl,
          isActive: response.isActive,
          isVerified: response.isVerified,
          isEmailVerified: response.isEmailVerified,
          createdAt: response.createdAt
        };
        this.setCurrentUser(user);
        return user;
      }
      throw new Error('Failed to retrieve profile');
    } catch (error) {
      console.error('Facebook sign in error:', error);
      if (error.code === 'auth/popup-closed-by-user') {
        throw new Error('Sign in cancelled.');
      } else if (error.code === 'auth/popup-blocked') {
        throw new Error('Sign in popup was blocked. Please allow popups.');
      }
      throw error;
    }
  }
}

export default FirebaseAuthService;
