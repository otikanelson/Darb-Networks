import React, { createContext, useContext, useState, useEffect } from 'react';
import FirebaseAuthService from '../services/firebaseAuthService';
import { auth } from '../config/firebaseConfig';
import ApiService from '../services/apiService';
import { API_ENDPOINTS } from '../config/apiConfig';
import axios from 'axios';
import DarbLoader from '../components/DarbLoader';

const AuthContext = createContext(null);

// Module-level flag: track if we've already synced email verification for this session
let emailSyncInProgress = false;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Sync email verification at most once per session
  const syncEmailVerificationOnce = async (profile) => {
    if (emailSyncInProgress || !auth.currentUser) return;
    
    // Check if we've already synced for this user in this session
    const syncKey = `emailSyncDone:${auth.currentUser.uid}`;
    if (sessionStorage.getItem(syncKey)) return;
    
    // Only sync if Firebase shows verified but DB doesn't
    if (!auth.currentUser.emailVerified || profile?.isEmailVerified) return;
    
    emailSyncInProgress = true;
    try {
      await auth.currentUser.getIdToken(true);
      await ApiService.post(API_ENDPOINTS.AUTH.VERIFY_EMAIL, {});
      sessionStorage.setItem(syncKey, 'true');
      
      // Update context to reflect verification
      setUser(prev => prev ? { ...prev, isEmailVerified: true } : null);
    } catch (err) {
      // Don't log out on rate limit or server errors; just skip the sync
      const is401 = err.response?.status === 401;
      const is403 = err.response?.status === 403;
      
      if (is401 || is403) {
        // Auth failed; will be handled by verifyToken
        console.error('Email verification sync failed (auth error):', err);
      } else {
        // Rate limit, server error, timeout, etc.     just log and continue
        console.debug('Email verification sync skipped (non-auth error):', err.message);
      }
    } finally {
      emailSyncInProgress = false;
    }
  };

  useEffect(() => {
    const unsubscribe = FirebaseAuthService.onAuthStateChanged(async (firebaseUser) => {
      try {
        if (firebaseUser) {
          await firebaseUser.getIdToken(true);
          await firebaseUser.reload();
          
          // Retry the profile fetch: a cold-starting backend or a token refresh racing with
          // login() can fail the first attempt, and that used to log people out (see catch below).
          // verifyToken() returns false (it doesn't throw) when the request fails.
          let profile = false;
          for (let attempt = 0; attempt < 3 && !profile; attempt++) {
            if (attempt > 0) await new Promise((r) => setTimeout(r, 800 * attempt));
            if (!auth.currentUser) break; // signed out meanwhile (e.g. a real 401)
            profile = await FirebaseAuthService.verifyToken();
          }

          if (!profile) {
            // Still signed in to Firebase but the profile couldn't load (backend asleep / flaky).
            // Keep the user login() already set, or the last cached profile, instead of logging out.
            const cached = FirebaseAuthService.getCurrentUser();
            // The admin flag lives in the Firebase token, which we can read without the backend.
            // (Hard-coding false here made admins bounce between /admin and /dashboard forever.)
            let tokenIsAdmin = false;
            try {
              tokenIsAdmin = (await firebaseUser.getIdTokenResult()).claims.admin === true;
            } catch { /* keep false */ }
            setUser((prev) => prev || (cached?.userType ? {
              ...cached,
              isAdmin: tokenIsAdmin,
              role: tokenIsAdmin ? 'admin' : cached.userType,
              emailVerified: firebaseUser.emailVerified,
            } : null));
            return;
          }
          
          const idTokenResult = await auth.currentUser.getIdTokenResult();
          const isAdmin = idTokenResult.claims.admin === true;
          
          const userWithRole = {
            ...(profile || FirebaseAuthService.getCurrentUser()),
            isAdmin,
            role: isAdmin ? 'admin' : (profile?.userType || 'investor'),
            emailVerified: firebaseUser.emailVerified
          };
          
          setUser(userWithRole);
          
          // Attempt sync once per session
          await syncEmailVerificationOnce(profile);
        } else {
          setUser(null);
        }
      } catch (err) {
        console.error('Auth state change error:', err);
        // Only clear the user if Firebase is actually signed out. If Firebase still has a session
        // (e.g. login() already set the user, or the profile request just failed), keep what we
        // have. Clearing it here sent freshly logged-in users back to /login.
        if (!auth.currentUser) setUser(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const register = async (userData) => {
    try {
      setLoading(true);
      setError(null);
      const newUser = await FirebaseAuthService.register(userData);
      setUser(newUser);
      return newUser;
    } catch (err) {
      const errorMessage = err.message || 'Registration failed';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const login = async (credentials) => {
    try {
      setError(null);
      const loggedInUser = await FirebaseAuthService.login(credentials);
      
      await auth.currentUser.getIdToken(true);
      await auth.currentUser.reload();
      
      const idTokenResult = await auth.currentUser.getIdTokenResult();
      const isAdmin = idTokenResult.claims.admin === true;
      
      const userWithRole = {
        ...loggedInUser,
        isAdmin,
        role: isAdmin ? 'admin' : (loggedInUser?.userType || 'investor'),
        emailVerified: auth.currentUser.emailVerified
      };
      
      setUser(userWithRole);
      
      // Attempt sync once per session
      await syncEmailVerificationOnce(loggedInUser);
      
      return userWithRole;
    } catch (err) {
      let errorMessage = 'Login failed';
      
      if (axios.isAxiosError(err)) {
        if (err.response?.data?.message) {
          errorMessage = err.response.data.message;
        } else if (err.request) {
          errorMessage = 'Network error. Please check your connection.';
        }
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
      throw err;
    }
  };

  const logout = async () => {
    try {
      await FirebaseAuthService.logout();
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setUser(null);
    }
  };

  const updateUserContext = async (updatedData) => {
    try {
      if (updatedData && updatedData.syncEmailVerification) {
        // User clicked "I've verified" - sync Firebase email status to backend
        console.log(' °Å¸    ž Syncing email verification from Firebase to backend...');
        
        const idToken = await auth.currentUser?.getIdToken(true);
        if (idToken && auth.currentUser?.emailVerified) {
          try {
            // Call backend to sync verification status
            await FirebaseAuthService.verifyEmail();
            console.log('  Å“    Email verification synced to backend');
            
            // Refetch profile to get updated data from DB
            const updatedProfile = await FirebaseAuthService.verifyToken();
            const idTokenResult = await auth.currentUser.getIdTokenResult();
            const isAdmin = idTokenResult.claims.admin === true;
            
            // Use the userType from the database as the source of truth
            const userWithRole = {
              ...updatedProfile,
              isAdmin,
              role: updatedProfile?.userType || 'investor', // Use DB userType, not Firebase claims
              emailVerified: auth.currentUser.emailVerified,
              isEmailVerified: updatedProfile.isEmailVerified
            };
            
            setUser(userWithRole);
            FirebaseAuthService.setCurrentUser(userWithRole);
            return userWithRole;
          } catch (syncErr) {
            console.error('  Å’ Error syncing email verification:', syncErr);
            throw syncErr;
          }
        }
      } else if (user && updatedData) {
        const updatedUser = { ...user, ...updatedData };
        setUser(updatedUser);
        FirebaseAuthService.setCurrentUser(updatedUser);
        return updatedUser;
      }
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const getUserData = () => {
    if (!user) return null;
    return { ...user, id: user.id };
  };

  const isAuthenticated = React.useCallback(() => !!user, [user]);

  // Memoize the context value to prevent unnecessary re-renders
  const contextValue = React.useMemo(() => ({
    user,
    login,
    logout,
    register,
    isAuthenticated,
    updateUserContext,
    error,
    loading
  }), [user, login, logout, register, isAuthenticated, updateUserContext, error, loading]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <DarbLoader size={48} variant="spinner" />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};