import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  Heart,
  Bell,
  User,
  Settings,
  LogOut,
  ChevronDown,
  Calendar,
  BarChart3,
  FileText,
  Building,
  Users,
  Shield,
  CreditCard,
  Menu,
  X
} from 'lucide-react';
import { logout } from '../../store/slices/authSlice';
import { selectUser } from '../../store/slices/authSlice';
import authService from '../../services/authService';
import toast from 'react-hot-toast';

const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector(selectUser);
  
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifications] = useState([
    { id: 1, title: 'New appointment booked', time: '5 minutes ago', type: 'appointment' },
    { id: 2, title: 'Payment received', time: '1 hour ago', type: 'payment' },
    { id: 3, title: 'Report ready for review', time: '2 hours ago', type: 'report' }
  ]);
  
  const profileDropdownRef = useRef(null);

  // Navigation items based on user role
  const getNavigationItems = () => {
    const commonItems = [];

    switch (user?.role) {
      case 'doctor':
        const doctorItems = [
          { name: 'My Queue', href: '/queue', icon: Users },
          { name: 'Register Patient', href: '/patient/register', icon: User },
          { name: 'Patients', href: '/patients', icon: FileText },
          { name: 'Dashboard', href: '/doctor/dashboard', icon: BarChart3 },
          { name: 'Appointments', href: '/appointments', icon: Calendar },
          { name: 'Reports', href: '/diagnostics/reports', icon: FileText },
          { name: 'Analytics', href: '/analytics', icon: BarChart3 }
        ];
        
        // Add organization dashboard only if user is organization admin
        const isOrgAdmin = user.organizationInfo?.organizationRole === 'super_admin' || 
                          user.organizationInfo?.organizationRole === 'admin';
        if (user.organizationInfo?.type === 'organization' && isOrgAdmin) {
          doctorItems.push({ name: 'Organization', href: '/organization/dashboard', icon: Building });
        }
        
        return [...doctorItems, ...commonItems];
      
      case 'admin':
        const adminItems = [
          { name: 'Dashboard', href: '/admin/dashboard', icon: BarChart3 },
          { name: 'Appointments', href: '/appointments', icon: Calendar },
          { name: 'Analytics', href: '/analytics', icon: BarChart3 },
          { name: 'Users', href: '/admin/users', icon: Users },
          { name: 'System', href: '/admin/system', icon: Shield },
          ...commonItems,
        ];
        
        // Add organization dashboard and medical operations if user is organization admin
        const isOrgAdminForAdmin = user.organizationInfo?.organizationRole === 'super_admin' || 
                                   user.organizationInfo?.organizationRole === 'admin';
        if (user.organizationInfo?.type === 'organization' && isOrgAdminForAdmin) {
          // Add organization dashboard
          adminItems.splice(1, 0, { name: 'Organization', href: '/organization/dashboard', icon: Building });
          
          // Add medical operations for organization admins
          adminItems.splice(2, 0, 
            { name: 'My Queue', href: '/queue', icon: Users },
            { name: 'Register Patient', href: '/patient/register', icon: User },
            { name: 'Patients', href: '/patients', icon: FileText }
          );
        }
        
        return adminItems;
      
      case 'nurse':
        return [
          { name: 'Queue Manager', href: '/receptionist/queue', icon: Users },
          { name: 'My Queue', href: '/queue', icon: Users },
          { name: 'Register Patient', href: '/patient/register', icon: User },
          { name: 'Patients', href: '/patients', icon: FileText },
          { name: 'Dashboard', href: '/doctor/dashboard', icon: BarChart3 },
          { name: 'Appointments', href: '/appointments', icon: Calendar },
          ...commonItems,
        ];
        
      case 'receptionist':
        return [
          { name: 'Register Patient', href: '/patient/register', icon: User },
          { name: 'Queue Manager', href: '/receptionist/queue', icon: Users },
          { name: 'My Queue', href: '/queue', icon: Users },
          { name: 'Patients', href: '/patients', icon: FileText },
          { name: 'Appointments', href: '/appointments', icon: Calendar },
          ...commonItems,
        ];
      
      default:
        return commonItems;
    }
  };

  const navigationItems = getNavigationItems();

  // Profile dropdown items
  const isOrgAdmin = user?.organizationInfo?.organizationRole === 'super_admin' || 
                    user?.organizationInfo?.organizationRole === 'admin';
  const profileItems = [
    { name: 'View Profile', href: '/profile', icon: User },
    { name: 'Settings', href: '/settings', icon: Settings },
    ...((user?.role === 'doctor' || user?.role === 'admin') && isOrgAdmin 
      ? [{ name: 'Team Management', href: '/settings/team', icon: Users }] 
      : []),
    ...(user?.subscriptionInfo?.isActive 
      ? [{ name: 'Billing', href: '/settings/billing', icon: CreditCard }] 
      : []),
  ];

  const handleLogout = async () => {
    try {
      const { refreshToken } = authService.getTokens();
      await authService.logout(refreshToken);
      dispatch(logout());
      navigate('/login');
      toast.success('Logged out successfully');
    } catch (error) {
      console.error('Logout error:', error);
      dispatch(logout());
      navigate('/login');
    }
  };

  const isActiveRoute = (href) => {
    return location.pathname === href || location.pathname.startsWith(href + '/');
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setProfileDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  return (
    <>
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-6">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center flex-shrink-0 mr-8">
              <Link to="/" className="flex items-center space-x-3">
                <div className="flex items-center justify-center w-11 h-11 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl shadow-md">
                  <Heart className="h-6 w-6 text-white" />
                </div>
                <div className="hidden sm:block">
                  <h1 className="text-xl font-bold text-gray-900 tracking-tight">MediIntel</h1>
                  <p className="text-xs text-gray-500 font-medium">Healthcare Intelligence</p>
                </div>
              </Link>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center flex-1 justify-center max-w-5xl mx-4">
              <div className="flex items-center space-x-1 bg-gray-50 rounded-lg p-1">
                {navigationItems.slice(0, 6).map((item) => {
                  const Icon = item.icon;
                  const isActive = isActiveRoute(item.href);
                  return (
                    <Link
                      key={item.name}
                      to={item.href}
                      className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                        isActive
                          ? 'bg-white text-blue-700 shadow-sm'
                          : 'text-gray-600 hover:text-gray-900 hover:bg-white hover:shadow-sm'
                      }`}
                      title={item.name}
                    >
                      <Icon className="h-4 w-4 flex-shrink-0" />
                      <span className="hidden xl:inline">{item.name}</span>
                    </Link>
                  );
                })}
                {navigationItems.length > 6 && (
                  <div className="relative group">
                    <button className="flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-white hover:shadow-sm transition-all duration-200">
                      <span className="text-lg">•••</span>
                    </button>
                    <div className="absolute right-0 top-full mt-1 bg-white shadow-lg rounded-lg border border-gray-200 py-1 min-w-48 z-50 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                      {navigationItems.slice(6).map((item) => {
                        const Icon = item.icon;
                        const isActive = isActiveRoute(item.href);
                        return (
                          <Link
                            key={item.name}
                            to={item.href}
                            className={`flex items-center space-x-2 px-4 py-2 text-sm transition-colors ${
                              isActive
                                ? 'bg-blue-50 text-blue-700'
                                : 'text-gray-700 hover:bg-gray-50'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                            <span>{item.name}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </nav>

            {/* Right side actions */}
            <div className="flex items-center space-x-4">
              {/* Notifications */}
              <div className="relative">
                <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors">
                  <Bell className="h-5 w-5" />
                  {notifications.length > 0 && (
                    <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                      {notifications.length}
                    </span>
                  )}
                </button>
              </div>

              {/* Profile Dropdown */}
              <div className="relative" ref={profileDropdownRef}>
                <button
                  onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                  className="flex items-center space-x-3 p-2 text-gray-700 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  <div className="flex items-center space-x-2">
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-sm font-medium">
                      {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                    <div className="hidden md:block text-left min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900 truncate max-w-32">{user?.name || 'User'}</p>
                      <p className="text-xs text-gray-500 capitalize truncate">{user?.role}</p>
                    </div>
                  </div>
                  <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ml-1 ${profileDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Profile Dropdown Menu */}
                {profileDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                    {/* User Info */}
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                      <p className="text-sm text-gray-500">{user?.email}</p>
                      {user?.organizationInfo?.type === 'organization' && (
                        <p className="text-xs text-blue-600 mt-1">
                          {user?.organizationInfo?.organizationName}
                        </p>
                      )}
                    </div>

                    {/* Menu Items */}
                    <div className="py-1">
                      {profileItems.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.name}
                            to={item.href}
                            onClick={() => setProfileDropdownOpen(false)}
                            className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                          >
                            <Icon className="h-4 w-4 mr-3" />
                            {item.name}
                          </Link>
                        );
                      })}
                    </div>

                    {/* Trial Info */}
                    {user?.subscriptionInfo?.isTrialActive && (
                      <div className="px-4 py-3 border-t border-gray-100">
                        <div className="bg-yellow-50 px-3 py-2 rounded-md">
                          <p className="text-xs font-medium text-yellow-800">
                            Free Trial Active
                          </p>
                          <p className="text-xs text-yellow-600">
                            {user?.subscriptionInfo?.daysLeft || 90} days remaining
                          </p>
                          <Link 
                            to="/settings/billing"
                            onClick={() => setProfileDropdownOpen(false)}
                            className="text-xs text-yellow-700 hover:text-yellow-800 font-medium mt-1 block"
                          >
                            Upgrade Plan →
                          </Link>
                        </div>
                      </div>
                    )}

                    {/* Logout */}
                    <div className="py-1 border-t border-gray-100">
                      <button
                        onClick={handleLogout}
                        className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4 mr-3" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Mobile menu button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-gray-200 shadow-lg">
          <div className="px-4 py-4 space-y-2">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const isActive = isActiveRoute(item.href);
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-700 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
};

export default Header;