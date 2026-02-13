import { get, post, put, uploadFiles } from './api';

class DiagnosticService {
  // Submit symptoms for analysis
  async analyzeSymptoms(symptomsData) {
    // Use public endpoint for patient symptom analysis
    const response = await post('/diagnostics/public/analyze', symptomsData);
    return response;
  }

  // Upload medical images
  async uploadImages(files, metadata = {}, config = {}) {
    const response = await uploadFiles('/diagnostics/upload', files, metadata, config.onUploadProgress);
    return response;
  }

  // Get diagnostic reports
  async getReports(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const response = await get(`/diagnostics/reports?${queryString}`);
    return response;
  }

  // Get report by ID
  async getReport(id) {
    const response = await get(`/diagnostics/reports/${id}`);
    return response;
  }

  // Update report (doctors only)
  async updateReport(id, reportData) {
    const response = await put(`/diagnostics/reports/${id}`, reportData);
    return response;
  }

  // Get reports for specific patient
  async getPatientReports(patientId, params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const response = await get(`/diagnostics/patient/${patientId}?${queryString}`);
    return response;
  }

  // Get diagnostic statistics
  async getStats() {
    const response = await get('/diagnostics/stats');
    return response;
  }
}

const diagnosticService = new DiagnosticService();
export default diagnosticService;