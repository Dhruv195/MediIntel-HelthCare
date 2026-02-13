import { get, post, put } from './api';

const visitService = {
  // Get today's queue
  async getTodayQueue(params = {}) {
    try {
      console.log('📋 Fetching today\'s queue:', params);
      const queryString = new URLSearchParams(params).toString();
      const url = queryString ? `/visits/queue/today?${queryString}` : '/visits/queue/today';
      const response = await get(url);
      console.log('✅ Queue data:', response);
      return response;
    } catch (error) {
      console.error('❌ Queue fetch error:', error);
      throw error;
    }
  },

  // Create new visit
  async createVisit(patientId, visitData) {
    try {
      console.log('🎫 Creating visit for patient:', patientId, visitData);
      const response = await post(`/patients/${patientId}/visits`, visitData);
      console.log('✅ Visit created:', response);
      return response;
    } catch (error) {
      console.error('❌ Visit creation error:', error);
      throw error;
    }
  },

  // Get visit details
  async getVisitDetails(visitId) {
    try {
      console.log('📋 Fetching visit details:', visitId);
      const response = await get(`/visits/${visitId}`);
      console.log('✅ Visit details:', response);
      return response;
    } catch (error) {
      console.error('❌ Visit details error:', error);
      throw error;
    }
  },

  // Update visit status
  async updateVisitStatus(visitId, status, reason = null) {
    try {
      console.log('📝 Updating visit status:', visitId, status);
      const data = { status };
      if (reason) data.reason = reason;
      const response = await put(`/visits/${visitId}/status`, data);
      console.log('✅ Status updated:', response);
      return response;
    } catch (error) {
      console.error('❌ Status update error:', error);
      throw error;
    }
  },

  // Update visit details
  async updateVisit(visitId, updates) {
    try {
      console.log('📝 Updating visit:', visitId, updates);
      const response = await put(`/visits/${visitId}`, updates);
      console.log('✅ Visit updated:', response);
      return response;
    } catch (error) {
      console.error('❌ Visit update error:', error);
      throw error;
    }
  },

  // Update payment status
  async updatePaymentStatus(visitId, paymentData) {
    try {
      console.log('💰 Updating payment:', visitId, paymentData);
      const response = await put(`/visits/${visitId}/payment`, paymentData);
      console.log('✅ Payment updated:', response);
      return response;
    } catch (error) {
      console.error('❌ Payment update error:', error);
      throw error;
    }
  },

  // Get next patient in queue
  async getNextPatient(doctorId = null) {
    try {
      console.log('🔄 Getting next patient');
      const url = doctorId ? `/visits/queue/next?doctorId=${doctorId}` : '/visits/queue/next';
      const response = await get(url);
      console.log('✅ Next patient:', response);
      return response;
    } catch (error) {
      console.error('❌ Next patient error:', error);
      throw error;
    }
  },

  // Call next patient
  async callNextPatient(doctorId = null) {
    try {
      console.log('📢 Calling next patient');
      const data = doctorId ? { doctorId } : {};
      const response = await post('/visits/queue/call-next', data);
      console.log('✅ Called patient:', response);
      return response;
    } catch (error) {
      console.error('❌ Call next error:', error);
      throw error;
    }
  },

  // Get visit statistics
  async getVisitStats(period = 'today') {
    try {
      console.log('📊 Fetching visit stats:', period);
      const response = await get(`/visits/stats/${period}`);
      console.log('✅ Visit stats:', response);
      return response;
    } catch (error) {
      console.error('❌ Stats error:', error);
      throw error;
    }
  },

  // Add prescription to visit
  async addPrescription(visitId, prescription) {
    try {
      console.log('💊 Adding prescription:', visitId, prescription);
      console.log('🔑 Current token:', localStorage.getItem('accessToken') ? 'Present' : 'Missing');
      const response = await put(`/visits/${visitId}`, { prescription });
      console.log('✅ Prescription added successfully:', response);
      return response;
    } catch (error) {
      console.error('❌ Prescription add error:', error);
      console.error('❌ Error details:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
        url: error.config?.url
      });
      throw error;
    }
  },

  // Add doctor notes
  async addDoctorNotes(visitId, doctorNotes) {
    try {
      console.log('📝 Adding doctor notes:', visitId, doctorNotes);
      console.log('🔑 Current token:', localStorage.getItem('accessToken') ? 'Present' : 'Missing');
      const response = await put(`/visits/${visitId}`, { doctorNotes });
      console.log('✅ Notes added successfully:', response);
      return response;
    } catch (error) {
      console.error('❌ Notes error:', error);
      console.error('❌ Error details:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
        url: error.config?.url
      });
      throw error;
    }
  },

  // Add vitals to visit
  async addVitals(visitId, vitals) {
    try {
      console.log('🫀 Adding vitals:', visitId, vitals);
      const response = await put(`/visits/${visitId}`, { vitals });
      console.log('✅ Vitals added:', response);
      return response;
    } catch (error) {
      console.error('❌ Vitals add error:', error);
      throw error;
    }
  },

  // Add notes to visit (alias for addDoctorNotes)
  async addNotes(visitId, notes) {
    return this.addDoctorNotes(visitId, notes);
  },



  // Get today's analytics (including visits as appointments)
  async getTodayAnalytics() {
    try {
      const response = await get('/analytics/today');
      return response;
    } catch (error) {
      console.error('❌ Today analytics error:', error);
      throw error;
    }
  },

  // Get visits formatted as appointments for the appointments page
  async getAppointments(params = {}) {
    try {
      console.log('📅 Fetching visits as appointments:', params);
      const response = await get('/visits', params);
      return {
        visits: response.visits || [],
        pagination: response.pagination || {}
      };
    } catch (error) {
      console.error('❌ Visits as appointments error:', error);
      // Return empty data on error instead of throwing
      return { visits: [], pagination: {} };
    }
  },

  // Complete current consultation
  async completeConsultation(visitId, completionData = {}) {
    try {
      console.log('✅ Completing consultation for visit:', visitId, completionData);
      // First try the current/complete endpoint
      try {
        const response = await put('/visits/current/complete', completionData);
        console.log('✅ Consultation completed via current/complete:', response);
        return response;
      } catch (currentError) {
        console.log('⚠️ Current/complete failed, trying individual visit completion:', currentError.message);
        // Fallback to individual visit completion
        const response = await put(`/visits/${visitId}/status`, { status: 'completed', ...completionData });
        console.log('✅ Consultation completed via individual visit:', response);
        return response;
      }
    } catch (error) {
      console.error('❌ Complete consultation error:', error);
      throw error;
    }
  },

  // Update prescription
  async updatePrescription(visitId, prescription) {
    try {
      console.log('💊 Updating prescription for visit:', visitId);
      const response = await put(`/visits/${visitId}/prescription`, { prescription });
      console.log('✅ Prescription updated:', response);
      return response;
    } catch (error) {
      console.error('❌ Update prescription error:', error);
      throw error;
    }
  },

  // Update vitals
  async updateVitals(visitId, vitals) {
    try {
      console.log('🩺 Updating vitals for visit:', visitId);
      const response = await put(`/visits/${visitId}/vitals`, { vitals });
      console.log('✅ Vitals updated:', response);
      return response;
    } catch (error) {
      console.error('❌ Update vitals error:', error);
      throw error;
    }
  },

  // Update doctor notes
  async updateNotes(visitId, notes) {
    try {
      console.log('📝 Updating notes for visit:', visitId);
      const response = await put(`/visits/${visitId}/notes`, { notes });
      console.log('✅ Notes updated:', response);
      return response;
    } catch (error) {
      console.error('❌ Update notes error:', error);
      throw error;
    }
  },

  // Schedule follow-up
  async scheduleFollowUp(visitId, followUpDate) {
    try {
      console.log('📅 Scheduling follow-up for visit:', visitId, followUpDate);
      const response = await post(`/visits/${visitId}/follow-up`, { followUpDate });
      console.log('✅ Follow-up scheduled:', response);
      return response;
    } catch (error) {
      console.error('❌ Schedule follow-up error:', error);
      throw error;
    }
  }
};

export default visitService;
