import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { TransitionProvider } from './context/TransitionContext';
import { TransitionProvider as MotionTransitionProvider } from './animations/context';
import ErrorBoundary from './components/ErrorBoundary';

// Import pages
import Home from './pages/Home';
import BrowseCampaigns from './pages/BrowseCampaigns';
import UserDashboard from './pages/UserDashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import About from './pages/About';
import FAQ from './pages/FAQ';
import PrivacyAndTerms from './pages/PrivacyAndTerms';
import NotFound from './pages/NotFound';
import Profile from './pages/Profile';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import AdminDashboard from './pages/AdminDashboard';

// Campaign related pages
import CreateCampaign from './pages/CreateCampaign';
import EditCampaign from './pages/EditCampaign';
import CampaignDisplay from './pages/CampaignDisplay';

// Investment related pages
import PaymentVerification from './pages/PaymentVerification';

// Protected Route Component
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    <ErrorBoundary>
      <MotionTransitionProvider>
        <Router>
          <AuthProvider>
            <TransitionProvider>
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/about" element={<About />} />
                <Route path="/faq" element={<FAQ />} />
                <Route path="/privacy-terms" element={<PrivacyAndTerms />} />

                {/* Old legal URLs → the single honest page */}
                <Route path="/privacy-policy" element={<Navigate to="/privacy-terms" replace />} />
                <Route path="/terms-of-service" element={<Navigate to="/privacy-terms" replace />} />
                <Route path="/terms" element={<Navigate to="/privacy-terms" replace />} />

                {/* Public Campaigns Browse Page */}
                <Route path="/campaigns" element={<BrowseCampaigns />} />

                {/* Campaign Display - Public route */}
                <Route path="/campaign/:id" element={<CampaignDisplay />} />

                {/* Protected Routes - Require Authentication */}
                <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />

                {/* User Dashboard */}
                <Route path="/dashboard" element={<ProtectedRoute><UserDashboard /></ProtectedRoute>} />
                <Route path="/my-campaigns" element={<Navigate to="/dashboard" replace />} />

                {/* Campaign Management Routes */}
                <Route path="/pages/CreateCampaign" element={<ProtectedRoute><CreateCampaign /></ProtectedRoute>} />
                <Route path="/create-campaign" element={<ProtectedRoute><CreateCampaign /></ProtectedRoute>} />
                <Route path="/edit-campaign/:id" element={<ProtectedRoute><EditCampaign /></ProtectedRoute>} />

                <Route path="/admin" element={<ProtectedRoute requireAdmin={true}><AdminDashboard /></ProtectedRoute>} />

                {/* Payment Verification */}
                <Route path="/investment/verify/:paymentReference" element={<ProtectedRoute><PaymentVerification /></ProtectedRoute>} />
                <Route path="/payment/success/:paymentReference" element={<ProtectedRoute><PaymentVerification /></ProtectedRoute>} />
                <Route path="/payment/failed/:paymentReference" element={<ProtectedRoute><PaymentVerification /></ProtectedRoute>} />

                {/* 404 */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </TransitionProvider>
          </AuthProvider>
        </Router>
      </MotionTransitionProvider>
    </ErrorBoundary>
  );
}

export default App;