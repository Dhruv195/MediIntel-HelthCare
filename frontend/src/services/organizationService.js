import { get, post, put, del } from './api';

const organizationService = {
  // Register new organization
  registerOrganization: async (organizationData) => {
    try {
      const response = await post('/organizations/register', organizationData);
      return response;
    } catch (error) {
      console.error('Register organization error:', error);
      throw error;
    }
  },

  // Get organization details
  getOrganization: async (organizationId) => {
    try {
      const response = await get(`/organizations/${organizationId}`);
      return response.organization;
    } catch (error) {
      console.error('Get organization error:', error);
      throw error;
    }
  },

  // Update organization details
  updateOrganization: async (organizationId, data) => {
    try {
      const response = await put(`/organizations/${organizationId}`, data);
      return response;
    } catch (error) {
      console.error('Update organization error:', error);
      throw error;
    }
  },

  // Get organization members
  getOrganizationMembers: async (organizationId, params = {}) => {
    try {
      const response = await get(`/organizations/${organizationId}/members`, { params });
      return response.members || [];
    } catch (error) {
      console.error('Get organization members error:', error);
      throw error;
    }
  },
  
  // Alias for compatibility
  getTeamMembers: async (organizationId, params = {}) => {
    return organizationService.getOrganizationMembers(organizationId, params);
  },

  // Invite user to organization
  inviteUser: async (organizationId, inviteData) => {
    try {
      const response = await post(`/organizations/${organizationId}/invite`, inviteData);
      return response;
    } catch (error) {
      console.error('Invite user error:', error);
      throw error;
    }
  },

  // Remove user from organization
  removeUser: async (organizationId, userId) => {
    try {
      const response = await del(`/organizations/${organizationId}/members/${userId}`);
      return response;
    } catch (error) {
      console.error('Remove user error:', error);
      throw error;
    }
  },

  // Update user role/permissions
  updateUserRole: async (organizationId, userId, roleData) => {
    try {
      const response = await put(`/organizations/${organizationId}/members/${userId}/role`, roleData);
      return response;
    } catch (error) {
      console.error('Update user role error:', error);
      throw error;
    }
  },

  // Update user status
  updateUserStatus: async (organizationId, userId, status) => {
    try {
      const response = await put(`/organizations/${organizationId}/members/${userId}/status`, { status });
      return response;
    } catch (error) {
      console.error('Update user status error:', error);
      throw error;
    }
  },

  // Get organization subscription
  getSubscription: async (organizationId) => {
    try {
      const response = await get(`/organizations/${organizationId}/subscription`);
      return response;
    } catch (error) {
      console.error('Get subscription error:', error);
      throw error;
    }
  },

  // Update subscription
  updateSubscription: async (organizationId, subscriptionData) => {
    try {
      const response = await put(`/organizations/${organizationId}/subscription`, subscriptionData);
      return response;
    } catch (error) {
      console.error('Update subscription error:', error);
      throw error;
    }
  },

  // Get organization analytics
  getOrganizationAnalytics: async (organizationId, period = 'month') => {
    try {
      const response = await get(`/organizations/${organizationId}/analytics`, { params: { period } });
      return response.analytics;
    } catch (error) {
      console.error('Get organization analytics error:', error);
      throw error;
    }
  },

  // Get organization settings
  getOrganizationSettings: async (organizationId) => {
    try {
      const response = await get(`/organizations/${organizationId}/settings`);
      return response;
    } catch (error) {
      console.error('Get organization settings error:', error);
      throw error;
    }
  },

  // Update organization settings
  updateOrganizationSettings: async (organizationId, settings) => {
    try {
      const response = await put(`/organizations/${organizationId}/settings`, settings);
      return response;
    } catch (error) {
      console.error('Update organization settings error:', error);
      throw error;
    }
  },

  // Subscription pricing
  getSubscriptionPlans: () => {
    return [
      {
        id: 'free',
        name: 'Free',
        seats: 1,
        price: 0,
        features: [
          'Basic appointment management',
          'Patient records',
          'Basic analytics',
          'Email support'
        ]
      },
      {
        id: 'starter',
        name: 'Starter',
        seats: 5,
        price: 999,
        features: [
          'Everything in Free',
          '5 user seats',
          'AI symptom analysis',
          'Advanced analytics',
          'Priority support'
        ]
      },
      {
        id: 'professional',
        name: 'Professional',
        seats: 10,
        price: 1799,
        features: [
          'Everything in Starter',
          '10 user seats',
          'AI medical reports',
          'Custom branding',
          'API access',
          'Phone support'
        ]
      },
      {
        id: 'enterprise',
        name: 'Enterprise',
        seats: 25,
        price: 3999,
        features: [
          'Everything in Professional',
          '25 user seats',
          'Custom integrations',
          'Dedicated account manager',
          'SLA guarantee',
          '24/7 support'
        ]
      }
    ];
  }
};

export default organizationService;