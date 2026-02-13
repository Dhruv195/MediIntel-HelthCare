import { get, put } from './api';

const doctorService = {
  // Search doctors based on filters
  searchDoctors: async (filters = {}) => {
    try {
      const params = new URLSearchParams();
      
      if (filters.specialty) params.append('specialty', filters.specialty);
      if (filters.city) params.append('city', filters.city);
      if (filters.symptoms) params.append('symptoms', filters.symptoms);
      if (filters.name) params.append('search', filters.name);
      if (filters.available) params.append('available', filters.available);
      
      const response = await get(`/public/doctors?${params.toString()}`);
      return response.doctors || [];
    } catch (error) {
      console.error('Search doctors error:', error);
      throw error;
    }
  },

  // Get doctor by ID
  getDoctorById: async (doctorId) => {
    try {
      const response = await get(`/public/doctors/${doctorId}`);
      return response.doctor;
    } catch (error) {
      console.error('Get doctor error:', error);
      throw error;
    }
  },

  // Get doctor's available slots
  getAvailableSlots: async (doctorId, date) => {
    try {
      console.log('🕐 Fetching available slots for doctor:', doctorId, 'date:', date);
      const response = await get(`/appointments/doctor/${doctorId}/availability?date=${date}`);
      console.log('✅ Available slots response:', response);
      return response;
    } catch (error) {
      console.error('❌ Get available slots error:', error);
      throw error;
    }
  },

  // Get doctor's schedule
  getDoctorSchedule: async (doctorId) => {
    try {
      const response = await get(`/users/doctors/${doctorId}/schedule`);
      return response.schedule;
    } catch (error) {
      console.error('Get doctor schedule error:', error);
      throw error;
    }
  },

  // Update doctor profile (for doctors only)
  updateDoctorProfile: async (doctorId, data) => {
    try {
      const response = await put(`/users/doctors/${doctorId}`, data);
      return response;
    } catch (error) {
      console.error('Update doctor profile error:', error);
      throw error;
    }
  },

  // Get doctor's statistics
  getDoctorStats: async (doctorId) => {
    try {
      const response = await get(`/users/doctors/${doctorId}/stats`);
      return response.stats;
    } catch (error) {
      console.error('Get doctor stats error:', error);
      throw error;
    }
  },

  // Get popular specialties
  getSpecialties: async () => {
    try {
      const response = await get('/public/specialties');
      return response.specialties || [];
    } catch (error) {
      console.error('Get specialties error:', error);
      return [
        'General Physician',
        'Pediatrician',
        'Gynecologist',
        'Dermatologist',
        'Orthopedist',
        'Cardiologist',
        'Neurologist',
        'ENT Specialist',
        'Ophthalmologist',
        'Psychiatrist',
        'Dentist',
        'Ayurveda',
        'Homeopath'
      ];
    }
  }
};

export default doctorService;