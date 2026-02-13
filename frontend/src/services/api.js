import axios from 'axios';

// Create axios instance
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 seconds (increased for development)
});

// Offline mode detection
let isOfflineMode = false;

export const getOfflineMode = () => isOfflineMode;

// Token management
let accessToken = null;
let refreshToken = null;

export const setTokens = (tokens) => {
  // Validate tokens before storing
  const isValidToken = (token) => {
    if (!token || typeof token !== 'string') return false;
    // Basic JWT structure validation (header.payload.signature)
    const parts = token.split('.');
    return parts.length === 3 && parts.every(part => part.length > 0);
  };

  if (tokens?.accessToken && isValidToken(tokens.accessToken)) {
    accessToken = tokens.accessToken;
    localStorage.setItem('accessToken', accessToken);
    api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
  } else if (tokens?.accessToken) {
    console.warn('Invalid access token format, not storing');
  }
  
  if (tokens?.refreshToken && isValidToken(tokens.refreshToken)) {
    refreshToken = tokens.refreshToken;
    localStorage.setItem('refreshToken', refreshToken);
  } else if (tokens?.refreshToken) {
    console.warn('Invalid refresh token format, not storing');
  }
};

export const getTokens = () => {
  if (!accessToken) {
    accessToken = localStorage.getItem('accessToken');
    if (accessToken) {
      api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
    }
  }
  
  if (!refreshToken) {
    refreshToken = localStorage.getItem('refreshToken');
  }
  
  return { accessToken, refreshToken };
};

export const clearTokens = () => {
  accessToken = null;
  refreshToken = null;
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  delete api.defaults.headers.common['Authorization'];
};

// Initialize tokens on app start
getTokens();

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add auth header if token exists
    const { accessToken } = getTokens();
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for token refresh
api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    
    // If error is 401 and we haven't already tried to refresh
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      const { refreshToken: currentRefreshToken } = getTokens();
      
      if (currentRefreshToken) {
        try {
          // Attempt to refresh token
          const response = await axios.post(
            `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api/v1'}/auth/refresh`,
            { refreshToken: currentRefreshToken }
          );
          
          const newTokens = response.data.tokens;
          setTokens(newTokens);
          
          // Retry original request with new token
          originalRequest.headers.Authorization = `Bearer ${newTokens.accessToken}`;
          return api(originalRequest);
          
        } catch (refreshError) {
          // Refresh failed, clear tokens and redirect to login
          clearTokens();
          
          // Dispatch logout action if store is available
          if (window.store) {
            window.store.dispatch({ type: 'auth/clearAuth' });
          }
          
          // Redirect to login page
          if (window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
          
          return Promise.reject(refreshError);
        }
      } else {
        // No refresh token, clear auth and redirect
        clearTokens();
        
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
    
    return Promise.reject(error);
  }
);

// Backend health check function
export const checkBackendHealth = async () => {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000); // 3 second timeout
    
    const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000/api/v1'}/health`, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
      }
    });
    
    clearTimeout(timeoutId);
    
    if (response.ok) {
      isOfflineMode = false;
      if (window.backendStatusCallback) {
        window.backendStatusCallback(true);
      }
      return true;
    }
    
    throw new Error(`Backend responded with status: ${response.status}`);
  } catch (error) {
    console.warn('Backend health check failed:', error.message);
    if (error.name !== 'AbortError') {
      isOfflineMode = true;
      if (window.backendStatusCallback) {
        window.backendStatusCallback(false);
      }
    }
    return false;
  }
};

