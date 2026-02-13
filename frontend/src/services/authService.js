import { get, post, put, setTokens, clearTokens, getTokens } from './api';

class AuthService {
  // Login user
  async login(email, password) {
    try {
      const response = await post('/auth/login', { email, password });
      
      if (response.tokens) {
        setTokens(response.tokens);
      }
      
      return response;
    } catch (error) {
      // If login fails due to network, the API service will handle demo mode
      throw error;
    }
  }

  // Register user
  async register(userData) {
    const response = await post('/auth/register', userData);
    
    if (response.tokens) {
      setTokens(response.tokens);
    }
    
    return response;
  }

  // Register doctor (individual or organization)
  async registerDoctor(userData) {
    const response = await post('/auth/register/doctor', userData);
    
    if (response.tokens) {
      setTokens(response.tokens);
    }
    
    return response;
  }

  // Logout user
  async logout(refreshToken) {
    try {
      await post('/auth/logout', { refreshToken });
    } catch (error) {
      // Continue with logout even if server request fails
      console.warn('Logout server request failed:', error);
    } finally {
      clearTokens();
    }
  }

  // Logout from all devices
  async logoutAll() {
    try {
      await post('/auth/logout-all');
    } catch (error) {
      console.warn('Logout all server request failed:', error);
    } finally {
      clearTokens();
    }
  }

  // Refresh access token
  async refreshToken(refreshToken) {
    const response = await post('/auth/refresh', { refreshToken });
    
    if (response.tokens) {
      setTokens(response.tokens);
    }
    
    return response;
  }

  // Get current user
  async getCurrentUser() {
    const response = await get('/auth/me');
    return response;
  }

  // Update user profile
  async updateProfile(profileData) {
    const response = await put('/users/profile', profileData);
    return response;
  }

  // Change password
  async changePassword(currentPassword, newPassword) {
    const response = await put('/users/change-password', {
      currentPassword,
      newPassword
    });
    
    // Don't clear tokens here - let the component handle it
    // This ensures the API call completes successfully first
    
    return response;
  }

  // Update practice settings
  async updatePracticeSettings(settingsData) {
    const response = await put('/users/practice-settings', settingsData);
    return response;
  }

  // Update notification settings
  async updateNotificationSettings(settingsData) {
    const response = await put('/users/notification-settings', settingsData);
    return response;
  }

  // Update user preferences
  async updatePreferences(preferencesData) {
    const response = await put('/users/preferences', preferencesData);
    return response;
  }

  // Get login history
  async getLoginHistory(limit = 10) {
    const response = await get(`/users/login-history?limit=${limit}`);
    return response;
  }

  // Upload profile image
  async uploadProfileImage(file) {
    const formData = new FormData();
    formData.append('profileImage', file);
    
    const response = await post('/users/profile/upload-image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    return response;
  }

  // Check if user is authenticated
  isAuthenticated() {
    const { accessToken } = getTokens();
    return !!accessToken;
  }

  // Get current tokens
  getTokens() {
    return getTokens();
  }

  // Set tokens
  setTokens(tokens) {
    setTokens(tokens);
  }

  // Clear tokens
  clearTokens() {
    clearTokens();
  }

  // Get user role from token (client-side parsing)
  getUserRole() {
    const { accessToken } = getTokens();
    
    if (!accessToken) {
      return null;
    }
    
    try {
      // Parse JWT token (note: this is just for convenience, not for security)
      const base64Url = accessToken.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      
      const payload = JSON.parse(jsonPayload);
      return payload.role;
    } catch (error) {
      console.warn('Error parsing token:', error);
      return null;
    }
  }

  // Check if token is expired (client-side check)
  isTokenExpired() {
    const { accessToken } = getTokens();
    
    if (!accessToken) {
      return true;
    }
    
    try {
      const base64Url = accessToken.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      
      const payload = JSON.parse(jsonPayload);
      const currentTime = Date.now() / 1000;
      
      return payload.exp < currentTime;
    } catch (error) {
      console.warn('Error checking token expiration:', error);
      return true;
    }
  }

  // Email verification methods
  async verifyEmail(email, code) {
    const response = await post('/auth/verify-email', { email, code });
    return response;
  }

  async sendVerificationCode(email) {
    const response = await post('/auth/send-code', { email });
    return response;
  }

  // Google OAuth methods
  initiateGoogleLogin() {
    const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000/api/v1';
    window.location.href = `${baseUrl}/auth/google`;
  }

  async handleGoogleCallback(searchParams) {
    const token = searchParams.get('token');
    const refresh = searchParams.get('refresh');
    const userString = searchParams.get('user');
    
    if (token && refresh && userString) {
      const tokens = {
        accessToken: token,
        refreshToken: refresh,
        expiresIn: '15m'
      };
      
      const user = JSON.parse(decodeURIComponent(userString));
      
      setTokens(tokens);
      
      return { user, tokens };
    } else {
      throw new Error('Invalid Google OAuth callback');
    }
  }
}

const authService = new AuthService();
export default authService;