import api from './api';

const systemService = {
  // Get all system settings
  async getAllSettings() {
    try {
      const response = await api.get('/system/settings');
      return response.data.settings;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get settings by category
  async getSettingsByCategory(category) {
    try {
      const response = await api.get(`/system/settings/category/${category}`);
      return response.data.settings;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get single setting
  async getSetting(key) {
    try {
      const response = await api.get(`/system/settings/${key}`);
      return response.data.setting;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Update setting
  async updateSetting(key, value, reason) {
    try {
      const response = await api.put(`/system/settings/${key}`, {
        value,
        reason
      });
      return response.data.setting;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Bulk update settings
  async bulkUpdateSettings(updates) {
    try {
      const response = await api.put('/system/settings/bulk', { updates });
      return response.data.settings;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Reset setting to default
  async resetSetting(key) {
    try {
      const response = await api.post(`/system/settings/${key}/reset`);
      return response.data.setting;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Reset all settings to defaults
  async resetAllSettings() {
    try {
      const response = await api.post('/system/settings/reset-all');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Export settings
  async exportSettings() {
    try {
      const response = await api.get('/system/settings/export', {
        responseType: 'blob'
      });
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `system-settings-${new Date().toISOString()}.json`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      return true;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Import settings
  async importSettings(file) {
    try {
      const formData = new FormData();
      formData.append('settings', file);
      
      const response = await api.post('/system/settings/import', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get system health
  async getSystemHealth() {
    try {
      const response = await api.get('/system/health');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get system logs
  async getSystemLogs(filters = {}) {
    try {
      const response = await api.get('/system/logs', { params: filters });
      return response.data.logs;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Clear cache
  async clearCache(cacheType = 'all') {
    try {
      const response = await api.post('/system/cache/clear', { type: cacheType });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get feature flags
  async getFeatureFlags() {
    try {
      const response = await api.get('/system/feature-flags');
      return response.data.flags;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Update feature flag
  async updateFeatureFlag(flag, enabled) {
    try {
      const response = await api.put(`/system/feature-flags/${flag}`, { enabled });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get system statistics
  async getSystemStats() {
    try {
      const response = await api.get('/system/stats');
      return response.data.stats;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Backup database
  async backupDatabase() {
    try {
      const response = await api.post('/system/backup');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get backup list
  async getBackups() {
    try {
      const response = await api.get('/system/backups');
      return response.data.backups;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Restore from backup
  async restoreBackup(backupId) {
    try {
      const response = await api.post(`/system/restore/${backupId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  }
};

export default systemService;
