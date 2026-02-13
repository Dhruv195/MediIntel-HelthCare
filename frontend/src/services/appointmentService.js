import { get, post, put, del } from './api';

class AppointmentService {
  // Get appointments
  async getAppointments(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const response = await get(`/appointments?${queryString}`);
    return response;
  }

  // Get appointment by ID
  async getAppointment(id) {
    const response = await get(`/appointments/${id}`);
    return response;
  }

  // Create appointment
  async createAppointment(appointmentData) {
    const response = await post('/appointments', appointmentData);
    return response;
  }

  // Update appointment
  async updateAppointment(id, appointmentData) {
    const response = await put(`/appointments/${id}`, appointmentData);
    return response;
  }

  // Update appointment status
  async updateAppointmentStatus(id, status, reason = '') {
    const response = await put(`/appointments/${id}/status`, { status, reason });
    return response;
  }

  // Cancel appointment
  async cancelAppointment(id, reason) {
    const response = await put(`/appointments/${id}`, {
      status: 'cancelled',
      cancellationReason: reason
    });
    return response;
  }

  // Delete appointment
  async deleteAppointment(id) {
    const response = await del(`/appointments/${id}`);
    return response;
  }

  // Get upcoming appointments
  async getUpcomingAppointments() {
    const response = await get('/appointments/upcoming');
    return response;
  }

  // Get today's appointments
  async getTodayAppointments() {
    const today = new Date().toISOString().split('T')[0];
    const response = await get(`/appointments?date=${today}&page=1&limit=50`);
    return response.appointments || [];
  }

  // Check doctor availability
  async checkDoctorAvailability(doctorId, date) {
    const response = await get(`/appointments/doctor/${doctorId}/availability?date=${date}`);
    return response;
  }

  // Draft management (client-side for now)
  async saveDraft(draftData) {
    try {
      const drafts = this.getDrafts();
      const existingIndex = drafts.findIndex(d => d.id === draftData.id);
      
      if (existingIndex >= 0) {
        drafts[existingIndex] = draftData;
      } else {
        drafts.push(draftData);
      }
      
      localStorage.setItem('appointmentDrafts', JSON.stringify(drafts));
      return { success: true };
    } catch (error) {
      console.error('Failed to save draft:', error);
      throw error;
    }
  }

  getDrafts() {
    try {
      const drafts = localStorage.getItem('appointmentDrafts');
      return drafts ? JSON.parse(drafts) : [];
    } catch (error) {
      console.error('Failed to get drafts:', error);
      return [];
    }
  }

  async deleteDraft(draftId) {
    try {
      const drafts = this.getDrafts();
      const updatedDrafts = drafts.filter(d => d.id !== draftId);
      localStorage.setItem('appointmentDrafts', JSON.stringify(updatedDrafts));
      return { success: true };
    } catch (error) {
      console.error('Failed to delete draft:', error);
      throw error;
    }
  }

  // Create booking session for non-logged-in users
  async createBookingSession(sessionData) {
    try {
      console.log('📝 Creating booking session:', sessionData);
      const response = await post('/appointments/booking/session', sessionData);
      console.log('✅ Booking session created:', response);
      return response;
    } catch (error) {
      console.error('❌ Create booking session error:', error);
      throw error;
    }
  }

  // Send OTP for booking verification
  async sendBookingOTP(sessionId, email, phone) {
    try {
      console.log('📧 Sending booking OTP:', { sessionId, email, phone });
      const response = await post('/appointments/booking/send-otp', { sessionId, email, phone });
      console.log('✅ OTP sent successfully:', response);
      return response;
    } catch (error) {
      console.error('❌ Send OTP error:', error);
      throw error;
    }
  }

  // Verify OTP and book appointment
  async verifyAndBook(sessionId, otp) {
    try {
      console.log('🔐 Verifying and booking appointment:', { sessionId, otp });
      const response = await post('/appointments/booking/confirm', { sessionId, otp });
      console.log('✅ Appointment verified and booked:', response);
      return response;
    } catch (error) {
      console.error('❌ Verify and book error:', error);
      throw error;
    }
  }

  // Get available slots for a doctor
  async getAvailableSlots(doctorId, date) {
    try {
      console.log('🕐 Fetching available slots via appointmentService for doctor:', doctorId, 'date:', date);
      const response = await get(`/appointments/doctor/${doctorId}/availability?date=${date}`);
      console.log('✅ Available slots response via appointmentService:', response);
      return response;
    } catch (error) {
      console.error('❌ Get available slots error via appointmentService:', error);
      throw error;
    }
  }
}

const appointmentService = new AppointmentService();

export default appointmentService;