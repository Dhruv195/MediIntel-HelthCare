import { get, put, del } from './api';

class UserService {
  // Get user profile
  async getProfile() {
    const response = await get('/users/profile');
    return response;
  }

  // Update user profile
  async updateProfile(profileData) {
    const response = await put('/users/profile', profileData);
    return response;
  }

  // Get user by ID
  async getUser(id) {
    const response = await get(`/users/${id}`);
    return response;
  }

  // Get all doctors
  async getDoctors() {
    const response = await get('/users/role/doctors');
    return response;
  }

  // Get users (admin only)
  async getUsers(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const response = await get(`/users?${queryString}`);
    return response;
  }

  // Update user (admin only)
  async updateUser(id, userData) {
    const response = await put(`/users/${id}`, userData);
    return response;
  }

  // Delete user (admin only)
  async deleteUser(id) {
    const response = await del(`/users/${id}`);
    return response;
  }
}

const userService = new UserService();
export default userService;