// API helper functions
export const apiRequest = async (method, url, data = null, config = {}) => {
  try {
    const response = await api({
      method,
      url,
      data,
      ...config
    });
    
    // Reset offline mode if request succeeds
    if (isOfflineMode) {
      isOfflineMode = false;
      console.log('✅ Backend is back online');
      
      // Notify App component that backend is online
      if (window.backendStatusCallback) {
        window.backendStatusCallback(true);
      }
    }
    
    return response.data;
  } catch (error) {
    // Enhanced error logging for debugging
    console.log('API Request Error Details:', {
      url,
      method,
      errorCode: error.code,
      errorMessage: error.message,
      hasResponse: !!error.response,
      responseStatus: error.response?.status,
      responseData: error.response?.data
    });

    // Handle different error types - be more specific about what constitutes "offline"
    // Only treat as offline if it's a clear connection failure
    const isNetworkError = (error.code === 'ECONNREFUSED' || 
                          error.code === 'ERR_NETWORK' || 
                          error.message.includes('Network Error')) &&
                          !error.response; // Must not have received any response
    
    if (isNetworkError) {
      // Backend is offline - set offline mode and return mock data
      isOfflineMode = true;
      console.warn('🔌 Backend offline - using demo mode');
      
      // Notify App component that backend is offline
      if (window.backendStatusCallback) {
        window.backendStatusCallback(false);
      }
      
      return handleOfflineRequest(method, url, data);
    }
    
    if (error.response) {
      // Server responded with error status - DON'T use demo mode for validation errors
      const status = error.response.status;
      const errorMessage = error.response.data?.message || error.response.data?.error || 'Server error';
      
      // Special handling for rate limiting - don't trigger demo mode
      if (status === 429) {
        console.warn('Rate limited request:', url, '- Backend is working but rate limited');
        throw new Error('Too many requests. Please wait a moment and try again.');
      }
      
      // Special handling for authentication issues - don't trigger demo mode
      if (status === 401 || status === 403) {
        // For auth issues, check if it's a verification requirement
        if (status === 403 && error.response.data?.error === 'Email verification required') {
          clearTokens();
          if (window.location.pathname !== '/verify-email') {
            window.location.href = '/verify-email';
          }
          throw new Error('Email verification required. Please verify your email address.');
        }
        
        // For other auth issues, don't trigger demo mode - these are legitimate backend responses
        console.warn('Authentication error for:', url, '- Backend is working but user not authorized');
        throw new Error(errorMessage);
      }
      
      // For server errors (5xx), don't immediately trigger demo mode either
      if (status >= 500) {
        console.warn('Server error for:', url, '- Backend responded but with server error');
        throw new Error(errorMessage);
      }
      
      throw new Error(errorMessage);
    } else {
      // Something else happened - probably a real network issue
      throw new Error(error.message || 'An unexpected error occurred');
    }
  }
};

