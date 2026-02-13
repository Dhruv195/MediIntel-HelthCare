import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { 
  Calendar, Users, FileText, TrendingUp, Clock, AlertCircle,
  DollarSign, Activity, Star, ChevronRight, Info,
  Brain, ArrowUp, ArrowDown, Minus,
  CheckCircle, RefreshCw
} from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { selectUser } from '../../store/slices/authSlice';
import appointmentService from '../../services/appointmentService';
import analyticsService from '../../services/analyticsService';
import visitService from '../../services/visitService';
import aiService from '../../services/aiService';

const DoctorDashboard = () => {
  const user = useSelector(selectUser);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefreshTime, setLastRefreshTime] = useState(0);
  // const [selectedPeriod, setSelectedPeriod] = useState('today'); // Future feature
  const [showAIInsights, setShowAIInsights] = useState(true);
  
  // Dashboard data
  const [dashboardData, setDashboardData] = useState({
    todayStats: {
      appointments: 0,
      completed: 0,
      pending: 0,
      revenue: 0,
      newPatients: 0
    },
    weekStats: {
      appointments: 0,
      newPatients: 0,
      revenue: 0,
      trend: 0
    },
    upcomingAppointments: [],
    criticalPatients: [],
    aiInsights: {
      patientPreparation: [],
      workloadOptimization: null,
      revenueAnalysis: null
    },
    notifications: []
  });

  // Fetch dashboard data
  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch today's analytics (includes both appointments and visits)
      const todayAnalytics = await analyticsService.getTodayAnalytics();
      
      // Fetch weekly analytics (includes both appointments and visits)
      const weeklyAnalytics = await analyticsService.getWeeklyAnalytics();
      
      // Still fetch appointments for the upcoming list
      const todayAppointments = await appointmentService.getTodayAppointments();
      
      // Fetch AI insights if enabled
      let aiInsights = null;
      if (showAIInsights && user?.subscriptionInfo?.features?.aiEnabled) {
        aiInsights = await aiService.getDoctorInsights();
      }
      
      // Process data using new analytics that includes visits
      const todayStats = {
        appointments: todayAnalytics.todayAppointments || 0,
        completed: todayAnalytics.completedConsultations || 0,
        pending: todayAnalytics.pendingConsultations || 0,
        revenue: todayAnalytics.todayRevenue || 0,
        newPatients: todayAnalytics.newPatientsThisWeek || 0
      };
      
      setDashboardData({
        todayStats,
        weekStats: weeklyAnalytics,
        upcomingAppointments: todayAppointments
          .filter(a => ['confirmed', 'scheduled'].includes(a.status))
          .slice(0, 5),
        criticalPatients: todayAppointments
          .filter(a => a.appointmentDetails?.urgency === 'urgent' || 
                       a.basicAIAnalysis?.urgencyScore >= 7)
          .slice(0, 3),
        aiInsights: aiInsights || dashboardData.aiInsights,
        notifications: []
      });
      
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      // Only show error toast if it's not a rate limit error during manual refresh
      if (!error.message.includes('Too many requests')) {
        toast.error('Failed to load dashboard data');
      }
      throw error; // Re-throw for manual refresh error handling
    } finally {
      setLoading(false);
      // Don't set refreshing to false here - let the caller handle it
    }
  };

  useEffect(() => {
    // Initial load
    fetchDashboardData().catch((error) => {
      // Silently handle errors on initial load
      console.error('Initial dashboard load failed:', error);
    });
    
    // Refresh every 5 minutes
    const interval = setInterval(() => {
      fetchDashboardData().catch((error) => {
        // Silently handle errors on automatic refresh
        console.error('Automatic dashboard refresh failed:', error);
      });
    }, 5 * 60 * 1000);
    
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showAIInsights]);

  const handleRefresh = async () => {
    // Debounce: prevent multiple rapid refresh calls
    const now = Date.now();
    const debounceTime = 2000; // 2 seconds
    
    if (now - lastRefreshTime < debounceTime) {
      toast('Please wait before refreshing again', {
        icon: '⏳',
        style: {
          background: '#fbbf24',
          color: '#92400e',
          fontWeight: '500'
        }
      });
      return;
    }
    
    if (refreshing) {
      return; // Already refreshing
    }
    
    try {
      setRefreshing(true);
      setLastRefreshTime(now);
      await fetchDashboardData();
      toast.success('Dashboard refreshed!');
    } catch (error) {
      console.error('Refresh error:', error);
      if (error.message.includes('Too many requests')) {
        toast.error('Too many refresh attempts. Please wait a moment.');
      } else {
        toast.error('Failed to refresh dashboard');
      }
    } finally {
      setRefreshing(false);
    }
  };

  // Stats cards configuration
  const statsCards = [
    {
      title: "Today's Appointments",
      value: dashboardData.todayStats.appointments,
      icon: Calendar,
      color: 'blue',
      subStats: [
        { label: 'Completed', value: dashboardData.todayStats.completed, color: 'green' },
        { label: 'Pending', value: dashboardData.todayStats.pending, color: 'yellow' }
      ]
    },
    {
      title: "Today's Revenue",
      value: `₹${dashboardData.todayStats.revenue.toLocaleString('en-IN')}`,
      icon: DollarSign,
      color: 'green',
      trend: dashboardData.weekStats.trend?.revenue || 0
    },
    {
      title: 'New Patients This Week',
      value: dashboardData.weekStats.newPatients,
      icon: Users,
      color: 'purple',
      trend: dashboardData.weekStats.trend?.patients || 0
    },
    {
      title: 'Average Rating',
      value: user?.analytics?.averageRating || 4.5,
      icon: Star,
      color: 'yellow',
      suffix: '/5'
    }
  ];

  // Appointment status colors
  const getStatusColor = (status) => {
    const colors = {
      confirmed: 'bg-green-100 text-green-800',
      scheduled: 'bg-blue-100 text-blue-800',
      pending: 'bg-yellow-100 text-yellow-800',
      completed: 'bg-gray-100 text-gray-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  // Urgency indicator
  const getUrgencyIndicator = (urgency, score) => {
    if (urgency === 'emergency' || score >= 8) {
      return { icon: AlertCircle, color: 'text-red-600', label: 'Critical' };
    }
    if (urgency === 'urgent' || score >= 6) {
      return { icon: AlertCircle, color: 'text-orange-600', label: 'Urgent' };
    }
    return { icon: Clock, color: 'text-gray-600', label: 'Routine' };
  };

  if (loading && !refreshing) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Welcome back, {user?.name?.split(' ')[0]}!
          </h1>
          <p className="text-gray-600 mt-1">
            {new Date().toLocaleDateString('en-IN', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            title="Refresh data"
          >
            <RefreshCw className={`h-5 w-5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Trial Banner */}
      {user?.subscriptionInfo?.isTrialActive && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Info className="h-5 w-5 text-yellow-600 mr-3" />
              <div>
                <p className="text-sm font-medium text-yellow-800">
                  Free Trial Active - {user?.subscriptionInfo?.daysLeft || 90} days remaining
                </p>
                <p className="text-xs text-yellow-600 mt-1">
                  Enjoying full access to all features including AI insights
                </p>
              </div>
            </div>
            <Link
              to="/pricing"
              className="text-sm text-yellow-700 hover:text-yellow-800 font-medium"
            >
              View Plans →
            </Link>
          </div>
        </div>
      )}

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsCards.map((card, index) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-white rounded-lg shadow-sm p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-lg bg-${card.color}-50`}>
                <card.icon className={`h-6 w-6 text-${card.color}-600`} />
              </div>
              {card.trend !== undefined && (
                <div className={`flex items-center text-sm ${
                  card.trend > 0 ? 'text-green-600' : card.trend < 0 ? 'text-red-600' : 'text-gray-600'
                }`}>
                  {card.trend > 0 ? <ArrowUp className="h-4 w-4" /> :
                   card.trend < 0 ? <ArrowDown className="h-4 w-4" /> :
                   <Minus className="h-4 w-4" />}
                  <span className="ml-1">{Math.abs(card.trend)}%</span>
                </div>
              )}
            </div>
            <h3 className="text-gray-600 text-sm font-medium">{card.title}</h3>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              {card.value}{card.suffix}
            </p>
            {card.subStats && (
              <div className="mt-3 space-y-1">
                {card.subStats.map((stat) => (
                  <div key={stat.label} className="flex justify-between text-sm">
                    <span className="text-gray-600">{stat.label}</span>
                    <span className={`font-medium text-${stat.color}-600`}>
                      {stat.value}
                  </span>
                </div>
              ))}
            </div>
          )}
          </motion.div>
        ))}
        </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Upcoming Appointments */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow-sm">
          <div className="p-6 border-b">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">
                Upcoming Appointments
            </h2>
              <Link
                to="/appointments"
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                View All →
              </Link>
            </div>
          </div>
          <div className="p-6">
            {dashboardData.upcomingAppointments.length === 0 ? (
              <p className="text-center text-gray-500 py-8">
                No upcoming appointments for today
              </p>
            ) : (
              <div className="space-y-4">
                {dashboardData.upcomingAppointments.map((appointment) => {
                  const urgency = getUrgencyIndicator(
                    appointment.appointmentDetails?.urgency,
                    appointment.basicAIAnalysis?.urgencyScore
                  );
                  const UrgencyIcon = urgency.icon;
                  
                  return (
                    <div
                      key={appointment._id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-start space-x-4">
                        <div className="flex-shrink-0">
                          <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                            <Users className="h-6 w-6 text-gray-500" />
                          </div>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <h3 className="font-medium text-gray-900">
                              {appointment.patientInfo?.firstName} {appointment.patientInfo?.lastName}
                            </h3>
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                              {appointment.status}
                            </span>
                            {(appointment.appointmentDetails?.urgency !== 'routine' || 
                              appointment.basicAIAnalysis?.urgencyScore >= 6) && (
                              <span className={`inline-flex items-center ${urgency.color}`}>
                                <UrgencyIcon className="h-4 w-4" />
                                <span className="ml-1 text-xs font-medium">{urgency.label}</span>
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-sm text-gray-600">
                            <span>{appointment.appointmentDetails?.timeSlot?.start} - {appointment.appointmentDetails?.timeSlot?.end}</span>
                            <span className="mx-2">•</span>
                            <span>{appointment.appointmentDetails?.type === 'video_consultation' ? 'Video Call' : 'In-Person'}</span>
                            {appointment.basicAIAnalysis && (
                              <>
                                <span className="mx-2">•</span>
                                <span className="text-blue-600">AI Analysis Available</span>
                              </>
                            )}
                    </div>
                          <p className="mt-1 text-sm text-gray-500">
                            {appointment.medicalInfo?.symptoms?.substring(0, 100)}...
                      </p>
                    </div>
                  </div>
                      <Link
                        to={`/appointments/${appointment._id}`}
                        className="flex-shrink-0 p-2 text-gray-400 hover:text-gray-600"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </Link>
                  </div>
                  );
                })}
            </div>
          )}
        </div>
      </div>

        {/* AI Insights Panel */}
        <div className="bg-white rounded-lg shadow-sm">
          <div className="p-6 border-b">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Brain className="h-5 w-5 text-purple-600 mr-2" />
                <h2 className="text-lg font-semibold text-gray-900">
                  AI Insights
                </h2>
              </div>
          <button
                onClick={() => setShowAIInsights(!showAIInsights)}
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                {showAIInsights ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>
          <div className="p-6">
            {!user?.subscriptionInfo?.features?.aiEnabled ? (
              <div className="text-center py-4">
                <Brain className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-600 mb-3">
                  AI insights help you prepare better for consultations
                </p>
                <Link
                  to="/settings/billing"
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  Enable AI Features →
                </Link>
              </div>
            ) : showAIInsights ? (
              <div className="space-y-4">
                {/* Patient Preparation */}
                {dashboardData.aiInsights.patientPreparation?.length > 0 && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-700 mb-2">
                      Patient Preparation Tips
                    </h3>
                    <div className="space-y-2">
                      {dashboardData.aiInsights.patientPreparation.slice(0, 3).map((tip, index) => (
                        <div key={index} className="text-sm text-gray-600 flex items-start">
                          <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                          <span>{tip}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Workload Optimization */}
                {dashboardData.aiInsights.workloadOptimization && (
                  <div className="pt-3 border-t">
                    <h3 className="text-sm font-medium text-gray-700 mb-2">
                      Schedule Optimization
                    </h3>
                    <p className="text-sm text-gray-600">
                      {dashboardData.aiInsights.workloadOptimization}
                    </p>
                  </div>
                )}

                {/* Revenue Insights */}
                {dashboardData.aiInsights.revenueAnalysis && (
                  <div className="pt-3 border-t">
                    <h3 className="text-sm font-medium text-gray-700 mb-2">
                      Revenue Insights
                    </h3>
                    <p className="text-sm text-gray-600">
                      {dashboardData.aiInsights.revenueAnalysis}
                    </p>
                  </div>
                )}
              </div>
            ) : null}
          </div>
                    </div>
                  </div>

      {/* Critical Patients Alert */}
      {dashboardData.criticalPatients.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <div className="flex items-center mb-4">
            <AlertCircle className="h-6 w-6 text-red-600 mr-3" />
            <h2 className="text-lg font-semibold text-red-900">
              Patients Requiring Immediate Attention
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {dashboardData.criticalPatients.map((patient) => (
              <div key={patient._id} className="bg-white p-4 rounded-lg border border-red-200">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-medium text-gray-900">
                    {patient.patientInfo?.firstName} {patient.patientInfo?.lastName}
                  </h3>
                  <span className="text-xs text-red-600 font-medium">
                    Score: {patient.basicAIAnalysis?.urgencyScore}/10
                  </span>
                </div>
                <p className="text-sm text-gray-600 mb-2">
                  {patient.appointmentDetails?.timeSlot?.start} - {patient.appointmentDetails?.timeSlot?.end}
                </p>
                <div className="space-y-1">
                  {patient.basicAIAnalysis?.riskFactors?.slice(0, 2).map((risk, idx) => (
                    <p key={idx} className="text-xs text-red-700">
                      • {risk.factor}
                    </p>
                  ))}
                </div>
                <Link
                  to={`/appointments/${patient._id}`}
                  className="mt-3 inline-block text-sm text-red-600 hover:text-red-700 font-medium"
                >
                  View Details →
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid md:grid-cols-4 gap-4">
        <Link
          to="/appointments"
          className="bg-white p-4 rounded-lg shadow-sm hover:shadow-md transition-shadow text-center"
        >
          <Calendar className="h-8 w-8 text-blue-600 mx-auto mb-2" />
          <span className="text-sm font-medium text-gray-900">View Schedule</span>
        </Link>
        
        <Link
          to="/diagnostics/reports"
          className="bg-white p-4 rounded-lg shadow-sm hover:shadow-md transition-shadow text-center"
        >
          <FileText className="h-8 w-8 text-green-600 mx-auto mb-2" />
          <span className="text-sm font-medium text-gray-900">Patient Reports</span>
        </Link>
        
        <Link
          to="/analytics"
          className="bg-white p-4 rounded-lg shadow-sm hover:shadow-md transition-shadow text-center"
        >
          <TrendingUp className="h-8 w-8 text-purple-600 mx-auto mb-2" />
          <span className="text-sm font-medium text-gray-900">Analytics</span>
        </Link>
        
        <Link
          to="/settings"
          className="bg-white p-4 rounded-lg shadow-sm hover:shadow-md transition-shadow text-center"
        >
          <Activity className="h-8 w-8 text-orange-600 mx-auto mb-2" />
          <span className="text-sm font-medium text-gray-900">Settings</span>
        </Link>
      </div>
    </div>
  );
};

export default DoctorDashboard;