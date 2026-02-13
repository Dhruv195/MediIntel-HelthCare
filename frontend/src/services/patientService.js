import { get, post, put } from './api';

const patientService = {
  // Search patient by phone
  async searchByPhone(phone) {
    try {
      console.log('🔍 Searching patient by phone:', phone);
      const response = await get(`/patients/search?phone=${phone}`);
      console.log('✅ Patient search response:', response);
      return response;
    } catch (error) {
      console.error('❌ Patient search error:', error);
      throw error;
    }
  },

  // Search patients by query
  async searchPatients(query) {
    try {
      console.log('🔍 Searching patients:', query);
      const response = await get(`/patients/search?q=${query}`);
      console.log('✅ Patients search response:', response);
      return response;
    } catch (error) {
      console.error('❌ Patients search error:', error);
      throw error;
    }
  },

  // Get all patients with pagination
  async getPatients(params = {}) {
    try {
      console.log('📋 Fetching patients with params:', params);
      const response = await get('/patients', { params });
      console.log('✅ Patients fetched:', response.patients?.length || 0);
      return response;
    } catch (error) {
      console.error('❌ Get patients error:', error);
      throw error;
    }
  },

  // Create new patient
  async createPatient(patientData) {
    try {
      console.log('📝 Creating patient:', patientData);
      const response = await post('/patients', patientData);
      console.log('✅ Patient created:', response);
      return response;
    } catch (error) {
      console.error('❌ Patient creation error:', error);
      throw error;
    }
  },

  // Update patient
  async updatePatient(patientId, updates) {
    try {
      console.log('📝 Updating patient:', patientId, updates);
      const response = await put(`/patients/${patientId}`, updates);
      console.log('✅ Patient updated:', response);
      return response;
    } catch (error) {
      console.error('❌ Patient update error:', error);
      throw error;
    }
  },

  // Get patient details with history
  async getPatientDetails(patientId) {
    try {
      console.log('📋 Fetching patient details:', patientId);
      const response = await get(`/patients/${patientId}`);
      console.log('✅ Patient details:', response);
      return response;
    } catch (error) {
      console.error('❌ Patient details error:', error);
      throw error;
    }
  },

  // Update patient consent
  async updateConsent(patientId, consentData) {
    try {
      console.log('📝 Updating consent:', patientId, consentData);
      const response = await put(`/patients/${patientId}/consent`, consentData);
      console.log('✅ Consent updated:', response);
      return response;
    } catch (error) {
      console.error('❌ Consent update error:', error);
      throw error;
    }
  },

  // Get today's patients
  async getTodayPatients(doctorId = null) {
    try {
      console.log('📋 Fetching today\'s patients');
      const url = doctorId ? `/patients/clinic/today?doctorId=${doctorId}` : '/patients/clinic/today';
      const response = await get(url);
      console.log('✅ Today\'s patients:', response);
      return response;
    } catch (error) {
      console.error('❌ Today\'s patients error:', error);
      throw error;
    }
  },

  // Bulk import patients
  async importPatients(patientsData) {
    try {
      console.log('📤 Importing patients:', patientsData.length);
      const response = await post('/patients/import', { patients: patientsData });
      console.log('✅ Import results:', response);
      return response;
    } catch (error) {
      console.error('❌ Import error:', error);
      throw error;
    }
  },

  // Get clinic doctors (for dropdown)
  async getClinicDoctors() {
    try {
      console.log('👨‍⚕️ Fetching clinic doctors for patient registration');
      const response = await get('/users/doctors/for-registration');
      console.log('✅ Doctors for registration:', response);
      return response;
    } catch (error) {
      console.error('❌ Doctors fetch error:', error);
      console.log('🔄 Falling back to demo data due to error');
      // Fallback to demo data if API fails
      return {
        success: true,
        doctors: [
          {
            _id: 'demo-doc-1',
            name: 'Dr. Demo Doctor',
            role: 'doctor',
            email: 'demo@mediintel.com',
            professionalInfo: {
              specializations: { primary: 'General Medicine' },
              consultationFees: { inPerson: 500 }
            },
            practiceSettings: { consultationFee: 500 },
            isActive: true,
            verified: true
          }
        ],
        total: 1
      };
    }
  },

  // Get all patients with pagination and filtering
  async getAllPatients(params = {}) {
    try {
      console.log('📋 Fetching all patients with params:', params);
      const queryString = new URLSearchParams(params).toString();
      const url = queryString ? `/patients?${queryString}` : '/patients';
      const response = await get(url);
      console.log('✅ Patients list:', response);
      return response;
    } catch (error) {
      console.error('❌ Patients list fetch error:', error);
      throw error;
    }
  }
};

export default patientService;