// Handle requests when backend is offline
const handleOfflineRequest = (method, url, data) => {
  // Return mock data based on the endpoint
  if (url.includes('/auth/login')) {
    return {
      message: 'Demo login successful',
      user: {
        _id: 'demo-user-id',
        name: 'Demo User',
        email: data.email || 'demo@mediintel.com',
        role: data.email?.includes('doctor') ? 'doctor' : data.email?.includes('admin') ? 'admin' : 'patient',
        age: 30,
        gender: 'prefer-not-to-say'
      },
      tokens: {
        accessToken: 'demo-access-token',
        refreshToken: 'demo-refresh-token',
        expiresIn: '15m'
      }
    };
  }
  
  if (url.includes('/auth/register')) {
    return {
      message: 'Demo registration successful',
      user: {
        _id: 'demo-user-id',
        name: data.name || 'Demo User',
        email: data.email || 'demo@mediintel.com',
        role: data.role || 'patient',
        age: data.age || 30,
        gender: data.gender || 'prefer-not-to-say'
      },
      tokens: {
        accessToken: 'demo-access-token',
        refreshToken: 'demo-refresh-token',
        expiresIn: '15m'
      }
    };
  }
  
  if (url.includes('/auth/me')) {
    return {
      user: {
        _id: 'demo-user-id',
        name: 'Demo User',
        email: 'demo@mediintel.com',
        role: 'patient',
        age: 30,
        gender: 'prefer-not-to-say'
      }
    };
  }
  
  if (url.includes('/users/role/doctors')) {
    return {
      users: [
        {
          _id: 'demo-doctor-1',
          name: 'John Smith',
          email: 'doctor1@mediintel.com'
        },
        {
          _id: 'demo-doctor-2',
          name: 'Sarah Johnson',
          email: 'doctor2@mediintel.com'
        },
        {
          _id: 'demo-doctor-3',
          name: 'Michael Chen',
          email: 'doctor3@mediintel.com'
        }
      ]
    };
  }
  
  if (url.includes('/diagnostics/analyze')) {
    // Generate a mock symptom analysis response
    const symptoms = data.symptoms || 'Unknown symptoms';
    const severity = data.severity || 'medium';
    
    return {
      message: 'Symptoms analyzed successfully',
      diagnosticReport: {
        _id: 'demo-report-' + Date.now(),
        patientId: 'demo-user-id',
        doctorId: data.doctorId || 'demo-doctor-1',
        symptoms: symptoms,
        severity: severity,
        status: 'pending-review',
        aiAnalysis: {
          nlpResult: {
            analysis: `Based on the reported symptoms, this appears to be a common condition that should be evaluated by a healthcare provider. The symptoms described (${symptoms}) are consistent with several possible conditions.`,
            keywords: symptoms.split(' ').filter(word => word.length > 3).slice(0, 5),
            sentiment: {
              score: -0.2,
              label: "negative"
            },
            possibleConditions: [
              {
                condition: "Common Cold",
                confidence: 0.7,
                symptoms: ["runny nose", "cough", "sore throat"]
              },
              {
                condition: "Seasonal Allergies",
                confidence: 0.5,
                symptoms: ["congestion", "sneezing", "itchy eyes"]
              }
            ],
            recommendedActions: [
              "Rest and stay hydrated",
              "Monitor symptoms for 24-48 hours",
              "Consult with healthcare provider if symptoms worsen",
              "Consider over-the-counter remedies as appropriate"
            ],
            processedAt: new Date().toISOString()
          }
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      summary: "Symptoms analyzed. Please consult with your doctor for proper diagnosis."
    };
  }
  
  if (url.includes('/diagnostics/upload')) {
    return {
      message: 'Demo image upload successful',
      diagnosticReport: {
        _id: 'demo-report-' + Date.now(),
        patientId: 'demo-user-id',
        status: 'pending-review'
      },
      uploadedFiles: []
    };
  }

  // Organization-related endpoints
  if (url.includes('/organizations/') && url.includes('/members')) {
    return {
      members: [
        {
          _id: 'demo-member-1',
          name: 'Demo Doctor',
          email: 'doctor@demo.com',
          role: 'doctor',
          userStatus: 'active',
          isActive: true,
          organizationInfo: {
            organizationRole: 'doctor',
            permissions: ['patient_management', 'appointment_management'],
            joinedAt: new Date().toISOString()
          }
        }
      ],
      total: 1
    };
  }

  // Profile image upload endpoint
  if (url.includes('/users/profile/upload-image')) {
    return {
      message: 'Demo profile image uploaded successfully',
      profileImage: 'https://via.placeholder.com/150/4F46E5/FFFFFF?text=Demo'
    };
  }

  // Profile update endpoint
  if (url.includes('/users/profile') && method === 'PUT') {
    return {
      message: 'Demo profile updated successfully',
      user: {
        ...data,
        _id: 'demo-user-id',
        email: 'demo@user.com',
        verified: true,
        profileImage: 'https://via.placeholder.com/150/4F46E5/FFFFFF?text=Demo'
      }
    };
  }

  // Patient endpoints
  if (url.includes('/patients/search')) {
    const phone = url.split('phone=')[1]?.split('&')[0];
    const query = url.split('q=')[1]?.split('&')[0];
    
    // Search by phone
    if (phone && phone.length === 10) {
      return {
        found: true,
        patient: {
          _id: 'patient-123',
          name: 'Rajesh Kumar',
          phone: phone,
          age: 35,
          gender: 'male',
          email: 'rajesh@example.com',
          address: { street: 'MG Road, Mumbai' },
          consent: { sms: true, whatsapp: true, email: false },
          lastVisitDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
          totalVisits: 5
        },
        recentVisits: [
          {
            _id: 'visit-1',
            visitDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
            doctor: { name: 'Dr. Sharma' },
            chiefComplaints: 'Fever and headache'
          }
        ]
      };
    }
    
    // Search by name/query
    if (query && query.length >= 3) {
      const searchQuery = decodeURIComponent(query).toLowerCase();
      const demoPatients = [
        {
          _id: 'patient-1',
          name: 'Rajesh Kumar',
          phone: '9876543210',
          age: 35,
          gender: 'male',
          email: 'rajesh@example.com',
          address: { street: 'MG Road, Mumbai' },
          consent: { sms: true, whatsapp: true, email: false },
          recentVisits: [
            {
              _id: 'visit-1',
              visitDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
              doctor: { name: 'Dr. Sharma' },
              chiefComplaints: 'Fever and headache'
            }
          ]
        },
        {
          _id: 'patient-2',
          name: 'Priya Sharma',
          phone: '9876543211',
          age: 28,
          gender: 'female',
          email: 'priya@example.com',
          address: { street: 'Andheri, Mumbai' },
          consent: { sms: true, whatsapp: false, email: true },
          recentVisits: []
        },
        {
          _id: 'patient-3',
          name: 'Amit Patel',
          phone: '9876543212',
          age: 42,
          gender: 'male',
          email: 'amit@example.com',
          address: { street: 'Borivali, Mumbai' },
          consent: { sms: false, whatsapp: true, email: true },
          recentVisits: []
        }
      ];
      
      const filteredPatients = demoPatients.filter(patient =>
        patient.name.toLowerCase().includes(searchQuery) ||
        patient.phone.includes(searchQuery)
      );
      
      return {
        patients: filteredPatients,
        total: filteredPatients.length
      };
    }
    
    return { found: false, patients: [] };
  }

  // Get all patients endpoint
  if (url.includes('/patients') && method === 'GET' && !url.includes('/search') && !url.includes('/')) {
    const demoPatients = [
      {
        _id: 'patient-1',
        name: 'Rajesh Kumar',
        phone: '9876543210',
        age: 35,
        gender: 'male',
        email: 'rajesh@example.com',
        address: { street: 'MG Road, Mumbai' },
        consent: { sms: true, whatsapp: true, email: false },
        lastVisitDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        totalVisits: 5,
        registrationDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
      },
      {
        _id: 'patient-2',
        name: 'Priya Sharma',
        phone: '9876543211',
        age: 28,
        gender: 'female',
        email: 'priya@example.com',
        address: { street: 'Andheri, Mumbai' },
        consent: { sms: true, whatsapp: false, email: true },
        lastVisitDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 1 week ago
        totalVisits: 3,
        registrationDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000)
      },
      {
        _id: 'patient-3',
        name: 'Amit Patel',
        phone: '9876543212',
        age: 42,
        gender: 'male',
        email: 'amit@example.com',
        address: { street: 'Borivali, Mumbai' },
        consent: { sms: false, whatsapp: true, email: true },
        lastVisitDate: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000), // 45 days ago
        totalVisits: 8,
        registrationDate: new Date(Date.now() - 200 * 24 * 60 * 60 * 1000)
      },
      {
        _id: 'patient-4',
        name: 'Sneha Gupta',
        phone: '9876543213',
        age: 26,
        gender: 'female',
        email: 'sneha@example.com',
        address: { street: 'Bandra, Mumbai' },
        consent: { sms: true, whatsapp: true, email: true },
        lastVisitDate: null, // New patient
        totalVisits: 0,
        registrationDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
      },
      {
        _id: 'patient-5',
        name: 'Vikram Singh',
        phone: '9876543214',
        age: 55,
        gender: 'male',
        email: 'vikram@example.com',
        address: { street: 'Powai, Mumbai' },
        consent: { sms: true, whatsapp: false, email: false },
        lastVisitDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // Yesterday
        totalVisits: 12,
        registrationDate: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000)
      }
    ];

    // Apply search filter if provided
    const searchParam = url.split('search=')[1]?.split('&')[0];
    let filteredPatients = demoPatients;
    
    if (searchParam) {
      const searchTerm = decodeURIComponent(searchParam).toLowerCase();
      filteredPatients = demoPatients.filter(patient =>
        patient.name.toLowerCase().includes(searchTerm) ||
        patient.phone.includes(searchTerm) ||
        patient.email?.toLowerCase().includes(searchTerm)
      );
    }

    // Calculate stats
    const now = new Date();
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const stats = {
      total: demoPatients.length,
      active: demoPatients.filter(p => p.lastVisitDate && new Date(p.lastVisitDate) > weekAgo).length,
      newThisMonth: demoPatients.filter(p => new Date(p.registrationDate) > thisMonth).length,
      returningPatients: demoPatients.filter(p => p.totalVisits > 1).length
    };

    return {
      patients: filteredPatients,
      stats,
      total: filteredPatients.length,
      page: 1,
      limit: 50
    };
  }

  if (url.includes('/patients') && method === 'POST' && !url.includes('/visits')) {
    return {
      message: 'Patient registered successfully',
      patient: {
        _id: `patient-${Date.now()}`,
        ...data,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    };
  }

  // Visit endpoints
  if (url.includes('/visits/queue/today')) {
    return {
      current: Math.random() > 0.5 ? {
        _id: 'visit-current',
        tokenNumber: '005',
        patient: {
          _id: 'patient-1',
          name: 'Current Patient',
          age: 45,
          gender: 'male',
          phone: '9876543210'
        },
        chiefComplaints: 'Chest pain and breathlessness',
        visitDate: new Date(),
        queueStatus: 'with_doctor',
        waitingTime: 15
      } : null,
      waiting: [
        {
          _id: 'visit-1',
          tokenNumber: '006',
          patient: {
            _id: 'patient-2',
            name: 'Priya Sharma',
            age: 28,
            gender: 'female',
            phone: '9876543211'
          },
          chiefComplaints: 'Fever and cold',
          visitDate: new Date(),
          queueStatus: 'waiting',
          waitingTime: 0
        },
        {
          _id: 'visit-2',
          tokenNumber: '007',
          patient: {
            _id: 'patient-3',
            name: 'Amit Patel',
            age: 52,
            gender: 'male',
            phone: '9876543212'
          },
          chiefComplaints: 'Diabetes checkup',
          visitDate: new Date(),
          queueStatus: 'waiting',
          waitingTime: 0
        }
      ],
      completed: [
        {
          _id: 'visit-completed-1',
          tokenNumber: '003',
          patient: {
            _id: 'patient-4',
            name: 'Completed Patient',
            age: 35,
            gender: 'female',
            phone: '9876543213'
          },
          chiefComplaints: 'Regular checkup',
          visitDate: new Date(),
          queueStatus: 'completed',
          waitingTime: 10,
          consultationDuration: 15,
          fees: { total: 500 }
        }
      ],
      stats: {
        total: 5,
        waiting: 2,
        completed: 2,
        avgWaitTime: 12,
        avgConsultationTime: 18
      }
    };
  }

  if (url.includes('/patients') && url.includes('/visits') && method === 'POST') {
    const tokenNum = Math.floor(Math.random() * 100).toString().padStart(3, '0');
    return {
      message: 'Visit created successfully',
      visit: {
        _id: `visit-${Date.now()}`,
        tokenNumber: tokenNum,
        displayToken: `#${tokenNum}`,
        patient: {
          _id: data.patientId,
          name: 'Patient Name',
          phone: '9876543210'
        },
        doctor: {
          _id: data.doctorId,
          name: 'Dr. Demo',
          professionalInfo: { specializations: { primary: 'General Physician' } }
        },
        chiefComplaints: data.symptoms,
        visitDate: new Date(),
        queueStatus: 'waiting',
        fees: {
          consultationFee: data.consultationFee,
          total: data.consultationFee
        }
      },
      tokenNumber: `#${tokenNum}`
    };
  }

  if (url.includes('/users/doctors')) {
    return {
      doctors: [
        {
          _id: 'doctor-1',
          name: 'Dr. Rajesh Sharma',
          role: 'doctor',
          email: 'rajesh.sharma@clinic.com',
          professionalInfo: { 
            specializations: { primary: 'General Physician' },
            consultationFees: { inPerson: 500 }
          },
          practiceInfo: { consultationFee: 500 },
          practiceSettings: { consultationFee: 500 },
          organizationInfo: {
            type: 'organization',
            organizationId: 'org-123',
            organizationRole: 'doctor'
          }
        },
        {
          _id: 'doctor-2',
          name: 'Dr. Priya Patel',
          role: 'doctor',
          email: 'priya.patel@clinic.com',
          professionalInfo: { 
            specializations: { primary: 'Pediatrician' },
            consultationFees: { inPerson: 600 }
          },
          practiceInfo: { consultationFee: 600 },
          practiceSettings: { consultationFee: 600 },
          organizationInfo: {
            type: 'organization',
            organizationId: 'org-123',
            organizationRole: 'doctor'
          }
        },
        {
          _id: 'doctor-3',
          name: 'Dr. Amit Kumar',
          role: 'doctor',
          email: 'amit.kumar@solo.com',
          professionalInfo: { 
            specializations: { primary: 'Cardiologist' },
            consultationFees: { inPerson: 800 }
          },
          practiceInfo: { consultationFee: 800 },
          practiceSettings: { consultationFee: 800 },
          organizationInfo: {
            type: 'individual',
            organizationRole: 'individual'
          }
        }
      ]
    };
  }

  // Patient details endpoint
  if (url.includes('/patients/') && method === 'GET' && !url.includes('search')) {
    const patientId = url.split('/patients/')[1];
    return {
      patient: {
        _id: patientId,
        name: 'Demo Patient',
        phone: '9876543210',
        age: 35,
        gender: 'male',
        email: 'patient@demo.com',
        address: { street: 'Demo Street, Mumbai' },
        bloodGroup: 'O+',
        allergies: ['Peanuts'],
        chronicConditions: ['Hypertension'],
        consent: { sms: true, whatsapp: true, email: false }
      },
      visits: [
        {
          _id: 'visit-history-1',
          visitDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          tokenNumber: '001',
          doctor: { name: 'Dr. Sharma' },
          visitType: 'consultation',
          chiefComplaints: 'Fever and headache',
          queueStatus: 'completed',
          paymentStatus: 'paid',
          fees: { total: 500 },
          doctorNotes: { diagnosis: 'Viral fever' },
          prescription: { medicines: [{ name: 'Paracetamol', dosage: '500mg', frequency: 'Twice daily', duration: '3 days' }] }
        },
        {
          _id: 'visit-history-2',
          visitDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
          tokenNumber: '002',
          doctor: { name: 'Dr. Patel' },
          visitType: 'follow-up',
          chiefComplaints: 'Follow-up for fever',
          queueStatus: 'completed',
          paymentStatus: 'paid',
          fees: { total: 300 }
        }
      ],
      documents: [],
      stats: {
        totalVisits: 2,
        lastVisitDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
        totalSpent: 800,
        pendingPayments: 0
      }
    };
  }

  // Doctor availability/slots endpoint
  if (url.includes('/appointments/doctor/') && url.includes('/availability') && method === 'GET') {
    const today = new Date();
    const slots = [];
    
    // Generate mock time slots from 9 AM to 5 PM
    for (let hour = 9; hour < 17; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const startTime = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        const endHour = minute === 30 ? hour + 1 : hour;
        const endMinute = minute === 30 ? 0 : 30;
        const endTime = `${endHour.toString().padStart(2, '0')}:${endMinute.toString().padStart(2, '0')}`;
        
        slots.push({
          start: startTime,
          end: endTime,
          available: Math.random() > 0.3 // 70% availability
        });
      }
    }
    
    return {
      available: true,
      date: today.toISOString().split('T')[0],
      workingHours: {
        start: '09:00',
        end: '17:00',
        isWorking: true
      },
      slots: slots
    };
  }

  // Appointment booking session endpoint
  if (url.includes('/appointments/booking/session') && method === 'POST') {
    return {
      sessionId: 'DEMO-' + Math.random().toString(36).substr(2, 8).toUpperCase(),
      currentStep: 1,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString() // 30 minutes from now
    };
  }

  // Appointment booking OTP sending endpoint
  if (url.includes('/appointments/booking/send-otp') && method === 'POST') {
    console.log('📧 Demo: Sending OTP to', data.email);
    return {
      message: 'OTP sent successfully',
      expiresIn: 600 // 10 minutes
    };
  }

  // Appointment booking confirmation endpoint
  if (url.includes('/appointments/booking/confirm') && method === 'POST') {
    return {
      success: true,
      appointment: {
        _id: 'demo-appointment-' + Date.now(),
        appointmentId: 'APT-' + Math.random().toString(36).substr(2, 8).toUpperCase(),
        status: 'confirmed',
        scheduledDateTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        patientInfo: data.bookingData?.patientInfo || {
          name: 'Demo Patient',
          email: 'patient@demo.com',
          phone: '+91 9876543210'
        }
      },
      message: 'Demo appointment booked successfully'
    };
  }

  // Public doctor search endpoint
  if (url.includes('/public/doctors') && method === 'GET' && !url.includes('/public/doctors/')) {
    return {
      doctors: [
        {
          _id: 'demo-doctor-1',
          name: 'Dr. Rajesh Kumar',
          email: 'rajesh@demo.com',
          professionalInfo: {
            specializations: {
              primary: 'General Physician'
            },
            experience: 15,
            medicalLicenseNumber: 'MH12345',
            consultationFees: {
              inPerson: 500
            }
          },
          practiceInfo: {
            clinicName: 'Kumar Clinic',
            address: {
              city: 'Mumbai',
              state: 'Maharashtra'
            }
          },
          analytics: {
            averageRating: 4.8,
            totalAppointments: 1250
          }
        },
        {
          _id: 'demo-doctor-2',
          name: 'Dr. Priya Sharma',
          email: 'priya@demo.com',
          professionalInfo: {
            specializations: {
              primary: 'Pediatrician'
            },
            experience: 12,
            medicalLicenseNumber: 'MH12346',
            consultationFees: {
              inPerson: 600
            }
          },
          practiceInfo: {
            clinicName: 'Child Care Center',
            address: {
              city: 'Mumbai',
              state: 'Maharashtra'
            }
          },
          analytics: {
            averageRating: 4.9,
            totalAppointments: 980
          }
        },
        {
          _id: 'demo-doctor-3',
          name: 'Dr. Amit Patel',
          email: 'amit@demo.com',
          professionalInfo: {
            specializations: {
              primary: 'Cardiologist'
            },
            experience: 20,
            medicalLicenseNumber: 'MH12347',
            consultationFees: {
              inPerson: 800
            }
          },
          practiceInfo: {
            clinicName: 'Heart Care Clinic',
            address: {
              city: 'Mumbai',
              state: 'Maharashtra'
            }
          },
          analytics: {
            averageRating: 4.7,
            totalAppointments: 1500
          }
        }
      ],
      total: 3
    };
  }

  // Public doctor details endpoint
  if (url.includes('/public/doctors/') && method === 'GET') {
    const doctorId = url.split('/public/doctors/')[1];
    return {
      doctor: {
        _id: doctorId,
        name: 'Dr. Rajesh Kumar',
        email: 'rajesh@demo.com',
        professionalInfo: {
          specializations: {
            primary: 'General Physician',
            secondary: ['Internal Medicine']
          },
          experience: 8,
          medicalLicenseNumber: 'MH12345'
        },
        practiceInfo: {
          consultationFee: 500,
          appointmentSettings: {
            slotDuration: 30,
            bufferTime: 5
          }
        },
        contactInfo: {
          phone: '+91 9876543210',
          address: {
            street: '123 Medical Center',
            city: 'Mumbai',
            state: 'Maharashtra',
            zipCode: '400001'
          }
        },
        availability: {
          workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          workingHours: { start: '09:00', end: '17:00' }
        },
        ratings: { average: 4.5, count: 127 }
      }
    };
  }

  // Public doctor specialties endpoint
  if (url.includes('/public/specialties') && method === 'GET') {
    return {
      specialties: [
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
      ]
    };
  }

  // Available slots endpoint
  if (url.includes('/appointments/slots/') && method === 'GET') {
    const today = new Date();
    const slots = [];
    for (let hour = 9; hour <= 17; hour++) {
      for (let minute of [0, 30]) {
        if (hour === 17 && minute === 30) break; // Don't add 5:30 PM
        const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        slots.push(timeString);
      }
    }
    return {
      slots: slots.slice(0, 8), // Return first 8 slots
      date: url.split('date=')[1] || today.toISOString().split('T')[0]
    };
  }

  // Appointment booking session endpoint
  if (url.includes('/appointments/booking-session') && method === 'POST') {
    return {
      sessionId: 'demo-session-' + Date.now(),
      message: 'Demo booking session created successfully',
      expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString() // 10 minutes
    };
  }

  // Appointment verification and booking endpoint
  if (url.includes('/appointments/verify-and-book') && method === 'POST') {
    return {
      appointment: {
        _id: 'demo-appointment-' + Date.now(),
        appointmentId: 'APT' + Date.now().toString().slice(-6),
        status: 'confirmed',
        message: 'Demo appointment booked successfully!',
        appointmentDate: data.appointmentDate || new Date().toISOString().split('T')[0],
        appointmentTime: data.appointmentTime || '10:00'
      }
    };
  }

  // Symptom analysis endpoint
  if (url.includes('/diagnostics/analyze') && method === 'POST') {
    const symptoms = data.symptoms || '';
    let recommendedSpecialty = 'General Physician';
    
    // Simple keyword matching for demo
    if (symptoms.toLowerCase().includes('heart') || symptoms.toLowerCase().includes('chest')) {
      recommendedSpecialty = 'Cardiologist';
    } else if (symptoms.toLowerCase().includes('skin') || symptoms.toLowerCase().includes('rash')) {
      recommendedSpecialty = 'Dermatologist';
    } else if (symptoms.toLowerCase().includes('child') || symptoms.toLowerCase().includes('baby')) {
      recommendedSpecialty = 'Pediatrician';
    } else if (symptoms.toLowerCase().includes('eye') || symptoms.toLowerCase().includes('vision')) {
      recommendedSpecialty = 'Ophthalmologist';
    }
    
    return {
      diagnosticReport: {
        _id: 'demo-report-' + Date.now(),
        summary: `Based on your symptoms: "${symptoms.substring(0, 100)}...", we recommend consulting with a ${recommendedSpecialty}.`,
        recommendedSpecialty: recommendedSpecialty,
        urgencyLevel: data.severity === 'critical' ? 'emergency' : data.severity === 'high' ? 'urgent' : 'routine',
        recommendations: [
          'Consult with a qualified doctor for proper diagnosis',
          'Monitor your symptoms and note any changes',
          'Stay hydrated and get adequate rest',
          'Avoid self-medication without medical advice'
        ],
        confidence: 0.85,
        createdAt: new Date().toISOString()
      }
    };
  }

  if (url.includes('/organizations/') && method === 'get') {
    return {
      organization: {
        _id: 'demo-org-1',
        name: 'Demo Healthcare Clinic',
        type: 'organization',
        subscription: {
          seats: { total: 10, used: 1 }
        }
      }
    };
  }

  if (url.includes('/organizations/') && url.includes('/analytics')) {
    return {
      analytics: {
        totalDoctors: 1,
        totalAppointments: 0,
        totalRevenue: 0,
        averageRating: 0,
        doctorAnalytics: []
      }
    };
  }
  
  // Default mock response
  return {
    message: 'Demo mode - backend offline',
    data: null
  };
};

// HTTP method helpers
export const get = (url, config = {}) => apiRequest('get', url, null, config);
export const post = (url, data, config = {}) => apiRequest('post', url, data, config);
export const put = (url, data, config = {}) => apiRequest('put', url, data, config);
export const patch = (url, data, config = {}) => apiRequest('patch', url, data, config);
export const del = (url, config = {}) => apiRequest('delete', url, null, config);

// File upload helper
export const uploadFile = async (url, file, onUploadProgress) => {
  const formData = new FormData();
  
  if (Array.isArray(file)) {
    file.forEach((f, index) => {
      formData.append('files', f);
    });
  } else {
    formData.append('file', file);
  }
  
  return apiRequest('post', url, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress,
  });
};

// Multiple file upload helper
export const uploadFiles = async (url, files, additionalData = {}, onUploadProgress) => {
  const formData = new FormData();
  
  // Add files
  files.forEach((file, index) => {
    formData.append('files', file);
  });
  
  // Add additional data
  Object.keys(additionalData).forEach(key => {
    formData.append(key, additionalData[key]);
  });
  
  return apiRequest('post', url, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress,
  });
};

export default api;