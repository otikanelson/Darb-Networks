import React, { useState, useEffect } from 'react';
import DarbLoader from '../components/DarbLoader';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { auth } from '../config/firebaseConfig';
import { Eye, EyeOff, Mail, Lock, ArrowRight, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import FirebaseAuthService from '../services/firebaseAuthService';
import { useReducedMotion } from '../animations';
import AuthLayout from '../components/layout/AuthLayout';

const GoogleIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
);

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const prefersReducedMotion = useReducedMotion();

  const navigate = useNavigate();
  const location = useLocation();
  const { login, user } = useAuth();

  useEffect(() => {
    if (location.state?.from) {
      localStorage.setItem('redirectPath', location.state.from);
    }
  }, [location]);

  const goAfterLogin = () => {
    const saved = localStorage.getItem('redirectPath');
    localStorage.removeItem('redirectPath');
    // Never "return" to an auth page: that looked like being bounced back to login
    const safe = saved && !/^\/(login|register|forgot-password|reset-password)/.test(saved) ? saved : '/dashboard';
    navigate(safe, { replace: true });
  };

  // Leave this page as soon as the app actually has the signed-in user, however it got there.
  // Previously we navigated right after sign-in, before the profile had loaded (always for Google),
  // so the next page saw "no user" for a moment and sent people back here.
  useEffect(() => {
    if (user) goAfterLogin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      await login({ email, password });
      // Navigation happens in the effect above once `user` is set
    } catch (err) {
      console.error('Login error:', err);
      if (auth.currentUser) {
        // The password was right (Firebase signed in) but loading the profile failed, usually a
        // backend cold start. Don't call it a wrong password: the session check will finish and
        // the effect above moves on. Keep the spinner going meanwhile.
        toast('Signed in. Loading your account…');
        return;
      }
      setError('Invalid email or password. Please try again.');
      toast.error('Invalid email or password. Please try again.');
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    try {
      await FirebaseAuthService.signInWithGoogle();
      // Don't navigate yet: wait for the session check to load the profile (effect above)
    } catch (err) {
      console.error('Google login error:', err);
      if (err.message === 'profile_not_found') {
        const firebaseUser = FirebaseAuthService.getCurrentFirebaseUser();
        if (firebaseUser) {
          localStorage.setItem('googleSignupData', JSON.stringify({
            email: firebaseUser.email,
            fullName: firebaseUser.displayName || '',
            profileImageUrl: firebaseUser.photoURL || '',
          }));
        }
        toast.error('Please complete your registration to continue.');
        navigate('/register');
        return;
      }
      // Prefer the server's message (e.g. the 503 reason) over axios's generic "status code 503"
      toast.error(err.response?.data?.message || err.message || 'Google sign in failed. Please try again.');
      setIsLoading(false);
    }
  };

  const fieldIn = (delay) =>
    prefersReducedMotion
      ? {}
      : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4, delay } };

  return (
    <AuthLayout
      heading="Welcome back"
      subheading="Sign in to pick up your campaigns and investments where you left off."
    >
      <div className="mb-8 text-center">
        <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">Sign in to your account</h2>
        <p className="mt-2 text-sm text-gray-600 sm:text-base">
          Don't have an account?{' '}
          <Link to="/register" className="font-medium text-primary-600 hover:text-primary-500">
            Create one now
          </Link>
        </p>
      </div>

      <form className="space-y-5" onSubmit={handleSubmit}>
        {error && (
          <motion.div
            className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4"
            initial={prefersReducedMotion ? false : { opacity: 0, y: -8 }}
            animate={prefersReducedMotion ? {} : { opacity: 1, y: 0, x: [0, -4, 4, -4, 0] }}
            transition={{ duration: 0.4 }}
          >
            <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-500" />
            <p className="text-sm text-red-800">{error}</p>
          </motion.div>
        )}

        <motion.div {...fieldIn(0)}>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-gray-700">
            Email address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="block w-full rounded-lg border border-gray-300 py-3 pl-10 pr-3 shadow-sm placeholder-gray-400 transition focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Your email address"
            />
          </div>
        </motion.div>

        <motion.div {...fieldIn(0.06)}>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="password" className="block text-sm font-medium text-gray-700">
              Password
            </label>
            <Link to="/forgot-password" className="text-sm font-medium text-primary-600 hover:text-primary-500">
              Forgot your password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="block w-full rounded-lg border border-gray-300 py-3 pl-10 pr-10 shadow-sm placeholder-gray-400 transition focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Your password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
        </motion.div>

        <motion.div {...fieldIn(0.12)} className="flex items-center">
          <input
            id="remember-me"
            name="remember-me"
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
          />
          <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700">
            Remember me
          </label>
        </motion.div>

        <motion.div {...fieldIn(0.18)}>
          <motion.button
            type="submit"
            disabled={isLoading}
            whileTap={prefersReducedMotion ? {} : { scale: 0.98 }}
            className="group flex w-full items-center justify-center rounded-lg bg-primary-600 px-4 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <DarbLoader size={20} variant="spinner" />
                Signing in...
              </>
            ) : (
              <>
                Sign in
                <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
              </>
            )}
          </motion.button>
        </motion.div>
      </form>

      <motion.div {...fieldIn(0.24)} className="mt-8">
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200" />
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="bg-white px-3 text-gray-500">Or continue with</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isLoading}
          className="mt-6 inline-flex w-full items-center justify-center gap-3 rounded-lg border border-gray-300 bg-white px-4 py-3 font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <GoogleIcon />
          Sign in with Google
        </button>
      </motion.div>
    </AuthLayout>
  );
};

export default Login;