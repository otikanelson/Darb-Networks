import { API_ENDPOINTS, REQUEST_TIMEOUT, DEFAULT_HEADERS } from '../config/apiConfig';
import axios from 'axios';

// Create axios instance with interceptors
const axiosInstance = axios.create({
  timeout: REQUEST_TIMEOUT,
  headers: DEFAULT_HEADERS
});

class ApiService {
  /**
   * Setup axios interceptors for automatic token injection and refresh
   * This should be called once during app initialization (in AuthContext)
   */
  static setupInterceptors(auth) {
    // Request interceptor: add Firebase ID token to Authorization header
    axiosInstance.interceptors.request.use(
      async (config) => {
        const user = auth.currentUser;
        if (user) {
          try {
            const token = await user.getIdToken();
            config.headers.Authorization = `Bearer ${token}`;
          } catch (error) {
            console.error('Failed to get Firebase token:', error);
          }
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor: handle 401 and retry with fresh token
    axiosInstance.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        // If 401 and we haven't retried yet, try with fresh token
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            const user = auth.currentUser;
            if (user) {
              // Force refresh the token
              const freshToken = await user.getIdToken(true);
              originalRequest.headers.Authorization = `Bearer ${freshToken}`;
              return axiosInstance(originalRequest);
            }
          } catch (refreshError) {
            console.error('Token refresh failed:', refreshError);
            // Log out user on permanent auth failure
            await auth.signOut();
          }
        }

        return Promise.reject(error);
      }
    );
  }

  /**
   * Handle API response and errors consistently
   * @param {Response} response - The axios response object
   * @returns {Promise} Promise that resolves to parsed response data or rejects with error
   */
  static handleResponse(response) {
    const responseData = response.data;

    if (!response.status || response.status >= 400) {
      const errorMessage = responseData.message || 'Server error';
      const error = new Error(errorMessage);
      error.status = response.status;
      error.data = responseData;
      throw error;
    }

    if (responseData.success !== undefined && responseData.token !== undefined) {
      return responseData;
    }

    if (responseData.data !== undefined) {
      return responseData.data;
    }

    return responseData;
  }

  /**
   * Perform GET request
   * @param {string} url - The API endpoint URL
   * @param {Object} options - Additional fetch options
   * @returns {Promise} Promise that resolves to the API response
   */
  static async get(url, options = {}) {
    const { headers = {}, ...restOptions } = options;
    try {
      const response = await axiosInstance({
        method: 'GET', url,
        headers: { ...DEFAULT_HEADERS, ...headers },
        ...restOptions
      });
      return this.handleResponse(response);
    } catch (error) { throw error; }
  }

  static async post(url, data, options = {}) {
    const { headers = {}, ...restOptions } = options;
    try {
      const response = await axiosInstance({
        method: 'POST', url, data,
        headers: { ...DEFAULT_HEADERS, ...headers },
        ...restOptions
      });
      return this.handleResponse(response);
    } catch (error) { throw error; }
  }

  static async put(url, data, options = {}) {
    const { headers = {}, ...restOptions } = options;
    try {
      const response = await axiosInstance({
        method: 'PUT', url, data,
        headers: { ...DEFAULT_HEADERS, ...headers },
        ...restOptions
      });
      return this.handleResponse(response);
    } catch (error) { throw error; }
  }

  static async delete(url, options = {}) {
    const { headers = {}, ...restOptions } = options;
    try {
      const response = await axiosInstance({
        method: 'DELETE', url,
        headers: { ...DEFAULT_HEADERS, ...headers },
        ...restOptions
      });
      return this.handleResponse(response);
    } catch (error) { throw error; }
  }

  /**
   * Upload file(s) using FormData
   * @param {string} url - The API endpoint URL
   * @param {Object} files - Object with file field names and file objects
   * @param {Object} additionalData - Additional form data to include
   * @param {Object} options - Additional fetch options
   * @returns {Promise} Promise that resolves to the API response
   */
  static async uploadFiles(url, files, additionalData = {}, options = {}) {
    const formData = new FormData();

    // Add all files to form data
    Object.entries(files).forEach(([fieldName, fileObj]) => {
      if (Array.isArray(fileObj)) {
        // Handle multiple files for the same field
        fileObj.forEach(file => formData.append(fieldName, file));
      } else {
        // Handle single file
        formData.append(fieldName, fileObj);
      }
    });

    // Add any additional data
    Object.entries(additionalData).forEach(([key, value]) => {
      if (typeof value === 'object' && value !== null) {
        formData.append(key, JSON.stringify(value));
      } else {
        formData.append(key, value);
      }
    });

    const { headers = {}, ...restOptions } = options;

    try {
      const response = await axiosInstance({
        method: 'POST', url, data: formData,
        headers: headers, ...restOptions
      });
      return this.handleResponse(response);
    } catch (error) { throw error; }
  }
}

export default ApiService;