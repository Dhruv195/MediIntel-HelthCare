import api from './api';

const analyticsService = {
  // Get doctor analytics
  getDoctorAnalytics: async (doctorId, period = 'month') => {
    try {
      const response = await api.get(`/analytics/doctor/${doctorId}`, {
        params: { period }
      });
      return response.data;
    } catch (error) {
      console.error('Get doctor analytics error:', error);
      throw error.response?.data || error;
    }
  },

  // Get appointment analytics
  getAppointmentAnalytics: async (filters = {}) => {
    try {
      const response = await api.get('/analytics/appointments', {
        params: filters
      });
      return response.data;
    } catch (error) {
      console.error('Get appointment analytics error:', error);
      throw error.response?.data || error;
    }
  },

  // Get revenue analytics
  getRevenueAnalytics: async (filters = {}) => {
    try {
      const response = await api.get('/analytics/revenue', {
        params: filters
      });
      return response.data;
    } catch (error) {
      console.error('Get revenue analytics error:', error);
      throw error.response?.data || error;
    }
  },

  // Get patient analytics
  getPatientAnalytics: async (filters = {}) => {
    try {
      const response = await api.get('/analytics/patients', {
        params: filters
      });
      return response.data;
    } catch (error) {
      console.error('Get patient analytics error:', error);
      throw error.response?.data || error;
    }
  },

  // Get AI usage analytics
  getAIUsageAnalytics: async (filters = {}) => {
    try {
      const response = await api.get('/analytics/ai-usage', {
        params: filters
      });
      return response.data;
    } catch (error) {
      console.error('Get AI usage analytics error:', error);
      throw error.response?.data || error;
    }
  },

  // Get weekly analytics
  getWeeklyAnalytics: async () => {
    try {
      const response = await api.get('/analytics/weekly');
      return response.data;
    } catch (error) {
      console.error('Get weekly analytics error:', error);
      // Return mock data for now
      return {
        appointments: 15,
        newPatients: 8,
        revenue: 12500,
        trend: {
          appointments: 12,
          patients: 15,
          revenue: 8
        }
      };
    }
  },

  // Get today's analytics
  getTodayAnalytics: async () => {
    try {
      const response = await api.get('/analytics/today');
      return response.data;
    } catch (error) {
      console.error('Get today analytics error:', error);
      // Don't return mock data - let the error propagate
      throw error;
    }
  },

  // Get specialty analytics
  getSpecialtyAnalytics: async (filters = {}) => {
    try {
      const response = await api.get('/analytics/specialties', {
        params: filters
      });
      return response.data;
    } catch (error) {
      console.error('Get specialty analytics error:', error);
      throw error.response?.data || error;
    }
  },

  // Export analytics data
  exportAnalytics: async (type, filters = {}) => {
    try {
      const response = await api.post('/analytics/export', {
        type,
        filters
      });
      return response.data;
    } catch (error) {
      console.error('Export analytics error:', error);
      throw error.response?.data || error;
    }
  },

  // Mock analytics data for development
  getMockDoctorAnalytics: () => {
    return {
      summary: {
        totalAppointments: 142,
        completedAppointments: 128,
        cancelledAppointments: 8,
        noShowAppointments: 6,
        averageConsultationTime: 23.5,
        totalRevenue: 89600,
        averageRating: 4.8,
        completionRate: 90.1
      },
      appointments: {
        daily: [
          { date: '2024-01-01', count: 5 },
          { date: '2024-01-02', count: 8 },
          { date: '2024-01-03', count: 6 },
          { date: '2024-01-04', count: 7 },
          { date: '2024-01-05', count: 9 }
        ],
        byStatus: {
          completed: 128,
          cancelled: 8,
          noShow: 6
        },
        byType: {
          inPerson: 102,
          video: 40
        }
      },
      revenue: {
        monthly: [
          { month: 'Jan', revenue: 89600 },
          { month: 'Feb', revenue: 92400 },
          { month: 'Mar', revenue: 87200 }
        ],
        byType: {
          consultation: 75000,
          followUp: 14600
        }
      },
      patients: {
        total: 98,
        new: 34,
        returning: 64,
        byAge: {
          '0-18': 12,
          '19-30': 28,
          '31-50': 38,
          '51+': 20
        },
        byGender: {
          male: 52,
          female: 44,
          other: 2
        }
      },
      aiUsage: {
        totalAnalyses: 45,
        symptomAnalyses: 32,
        reportGenerations: 13,
        savingsEstimate: 2250
      }
    };
  },

  getMockAppointmentTrends: () => {
    return {
      hourly: [
        { hour: '09:00', appointments: 12 },
        { hour: '10:00', appointments: 18 },
        { hour: '11:00', appointments: 22 },
        { hour: '12:00', appointments: 15 },
        { hour: '14:00', appointments: 20 },
        { hour: '15:00', appointments: 25 },
        { hour: '16:00', appointments: 19 },
        { hour: '17:00', appointments: 16 },
        { hour: '18:00', appointments: 10 }
      ],
      weekly: [
        { day: 'Mon', appointments: 28 },
        { day: 'Tue', appointments: 32 },
        { day: 'Wed', appointments: 30 },
        { day: 'Thu', appointments: 35 },
        { day: 'Fri', appointments: 29 },
        { day: 'Sat', appointments: 18 }
      ],
      monthly: [
        { week: 'Week 1', appointments: 142 },
        { week: 'Week 2', appointments: 156 },
        { week: 'Week 3', appointments: 148 },
        { week: 'Week 4', appointments: 162 }
      ]
    };
  }
};

export default analyticsService;