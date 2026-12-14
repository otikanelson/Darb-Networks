import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { buildImageUrl } from '../../config/apiUrl';
import {
  Plus,
  ChevronDown,
  LogOut,
  User,
  Heart,
  ChevronRight,
  X,
  Menu,
  Folder,
  LogIn,
  UserPlus,
  Bookmark,
} from 'lucide-react';
import NavSearch from './NavSearch';
import CountrySelector from '../ui/CountrySelector';
import { getInitials } from '../../utils/getInitials';

const Navbars = ({
  variant = 'default',
  showCreateButton = true,
  showNavLinks = true,
  showProfileDropdown = true,
  showSearch = false,
  customNavLinks = null,
  showFlagAndCountry = true, // country selector on every navbar (pass false to hide)
  topBanner = null, // thin line of text above the navbar, part of the same fixed header
  className = ''
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isAuthenticated } = useAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // The top banner only shows at the very top of the page; it slides away once you scroll.
  const [atTop, setAtTop] = useState(true);
  useEffect(() => {
    if (!topBanner) return undefined;
    const onScroll = () => setAtTop(window.scrollY <= 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [topBanner]);
  const dropdownRef = useRef(null);

  // FAQ bookmark sliver — reads from localStorage
  const [bookmarkSliver, setBookmarkSliver] = useState(null);
  const [sliverDismissed, setSliverDismissed] = useState(false);

  useEffect(() => {
    const sync = () => {
      try {
        const ids = JSON.parse(localStorage.getItem('faqBookmarks') || '[]');
        setBookmarkSliver(ids.length > 0 ? ids.length : null);
      } catch {
        setBookmarkSliver(null);
      }
    };
    sync();
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close sidebar on route change
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  // Prevent background scroll when sidebar is open on mobile
  useEffect(() => {
    document.body.style.overflow = isSidebarOpen ? 'hidden' : 'unset';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isSidebarOpen]);

  const handleLogout = async () => {
    try {
      await logout();
      setIsSidebarOpen(false);
      navigate('/');
    } catch (error) {
      console.error('Navbar: Error logging out:', error);
    }
  };

  const isFounder = user?.userType?.toLowerCase() === 'founder';
  const isInvestor = user?.userType?.toLowerCase() === 'investor';
  const isAdmin = user?.isAdmin === true;

  // Hide "New Campaign" while the founder is already in the campaign editor
  const inCampaignEditor =
    ['/create-campaign', '/pages/CreateCampaign'].includes(location.pathname) ||
    location.pathname.startsWith('/edit-campaign');
  const canShowCreate = showCreateButton && isFounder && !inCampaignEditor;

  const getNavLinks = () => {
    if (customNavLinks) return customNavLinks;

    if (!isAuthenticated()) {
      return [
        { to: '/campaigns', label: 'Discover Startups' },
        { to: '/about', label: 'About' },
      ];
    }

    const baseLinks = [];

    switch (variant) {
      case 'dashboard':
        baseLinks.push({ to: '/campaigns', label: 'Discover Startups' });
        if (isFounder || isInvestor) {
          baseLinks.push({ to: '/dashboard', label: 'My Dashboard' });
        } else if (isAdmin) {
          baseLinks.push({ to: '/admin', label: 'Admin Panel' });
        }
        break;

      case 'campaigns':
        if (location.pathname !== '/campaigns') {
          baseLinks.push({ to: '/campaigns', label: 'Discover Startups' });
        }
        if (location.pathname !== '/dashboard') {
          baseLinks.push({ to: '/dashboard', label: 'My Dashboard' });
        }
        break;

      case 'default':
      case 'profile':
      case 'admin':
      case 'display':
        baseLinks.push({ to: '/campaigns', label: 'Discover Startups' });
        baseLinks.push({ to: '/dashboard', label: 'My Dashboard' });
        break;

      default:
        break;
    }

    return baseLinks;
  };

  const getProfileImageUrl = () => {
    if (!user?.profileImageUrl) return null;
    const baseUrl = buildImageUrl(user.profileImageUrl);
    const cacheBuster = user.profileImageTimestamp ? `?t=${user.profileImageTimestamp}` : '';
    return cacheBuster ? `${baseUrl}${cacheBuster}` : baseUrl;
  };

  const profileImageUrl = getProfileImageUrl();

  const ProfileDropdown = () => (
    <div className="ml-3 relative" ref={dropdownRef}>
      <button
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        className="flex items-center text-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 rounded-full"
      >
        <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden border border-gray-300">
          {profileImageUrl ? (
            <img src={profileImageUrl} alt="Profile" className="h-full w-full object-cover" key={profileImageUrl} />
          ) : (
            <span className="text-gray-600 font-medium flex items-center justify-center">
              {getInitials(user?.fullName || user?.displayName, user?.email)}
            </span>
          )}
        </div>
        <ChevronDown className="ml-1 h-4 w-4 text-gray-500" />
      </button>

      {isDropdownOpen && (
        <div className="origin-top-right absolute right-0 mt-2 w-48 rounded-lg shadow-lg py-1 bg-white ring-1 ring-black ring-opacity-5 z-50">
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-sm font-medium text-gray-900">{user?.displayName || user?.fullName}</p>
            <p className="text-sm font-medium text-gray-500 truncate">{user?.email}</p>
            <p className="text-xs text-gray-500 mt-1">
              Type: {user?.userType === 'founder' ? 'Founder' : user?.userType === 'investor' ? 'Investor' : 'Admin'}
            </p>
          </div>

          <Link
            to="/profile"
            className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center"
            onClick={() => setIsDropdownOpen(false)}
          >
            <User className="mr-3 h-4 w-4 text-gray-500" />
            Profile
          </Link>

          {user?.userType !== 'admin' && (
            <Link
              to="/dashboard"
              className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center"
              onClick={() => setIsDropdownOpen(false)}
            >
              <Heart className="mr-3 h-4 w-4 text-gray-500" />
              Dashboard
            </Link>
          )}

          <button
            onClick={() => {
              setIsDropdownOpen(false);
              handleLogout();
            }}
            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center"
          >
            <LogOut className="mr-3 h-4 w-4 text-gray-500" />
            Sign out
          </button>
        </div>
      )}
    </div>
  );

  const navLinks = getNavLinks();
  
  // Only stick header on home, about, and profile pages
  const shouldStickHeader = ['/', '/about', '/profile'].includes(location.pathname);

  return (
    <>
      {/* Spacer so fixed navbar doesn't overlap page content */}
      {shouldStickHeader && (
        // Height = navbar (4rem) + optional top banner (1.75rem) + optional bookmark sliver (2rem)
        <div
          className="transition-all duration-300"
          style={{ height: `calc(4rem${topBanner ? ' + 1.75rem' : ''}${bookmarkSliver && !sliverDismissed ? ' + 2rem' : ''})` }}
        />
      )}

      <div className={shouldStickHeader ? "fixed top-0 left-0 right-0 z-30" : "relative z-30"}>
        {/* Part of the header itself (not a separate fixed bar), so it can never cover the navbar */}
        {topBanner && (
          // Collapses to 0 height (no layout jump: it's inside the fixed header, and the page
          // spacer below only matters at the top, where the banner is showing)
          <div
            aria-hidden={!atTop}
            className={`overflow-hidden bg-gray-950 transition-[max-height] duration-300 ease-out motion-reduce:transition-none ${
              atTop ? 'max-h-7' : 'max-h-0'
            }`}
          >
            <div className="flex h-7 items-center justify-center px-4">
              <p className="truncate text-[11px] font-medium tracking-wide text-gray-300">{topBanner}</p>
            </div>
          </div>
        )}
        <nav className={`bg-white border-b border-gray-200 ${className}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              {/* Left: Logo + Search trigger + Navigation Links */}
              <div className="flex items-center space-x-4 lg:space-x-6">
                <Link to="/" className="flex-shrink-0 flex items-center">
                  <img src="/assets/Logo.png" alt="Darb Network" className="h-9 sm:h-10 w-auto" />
                </Link>

                {showSearch && <NavSearch />}

                {showNavLinks && navLinks.length > 0 && (
                  <div className="hidden lg:flex lg:space-x-2 xl:space-x-3">
                    {navLinks.map((link) => (
                      <Link
                        key={link.to + link.label}
                        to={link.to}
                        className="px-2 xl:px-3 py-2 font-bold text-gray-500 hover:text-primary-700 text-sm whitespace-nowrap"
                      >
                        {link.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Right: Actions */}
              <div className="flex items-center space-x-2 sm:space-x-3">
                {showFlagAndCountry && (
                  // Compact: waving flag + country code. Opens the country list.
                  <div className="hidden sm:block">
                    <CountrySelector variant="navbar" />
                  </div>
                )}
                {isAuthenticated() ? (
                  <>
                    {canShowCreate && (
                      <Link
                        to="/pages/CreateCampaign"
                        className="hidden sm:flex items-center px-3 sm:px-4 py-2 bg-primary-700 text-white rounded-lg hover:bg-primary-600 transition-colors text-xs sm:text-sm font-medium"
                      >
                        <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 sm:mr-1" />
                        <span className="hidden sm:inline">New Campaign</span>
                      </Link>
                    )}

                    <div className="hidden md:block">
                      {showProfileDropdown && <ProfileDropdown />}
                    </div>

                    <button
                      onClick={() => setIsSidebarOpen(true)}
                      className="md:hidden p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
                      aria-label="Open navigation"
                    >
                      <Menu className="h-6 w-6" />
                    </button>
                  </>
                ) : (
                  <>
                    <div className="hidden sm:flex items-center space-x-3">
                      <Link to="/login" className="text-sm text-gray-500 hover:text-primary-700 font-bold">
                        Login
                      </Link>
                      <span className="text-gray-500 font-bold">/</span>
                      <Link to="/register" className="text-sm text-gray-500 hover:text-primary-700 font-bold">
                        SignUp
                      </Link>
                      <button
                        onClick={() => navigate('/register')}
                        className="bg-primary-600 text-white font-semibold px-4 lg:px-6 py-2.5 rounded-lg flex items-center space-x-2 hover:bg-primary-700 transition-colors text-sm"
                      >
                        <span className="hidden lg:inline">Join Campaign</span>
                        <span className="lg:hidden">Join</span>
                        <ChevronRight size={16} />
                      </button>
                    </div>

                    <button
                      onClick={() => setIsSidebarOpen(true)}
                      className="md:hidden p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
                      aria-label="Open navigation"
                    >
                      <Menu className="h-6 w-6" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </nav>

        {/* FAQ bookmark sliver */}
        {bookmarkSliver && !sliverDismissed && (
          <div className="bg-primary-600/95 backdrop-blur-sm px-4 py-1.5 flex items-center justify-between">
            <Link to="/faq" className="flex items-center gap-2 text-white hover:text-white/80 transition-colors text-xs font-medium">
              <Bookmark className="h-3 w-3 flex-shrink-0" />
              <span>
                You have {bookmarkSliver} bookmarked FAQ{bookmarkSliver > 1 ? 's' : ''} — view them
              </span>
            </Link>
            <button
              onClick={() => setSliverDismissed(true)}
              className="ml-4 text-white/60 hover:text-white transition-colors flex-shrink-0"
              aria-label="Dismiss"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/*  ƒ  — ƒ  — MOBILE SIDEBAR  ƒ  — ƒ  — */}
      <div
        className={`fixed inset-0 z-50 transition-opacity duration-300 md:hidden ${
          isSidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsSidebarOpen(false)} />

        <aside
          className={`fixed top-0 right-0 bottom-0 w-[82%] max-w-sm bg-white shadow-2xl flex flex-col justify-between transition-transform duration-300 ease-in-out ${
            isSidebarOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <Link to="/" onClick={() => setIsSidebarOpen(false)}>
              <img src="/assets/Logo.png" alt="Darb Network" className="h-8 w-auto" />
            </Link>
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="p-2 rounded-full text-gray-500 hover:text-gray-800 hover:bg-gray-100 focus:outline-none"
              aria-label="Close navigation"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
            {isAuthenticated() && (
              <div className="flex items-center p-3 rounded-xl bg-gray-50 border border-gray-100">
                <div className="h-12 w-12 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden border border-gray-300 flex-shrink-0">
                  {profileImageUrl ? (
                    <img src={profileImageUrl} alt="Profile" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-gray-600 font-semibold text-base">
                      {getInitials(user?.fullName || user?.displayName, user?.email)}
                    </span>
                  )}
                </div>
                <div className="ml-3 min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900 truncate">{user?.displayName || user?.fullName}</p>
                  <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                  <span className="inline-block mt-1 px-2 py-0.5 text-[10px] font-medium bg-primary-100 text-primary-700 rounded-full capitalize">
                    {user?.userType || 'User'}
                  </span>
                </div>
              </div>
            )}

            {isAuthenticated() && canShowCreate && (
              <Link
                to="/pages/CreateCampaign"
                onClick={() => setIsSidebarOpen(false)}
                className="flex items-center justify-center w-full px-4 py-2.5 bg-primary-700 text-white rounded-lg font-medium text-sm hover:bg-primary-600 transition-colors shadow-sm"
              >
                <Plus className="h-4 w-4 mr-2" />
                New Campaign
              </Link>
            )}

            {showFlagAndCountry && (
              // Phones: the navbar has no room, so the country picker lives in the menu
              <div className="flex items-center justify-between rounded-xl border border-gray-100 px-3 py-2">
                <span className="text-sm font-medium text-gray-700">Country</span>
                <CountrySelector variant="navbar" />
              </div>
            )}

            <div>
              <p className="text-xs font-semibold uppercase text-gray-400 tracking-wider mb-2 px-2">Navigation</p>
              <div className="space-y-1">
                {navLinks.map((link) => (
                  <Link
                    key={link.to + link.label}
                    to={link.to}
                    onClick={() => setIsSidebarOpen(false)}
                    className="flex items-center px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:text-primary-700 hover:bg-primary-50 transition-colors"
                  >
                    <Folder className="h-4 w-4 mr-3 text-gray-400" />
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>

            {isAuthenticated() && (
              <div>
                <p className="text-xs font-semibold uppercase text-gray-400 tracking-wider mb-2 px-2">Account Options</p>
                <div className="space-y-1">
                  <Link
                    to="/profile"
                    onClick={() => setIsSidebarOpen(false)}
                    className="flex items-center px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:text-primary-700 hover:bg-primary-50 transition-colors"
                  >
                    <User className="h-4 w-4 mr-3 text-gray-400" />
                    Profile Settings
                  </Link>
                  {user?.userType !== 'admin' && (
                    <Link
                      to="/dashboard"
                      onClick={() => setIsSidebarOpen(false)}
                      className="flex items-center px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:text-primary-700 hover:bg-primary-50 transition-colors"
                    >
                      <Heart className="h-4 w-4 mr-3 text-gray-400" />
                      Dashboard
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="p-4 border-t border-gray-100 bg-gray-50/50">
            {isAuthenticated() ? (
              <button
                onClick={handleLogout}
                className="flex items-center justify-center w-full px-4 py-2.5 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </button>
            ) : (
              <div className="space-y-2">
                <Link
                  to="/login"
                  onClick={() => setIsSidebarOpen(false)}
                  className="flex items-center justify-center w-full px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors shadow-sm"
                >
                  <LogIn className="h-4 w-4 mr-2 text-gray-500" />
                  Log In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setIsSidebarOpen(false)}
                  className="flex items-center justify-center w-full px-4 py-2.5 text-sm font-medium text-white bg-primary-700 rounded-lg hover:bg-primary-600 transition-colors shadow-sm"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </aside>
      </div>
    </>
  );
};

export default Navbars;