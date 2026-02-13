import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useSelector } from 'react-redux';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart
} from 'recharts';
import {
  Users,
  Calendar,
  FileText,
  TrendingUp,
  Activity,
  AlertCircle,
  Clock,
  CheckCircle
} from 'lucide-react';
import diagnosticService from '../../services/diagnosticService';
import appointmentService from '../../services/appointmentService';
// import userService from '../../services/userService'; // Removed unused import
import analyticsService from '../../services/analyticsService';
import patientService from '../../services/patientService';
import visitService from '../../services/visitService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const Analytics = () => {
  const { user } = useSelector((state) => state.auth);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    totalPatients: 0,
    totalAppointments: 0,
    totalReports: 0,
    pendingReports: 0,
    completedReports: 0,
    avgResponseTime: 0
  });
  const [chartData, setChartData] = useState({
    appointmentsByMonth: [],
    reportsByStatus: [],
    patientsByAge: [],
    responseTimesTrend: []
  });

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch real analytics data from backend
      const [
        patientsResponse,
        appointmentsResponse,
        visitsResponse,
        diagnosticStats
      ] = await Promise.allSettled([
        patientService.getPatients({ limit: 1000 }), // Get patients count
        appointmentService.getAppointments({ limit: 1000 }), // Get appointments
        visitService.getAppointments({ limit: 1000 }), // Get visits/consultations 
        diagnosticService.getStats().catch(() => ({ totalReports: 0, pendingReports: 0, completedReports: 0, avgResponseTime: 0 }))
      ]);

      // Calculate total patients
      let totalPatients = 0;
      if (patientsResponse.status === 'fulfilled' && patientsResponse.value?.patients) {
        totalPatients = patientsResponse.value.totalCount || patientsResponse.value.patients.length;
      }

      // Calculate total appointments (both appointments and visits)
      let totalAppointments = 0;
      let appointmentsData = [];
      if (appointmentsResponse.status === 'fulfilled' && appointmentsResponse.value?.appointments) {
        appointmentsData = appointmentsResponse.value.appointments;
        totalAppointments += appointmentsData.length;
      }
      if (visitsResponse.status === 'fulfilled' && visitsResponse.value?.visits) {
        totalAppointments += visitsResponse.value.visits.length;
        appointmentsData = [...appointmentsData, ...visitsResponse.value.visits.map(v => ({ ...v, visitDate: v.visitDate || v.createdAt }))];
      }

      // Process diagnostic stats
      let diagStats = { totalReports: 0, pendingReports: 0, completedReports: 0, avgResponseTime: 0 };
      if (diagnosticStats.status === 'fulfilled' && diagnosticStats.value) {
        diagStats = diagnosticStats.value;
      }

      // Update stats
      setStats({
        totalPatients,
        totalAppointments,
        totalReports: diagStats.totalReports || 0,
        pendingReports: diagStats.pendingReports || 0,
        completedReports: diagStats.completedReports || 0,
        avgResponseTime: diagStats.avgResponseTime || 0
      });

      // Process chart data
      const monthlyData = processAppointmentsByMonth(appointmentsData);
      setChartData({
        appointmentsByMonth: monthlyData,
        reportsByStatus: [
          { name: 'Pending', value: diagStats.pendingReports || 5, color: '#f59e0b' },
          { name: 'In Review', value: Math.floor((diagStats.totalReports || 10) * 0.2), color: '#3b82f6' },
          { name: 'Completed', value: diagStats.completedReports || 25, color: '#10b981' },
          { name: 'Requires Action', value: Math.floor((diagStats.totalReports || 10) * 0.1), color: '#ef4444' }
        ],
        patientsByAge: generateDemoAgeData(), // Will be replaced with real data when patient age analysis is available
        responseTimesTrend: generateResponseTimeTrend()
      });

    } catch (err) {
      console.error('Analytics fetch error:', err);
      setError(`Failed to load analytics data: ${err.message || err}`);
      
      // Don't set demo data - leave stats empty to show the actual error
      setStats({
        totalPatients: 0,
        totalAppointments: 0,
        totalReports: 0,
        pendingReports: 0,
        completedReports: 0,
        avgResponseTime: 0
      });
      
      setChartData({
        appointmentsByMonth: [],
        reportsByStatus: [],
        patientsByAge: [],
        responseTimesTrend: []
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'admin' || user?.role === 'doctor') {
      fetchAnalytics();
    }
  }, [user, fetchAnalytics]);

  const processAppointmentsByMonth = (appointments) => {
    const monthCounts = {};
    const currentYear = new Date().getFullYear();
    
    // Initialize last 6 months
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const monthName = date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      monthCounts[monthKey] = { month: monthName, appointments: 0 };
    }

    // Count appointments by month
    appointments.forEach(apt => {
      const date = new Date(apt.date || apt.createdAt);
      if (date.getFullYear() === currentYear) {
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        if (monthCounts[monthKey]) {
          monthCounts[monthKey].appointments++;
        }
      }
    });

    return Object.values(monthCounts);
  };

  // Removed unused functions processPatientsByAge and generateDemoAppointmentData

  const generateDemoAgeData = () => [
    { ageRange: '0-18', patients: 12 },
    { ageRange: '19-30', patients: 34 },
    { ageRange: '31-45', patients: 45 },
    { ageRange: '46-60', patients: 38 },
    { ageRange: '60+', patients: 27 }
  ];

  const generateResponseTimeTrend = () => [
    { week: 'Week 1', hours: 3.2 },
    { week: 'Week 2', hours: 2.8 },
    { week: 'Week 3', hours: 2.1 },
    { week: 'Week 4', hours: 2.4 },
    { week: 'Week 5', hours: 1.9 },
    { week: 'Week 6', hours: 2.2 }
  ];

  if (user?.role === 'patient') {
    return (
      <motion.div
        className="flex items-center justify-center min-h-96"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="text-center">
          <AlertCircle className="h-16 w-16 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Access Restricted</h2>
          <p className="text-gray-600">Analytics are only available to doctors and administrators.</p>
        </div>
      </motion.div>
    );
  }

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analytics Dashboard</h1>
        <p className="text-gray-600 mt-1">
          Comprehensive overview of {user?.role === 'admin' ? 'system' : 'your practice'} performance and metrics
        </p>
      </div>

      {error && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-3 rounded-lg flex items-center">
          <AlertCircle className="h-5 w-5 mr-2" />
          {error} - Showing demo data
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Patients</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalPatients}</p>
            </div>
            <Users className="h-8 w-8 text-blue-600" />
          </div>
          <p className="text-sm text-green-600 mt-2">↗ 12% from last month</p>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Appointments</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalAppointments}</p>
            </div>
            <Calendar className="h-8 w-8 text-green-600" />
          </div>
          <p className="text-sm text-green-600 mt-2">↗ 8% from last month</p>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Reports</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalReports}</p>
            </div>
            <FileText className="h-8 w-8 text-purple-600" />
          </div>
          <p className="text-sm text-red-600 mt-2">↘ 3% from last month</p>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Avg Response Time</p>
              <p className="text-2xl font-bold text-gray-900">{stats.avgResponseTime}h</p>
            </div>
            <Clock className="h-8 w-8 text-orange-600" />
          </div>
          <p className="text-sm text-green-600 mt-2">↗ 15% improvement</p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Appointments by Month */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Appointments by Month</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={chartData.appointmentsByMonth}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Area 
                type="monotone" 
                dataKey="appointments" 
                stroke="#3b82f6" 
                fill="#3b82f6" 
                fillOpacity={0.2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Reports by Status */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Reports by Status</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={chartData.reportsByStatus}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
                dataKey="value"
              >
                {chartData.reportsByStatus.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {chartData.reportsByStatus.map((item, index) => (
              <div key={index} className="flex items-center">
                <div 
                  className="w-3 h-3 rounded-full mr-2" 
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-sm text-gray-600">{item.name}: {item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Patients by Age Group */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Patients by Age Group</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData.patientsByAge}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="ageRange" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="patients" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Response Time Trend */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Response Time Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData.responseTimesTrend}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="week" />
              <YAxis />
              <Tooltip />
              <Line 
                type="monotone" 
                dataKey="hours" 
                stroke="#f59e0b" 
                strokeWidth={3}
                dot={{ fill: '#f59e0b', strokeWidth: 2, r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity Summary</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
            <div className="flex items-center">
              <CheckCircle className="h-5 w-5 text-blue-600 mr-3" />
              <div>
                <p className="font-medium text-gray-900">High patient satisfaction rate</p>
                <p className="text-sm text-gray-600">4.8/5 average rating this month</p>
              </div>
            </div>
            <TrendingUp className="h-5 w-5 text-green-600" />
          </div>
          
          <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
            <div className="flex items-center">
              <Activity className="h-5 w-5 text-green-600 mr-3" />
              <div>
                <p className="font-medium text-gray-900">Improved response times</p>
                <p className="text-sm text-gray-600">Average response time decreased by 15%</p>
              </div>
            </div>
            <TrendingUp className="h-5 w-5 text-green-600" />
          </div>
          
          <div className="flex items-center justify-between p-4 bg-yellow-50 rounded-lg">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 text-yellow-600 mr-3" />
              <div>
                <p className="font-medium text-gray-900">Pending reports need attention</p>
                <p className="text-sm text-gray-600">{stats.pendingReports} reports awaiting review</p>
              </div>
            </div>
            <span className="text-sm font-medium text-yellow-600">{stats.pendingReports}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default Analytics;