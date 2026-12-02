import React, { createContext, useContext, useState, useEffect } from 'react';
import FirebaseAuthService from '../services/firebaseAuthService';
import { auth } from '../config/firebaseConfig';
import axios from 'axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const unsubscribe = FirebaseAuthService.onAuthStateChanged(async (firebaseUser) => {
      try {
        if (firebaseUser) {
          // Force refresh token so backend gets updated email/claims immediately
          await firebaseUser.getIdToken(true);
          
          // Reload Firebase user to get latest email verification status
          await firebaseUser.reload();
          
          // User is logged in with Firebase, fetch profile from backend
          const profile = await FirebaseAuthService.verifyToken();
          
          // If Firebase shows email verified but DB doesn't, sync it
          if (firebaseUser.emailVerified && profile && !profile?.isEmailVerified) {
            try {
              console.log('🔄 Email verified in Firebase during auth state check, syncing to backend...');
              await FirebaseAuthService.verifyEmail();
              // Refetch profile to get the updated isEmailVerified from DB
              const updatedProfile = await FirebaseAuthService.verifyToken();
              if (updatedProfile) {
                profile.isEmailVerified = updatedProfile.isEmailVerified;
              }
            } catch (syncErr) {
              console.error('Failed to sync email verification on auth state change:', syncErr);
            }
          }
          
          // Read admin claim from Firebase ID token
          const idTokenResult = await auth.currentUser.getIdTokenResult();
          const isAdmin = idTokenResult.claims.admin === true;
          
          const userWithRole = {
            ...(profile || FirebaseAuthService.getCurrentUser()),
            isAdmin,
            role: isAdmin ? 'admin' : (profile?.userType || 'investor'),
            emailVerified: firebaseUser.emailVerified
          };
          
          setUser(userWithRole);
        } else {
          // No Firebase user logged in
          setUser(null);
        }
      } catch (err) {
        console.error('Auth state change error:', err);
        setUser(null);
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
      
      // Force refresh token so backend gets updated email/claims immediately
      await auth.currentUser.getIdToken(true);
      
      // Reload Firebase user to get latest email verification status
      await auth.currentUser.reload();
      
      // If Firebase shows email verified but DB doesn't, sync it
      if (auth.currentUser.emailVerified && !loggedInUser?.isEmailVerified) {
        try {
          console.log('🔄 Email verified in Firebase, syncing to backend...');
          await FirebaseAuthService.verifyEmail();
          // Refetch profile to get the updated isEmailVerified from DB
          const updatedProfile = await FirebaseAuthService.verifyToken();
          if (updatedProfile) {
            loggedInUser.isEmailVerified = updatedProfile.isEmailVerified;
            loggedInUser.emailVerified = auth.currentUser.emailVerified;
          }
        } catch (syncErr) {
          console.error('Failed to sync email verification:', syncErr);
        }
      }
      
      // Read admin claim from Firebase ID token
      const idTokenResult = await auth.currentUser.getIdTokenResult();
      const isAdmin = idTokenResult.claims.admin === true;
      
      const userWithRole = {
        ...loggedInUser,
        isAdmin,
        role: isAdmin ? 'admin' : (loggedInUser?.userType || 'investor'),
        emailVerified: auth.currentUser.emailVerified
      };
      
      setUser(userWithRole);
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
        console.log('🔄 Syncing email verification from Firebase to backend...');
        
        const idToken = await auth.currentUser?.getIdToken(true);
        if (idToken && auth.currentUser?.emailVerified) {
          try {
            // Call backend to sync verification status
            await FirebaseAuthService.verifyEmail();
            console.log('✅ Email verification synced to backend');
            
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
            console.error('❌ Error syncing email verification:', syncErr);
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
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent"></div>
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
