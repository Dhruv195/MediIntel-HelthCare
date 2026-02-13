import { get, del } from './api';

const documentService = {
  // Upload documents for a visit
  async uploadDocuments(visitId, files) {
    try {
      console.log('📄 Uploading documents for visit:', visitId);
      
      const formData = new FormData();
      files.forEach((file) => {
        formData.append('documents', file);
      });
      formData.append('visitId', visitId);
      
      const response = await fetch('/api/v1/documents/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: formData
      });
      
      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`);
      }
      
      const result = await response.json();
      console.log('✅ Documents uploaded:', result);
      return result;
    } catch (error) {
      console.error('❌ Document upload error:', error);
      throw error;
    }
  },

  // Get documents for a patient
  async getPatientDocuments(patientId) {
    try {
      console.log('📋 Fetching patient documents:', patientId);
      const response = await get(`/documents/patient/${patientId}`);
      console.log('✅ Patient documents:', response);
      return response;
    } catch (error) {
      console.error('❌ Patient documents error:', error);
      throw error;
    }
  },

  // Get documents for a visit
  async getVisitDocuments(visitId) {
    try {
      console.log('📋 Fetching visit documents:', visitId);
      const response = await get(`/documents/visit/${visitId}`);
      console.log('✅ Visit documents:', response);
      return response;
    } catch (error) {
      console.error('❌ Visit documents error:', error);
      throw error;
    }
  },

  // Delete a document
  async deleteDocument(documentId) {
    try {
      console.log('🗑️ Deleting document:', documentId);
      const response = await del(`/documents/${documentId}`);
      console.log('✅ Document deleted:', response);
      return response;
    } catch (error) {
      console.error('❌ Document delete error:', error);
      throw error;
    }
  },

  // Download a document
  async downloadDocument(documentId) {
    try {
      console.log('💾 Downloading document:', documentId);
      const response = await fetch(`/api/v1/documents/${documentId}/download`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Download failed');
      }
      
      return response.blob();
    } catch (error) {
      console.error('❌ Document download error:', error);
      throw error;
    }
  }
};

export default documentService;
