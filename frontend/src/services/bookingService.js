import api from './api';

const API_VERSION = '/api/v1';

const bookingService = {
  // Create a new booking session
  createBookingSession: async (source = 'web') => {
    try {
      const response = await api.post(`${API_VERSION}/appointments/booking/session`, {
        source,
        deviceType: detectDeviceType()
      });
      return response.data;
    } catch (error) {
      console.error('Create booking session error:', error);
      throw error.response?.data || error;
    }
  },

  // Update booking session data
  updateBookingSession: async (sessionId, data) => {
    try {
      const response = await api.put(
        `${API_VERSION}/appointments/booking/session/${sessionId}`,
        data
      );
      return response.data;
    } catch (error) {
      console.error('Update booking session error:', error);
      throw error.response?.data || error;
    }
  },

  // Search available doctors
  searchDoctors: async ({ specialty, city, available, date }) => {
    try {
      const response = await api.post(`${API_VERSION}/appointments/search-doctors`, {
        specialty,
        city,
        available,
        date
      });
      return response.data.doctors;
    } catch (error) {
      console.error('Search doctors error:', error);
      throw error.response?.data || error;
    }
  },

  // Get doctor availability
  getDoctorAvailability: async (doctorId, date) => {
    try {
      const response = await api.get(
        `${API_VERSION}/appointments/doctor/${doctorId}/availability`,
        { params: { date } }
      );
      return response.data;
    } catch (error) {
      console.error('Get doctor availability error:', error);
      throw error.response?.data || error;
    }
  },

  // Send OTP for booking verification
  sendBookingOTP: async (sessionId, email, phone) => {
    try {
      const response = await api.post(`${API_VERSION}/appointments/booking/send-otp`, {
        sessionId,
        email,
        phone
      });
      return response.data;
    } catch (error) {
      console.error('Send OTP error:', error);
      throw error.response?.data || error;
    }
  },

  // Confirm booking with OTP
  confirmBooking: async (sessionId, otp, bookingData) => {
    try {
      const response = await api.post(`${API_VERSION}/appointments/booking/confirm`, {
        sessionId,
        otp,
        bookingData
      });
      return response.data;
    } catch (error) {
      console.error('Confirm booking error:', error);
      throw error.response?.data || error;
    }
  },

  // Prepare booking data for confirmation
  prepareBookingData: (sessionData) => {
    return {
      patientInfo: {
        firstName: sessionData.patientInfo?.firstName,
        lastName: sessionData.patientInfo?.lastName,
        age: parseInt(sessionData.patientInfo?.age),
        gender: sessionData.patientInfo?.gender,
        phone: sessionData.patientInfo?.phone,
        email: sessionData.patientInfo?.email,
        preferredLanguage: sessionData.patientInfo?.preferredLanguage || 'en',
        emergencyContact: sessionData.patientInfo?.emergencyContact
      },
      symptoms: {
        description: sessionData.symptoms?.description,
        categories: sessionData.symptoms?.categories || [],
        severity: sessionData.symptoms?.severity || 5,
        duration: sessionData.symptoms?.duration,
        onset: sessionData.symptoms?.onset,
        currentMedications: sessionData.symptoms?.currentMedications || [],
        allergies: sessionData.symptoms?.allergies || [],
        chronicConditions: sessionData.symptoms?.chronicConditions || []
      },
      doctorSelection: {
        selectedDoctorId: sessionData.doctorSelection?.doctorId,
        selectedDoctor: sessionData.doctorSelection?.doctor,
        selectionReason: sessionData.doctorSelection?.reason
      },
      scheduling: {
        preferredDate: sessionData.scheduling?.date,
        selectedSlot: sessionData.scheduling?.slot,
        appointmentType: sessionData.scheduling?.type || 'in_person',
        timeWindow: sessionData.scheduling?.timeWindow
      },
      review: {
        documents: sessionData.documents || [],
        notes: sessionData.review?.notes,
        consentGiven: true
      }
    };
  }
};

// Helper function to detect device type
function detectDeviceType() {
  const userAgent = navigator.userAgent.toLowerCase();
  if (/mobile|android|iphone|ipad|tablet/i.test(userAgent)) {
    return 'mobile';
  }
  return 'desktop';
}

export default bookingService;
