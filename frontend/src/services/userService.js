/**
 * User service for managing user profiles and account settings
 * Uses ApiService for all requests (Firebase token auto-injected via interceptor)
 */
import ApiService from './apiService';
import { buildApiUrl } from '../config/apiUrl';
import toast from 'react-hot-toast';

class UserService {
  /**
   * Get current user profile
   * @returns {Promise<Object>} - The user profile
   */
  static async getProfile() {
    try {
      const response = await ApiService.get(buildApiUrl('/users/profile'));
      return response;
    } catch (error) {
      console.error('Error fetching user profile:', error);
      toast.error(error.response?.data?.message || 'Failed to load profile');
      throw error;
    }
  }

  /**
   * Update user profile
   * @param {Object} profileData - Updated profile data (fullName, phoneNumber, companyName, address only)
   * @returns {Promise<Object>} - The updated user profile
   */
  static async updateProfile(profileData) {
    try {
      // Only send allowed fields
      const payload = {
        fullName: profileData.fullName,
        phoneNumber: profileData.phoneNumber,
        companyName: profileData.companyName,
        address: profileData.address
      };

      const response = await ApiService.put(buildApiUrl('/users/profile'), payload);
      toast.success('Profile updated successfully');
      return response;
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error(error.response?.data?.message || 'Failed to update profile');
      throw error;
    }
  }

  /**
   * Upload profile image
   * @param {File} imageFile - Profile image file
   * @returns {Promise<Object>} - Upload result with image URL
   */
  static async uploadProfileImage(imageFile) {
    try {
      const formData = new FormData();
      formData.append('profileImage', imageFile);

      const response = await ApiService.post(buildApiUrl('/users/profile-image'), formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      toast.success('Profile image updated');
      return response;
    } catch (error) {
      console.error('Error uploading profile image:', error);
      toast.error(error.response?.data?.message || 'Failed to upload image');
      throw error;
    }
  }

  /**
   * Delete profile image
   * @returns {Promise<Object>} - Delete result
   */
  static async deleteProfileImage() {
    try {
      const response = await ApiService.delete(buildApiUrl('/users/profile-image'));
      toast.success('Profile image removed');
      return response;
    } catch (error) {
      console.error('Error deleting profile image:', error);
      toast.error(error.response?.data?.message || 'Failed to delete image');
      throw error;
    }
  }
}

export default UserService;