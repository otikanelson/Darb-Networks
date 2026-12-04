import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, Mail, Lock, ArrowRight, AlertCircle, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import FirebaseAuthService from '../services/firebaseAuthService';
import { MilestonePath, Stagger, useReducedMotion } from '../animations';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const prefersReducedMotion = useReducedMotion();

  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  // Check for redirect path in URL state
  useEffect(() => {
    if (location.state?.from) {
      localStorage.setItem('redirectPath', location.state.from);
    }
  }, [location]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setIsLoading(true);
    
    console.log('Submitting login form with:', { email, password: '******' });

    try {
      await login({ email, password });
      
      // If login succeeds, navigate to dashboard
      const redirectPath = localStorage.getItem('redirectPath');
      if (redirectPath) {
        localStorage.removeItem('redirectPath');
        navigate(redirectPath);
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('Invalid email or password. Please try again.');
      toast.error('Invalid email or password. Please try again.');
      setIsLoading(false);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    try {
      await FirebaseAuthService.signInWithGoogle();
      const redirectPath = localStorage.getItem('redirectPath');
      if (redirectPath) {
        localStorage.removeItem('redirectPath');
        navigate(redirectPath);
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      console.error('Google login error:', err);
      
      // If profile not found, redirect to register with Google data
      if (err.message === 'profile_not_found') {
        // Store the Firebase data for the register page
        const firebaseUser = FirebaseAuthService.getCurrentFirebaseUser();
        if (firebaseUser) {
          localStorage.setItem('googleSignupData', JSON.stringify({
            email: firebaseUser.email,
            fullName: firebaseUser.displayName || '',
            profileImageUrl: firebaseUser.photoURL || ''
          }));
        }
        toast.error('Please complete your registration to continue.');
        navigate('/register');
        return;
      }
      
      toast.error(err.message || 'Google sign in failed. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left side - Image */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-r from-primary-700 to-primary-900 p-8 xl:p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary-800/95 to-primary-900/90" />
        <img 
          src="/assets/featured-bg.png" 
          alt="Background Pattern" 
          className="absolute inset-0 w-full h-full object-cover opacity-10"
        />
        
        {/* MilestonePath Animation - 6s loop, 10% opacity, horizontal */}
        <motion.div
          className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none"
          initial={prefersReducedMotion ? { opacity: 0.1 } : { opacity: 0.1 }}
          animate={prefersReducedMotion ? { opacity: 0.1 } : { opacity: 0.1 }}
        >
          <motion.div
            animate={prefersReducedMotion ? { rotate: 0 } : { rotate: 360 }}
            transition={{
              duration: 6,
              repeat: Infinity,
              ease: 'linear'
            }}
            style={{ transformOrigin: 'center' }}
          >
            <svg width="300" height="300" viewBox="0 0 300 300" className="text-white">
              <motion.path
                d="M 150 50 L 150 150 L 100 200 L 200 200 L 150 150"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
                initial={prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
                animate={prefersReducedMotion ? { pathLength: 1 } : { pathLength: 1 }}
                transition={{ duration: prefersReducedMotion ? 0 : 1.5, ease: 'easeInOut' }}
              />
              {/* Dots for milestone effect */}
              <motion.circle cx="150" cy="50" r="6" fill="currentColor" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.1, duration: 0.4 }} />
              <motion.circle cx="150" cy="150" r="6" fill="currentColor" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, duration: 0.4 }} />
              <motion.circle cx="100" cy="200" r="6" fill="currentColor" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3, duration: 0.4 }} />
              <motion.circle cx="200" cy="200" r="6" fill="currentColor" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.4, duration: 0.4 }} />
            </svg>
          </motion.div>
        </motion.div>
        
        <div className="relative z-10 flex flex-col justify-between h-full">
          <div>
            <img 
              src="/assets/Logo.png" 
              alt="Logo" 
              className="h-12 xl:h-16 w-auto mb-8 xl:mb-12"
            />
            <h1 className="text-3xl xl:text-4xl font-bold text-white mb-4 xl:mb-6">Welcome Back</h1>
            <p className="text-primary-100 text-base xl:text-lg max-w-md">
              A concept platform connecting African founders with investors.
            </p>
          </div>
          <motion.div 
            className="bg-white/10 backdrop-blur-sm p-5 xl:p-6 rounded-xl"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            transition={{ delay: prefersReducedMotion ? 0 : 0.5, duration: 0.6 }}
          >
            <p className="text-white italic text-sm xl:text-base">
              "Connect with investors who share your vision and understand the African startup ecosystem."
            </p>
            <div className="flex items-center mt-4">
              <div className="h-10 w-10 bg-primary-500 flex items-center justify-center text-white font-semibold mr-3 rounded-lg">
                ✓
              </div>
              <div>
                <p className="text-white font-medium text-sm xl:text-base">Darb Network</p>
                <p className="text-primary-200 text-xs xl:text-sm">Connecting founders & investors</p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
      
      {/* Right side - Login Form */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center p-6 sm:p-8 md:p-12 lg:p-16">
        <div className="max-w-md mx-auto w-full">
          {/* Mobile Logo */}
          <div className="lg:hidden text-center mb-8">
            <img 
              src="/assets/Logo.png" 
              alt="Logo" 
              className="h-12 w-auto mx-auto mb-4"
            />
          </div>
          
          <div className="text-center mb-6 sm:mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">Sign in to your account</h2>
            <p className="mt-2 text-sm sm:text-base text-gray-600">
              Don't have an account?{' '}
              <Link to="/register" className="font-medium text-primary-600 hover:text-primary-500">
                Create one now
              </Link>
            </p>
          </div>
          
          <form className="space-y-6" onSubmit={handleSubmit}>
            {/* Error message with animation */}
            {error && (
              <motion.div
                className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3"
                initial={prefersReducedMotion ? { opacity: 1, x: 0 } : { opacity: 0, y: -10, x: 0 }}
                animate={prefersReducedMotion ? { opacity: 1, x: 0 } : { opacity: 1, y: 0, x: [0, -4, 4, -4, 0] }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 20 }}
                transition={{ 
                  duration: 0.4, 
                  x: prefersReducedMotion ? { duration: 0 } : { duration: 0.4, ease: 'easeInOut' }
                }}
              >
                <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-800">{error}</p>
              </motion.div>
            )}

            <Stagger staggerDelay={0.08}>
              <motion.div
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
              >
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                  Email address
                </label>
                <motion.div 
                  className="relative rounded-md shadow-sm"
                  whileFocus="focused"
                  initial="blur"
                  animate="blur"
                >
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-gray-400" />
                  </div>
                  <motion.input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setFieldErrors(prev => ({ ...prev, email: '' }));
                    }}
                    onFocus={() => setFieldErrors(prev => ({ ...prev, email: '' }))}
                    className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all"
                    placeholder="Your email address"
                    whileFocus={{
                      boxShadow: '0 0 0 3px rgba(var(--color-primary-500), 0.15)',
                      transition: { duration: prefersReducedMotion ? 0 : 0.15 }
                    }}
                  />
                </motion.div>
              </motion.div>

              <motion.div
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: prefersReducedMotion ? 0 : 0.08 }}
              >
                <div className="flex justify-between mb-1">
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                    Password
                  </label>
                  <Link to="/forgot-password" className="text-sm font-medium text-primary-600 hover:text-primary-500">
                    Forgot your password?
                  </Link>
                </div>
                <motion.div 
                  className="relative rounded-md shadow-sm"
                  whileFocus="focused"
                  initial="blur"
                  animate="blur"
                >
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" />
                  </div>
                  <motion.input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setFieldErrors(prev => ({ ...prev, password: '' }));
                    }}
                    onFocus={() => setFieldErrors(prev => ({ ...prev, password: '' }))}
                    className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all"
                    placeholder="Your password"
                    whileFocus={{
                      boxShadow: '0 0 0 3px rgba(var(--color-primary-500), 0.15)',
                      transition: { duration: prefersReducedMotion ? 0 : 0.15 }
                    }}
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                    <button
                      type="button"
                      onClick={togglePasswordVisibility}
                      className="text-gray-400 hover:text-gray-500 focus:outline-none"
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                </motion.div>
              </motion.div>

              <motion.div
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: prefersReducedMotion ? 0 : 0.16 }}
                className="flex items-center justify-between"
              >
                <div className="flex items-center">
                  <input
                    id="remember-me"
                    name="remember-me"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-900">
                    Remember me
                  </label>
                </div>
              </motion.div>

              <motion.div
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: prefersReducedMotion ? 0 : 0.24 }}
              >
                <motion.button
                  type="submit"
                  disabled={isLoading}
                  whileHover={prefersReducedMotion ? {} : { scale: 1.02 }}
                  whileTap={prefersReducedMotion ? {} : { scale: 0.98 }}
                  className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-base font-medium text-white bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <>
                      <motion.svg 
                        className="animate-spin rounded-full h-5 w-5 text-white mr-2" 
                        xmlns="http://www.w3.org/2000/svg" 
                        fill="none" 
                        viewBox="0 0 24 24"
                        animate={prefersReducedMotion ? {} : { rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      >
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </motion.svg>
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign in
                      <motion.div
                        animate={prefersReducedMotion ? {} : { x: [0, 4, 0] }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                      >
                        <ArrowRight className="ml-2 h-5 w-5" />
                      </motion.div>
                    </>
                  )}
                </motion.button>
              </motion.div>
            </Stagger>
          </form>
          
          <motion.div 
            className="mt-8"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: prefersReducedMotion ? 0 : 0.4 }}
          >
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">Or continue with</span>
              </div>
            </div>

            <div className="mt-6">
              <motion.button
                type="button"
                onClick={handleGoogleLogin}
                disabled={isLoading}
                whileHover={prefersReducedMotion ? {} : { scale: 1.02 }}
                whileTap={prefersReducedMotion ? {} : { scale: 0.98 }}
                className="w-full inline-flex justify-center items-center py-3 px-4 border border-transparent rounded-lg shadow-md bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
              >
                <svg className="h-5 w-5 mr-3" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                <span>Sign in with Google</span>
              </motion.button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Login;