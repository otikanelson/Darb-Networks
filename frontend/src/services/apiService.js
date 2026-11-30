import axios from 'axios';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../config/firebaseConfig';
import { REQUEST_TIMEOUT, DEFAULT_HEADERS } from '../config/apiConfig';

// Resolves once Firebase has restored the session after a page load
let authReady = null;
const waitForAuth = () => {
  if (!authReady) {
    authReady = new Promise((resolve) => {
      const unsub = onAuthStateChanged(auth, (user) => {
        unsub();
        resolve(user);
      });
    });
  }
  return authReady;
};

class ApiService {
  // Always a fresh Firebase ID token; never read from localStorage
  static async getAuthToken(forceRefresh = false) {
    await waitForAuth();
    const user = auth.currentUser;
    return user ? user.getIdToken(forceRefresh) : null;
  }

  static handleResponse(response) {
    const responseData = response.data;
    if (responseData?.success !== undefined && responseData?.token !== undefined) {
      return responseData;
    }
    if (responseData?.data !== undefined) return responseData.data;
    return responseData;
  }

  static async request(config, retried = false) {
    const token = await this.getAuthToken(retried);
    const headers = { ...DEFAULT_HEADERS, ...(config.headers || {}) };

    // Let the browser set the multipart boundary for file uploads
    if (config.data instanceof FormData) delete headers['Content-Type'];

    if (token) headers.Authorization = `Bearer ${token}`;
    else delete headers.Authorization;

    try {
      const response = await axios({ ...config, headers, timeout: REQUEST_TIMEOUT });
      return this.handleResponse(response);
    } catch (error) {
      // Token may have just expired: retry once with a forced refresh
      if (error.response?.status === 401 && token && !retried) {
        return this.request(config, true);
      }
      throw error;
    }
  }

  static get(url, options = {}) {
    return this.request({ method: 'GET', url, ...options });
  }
  static post(url, data, options = {}) {
    return this.request({ method: 'POST', url, data, ...options });
  }
  static put(url, data, options = {}) {
    return this.request({ method: 'PUT', url, data, ...options });
  }
  static delete(url, options = {}) {
    return this.request({ method: 'DELETE', url, ...options });
  }

  static uploadFiles(url, files, additionalData = {}, options = {}) {
    const formData = new FormData();
    Object.entries(files).forEach(([field, file]) => {
      (Array.isArray(file) ? file : [file]).forEach((f) => formData.append(field, f));
    });
    Object.entries(additionalData).forEach(([key, value]) => {
      formData.append(key, typeof value === 'object' && value !== null ? JSON.stringify(value) : value);
    });
    return this.request({ method: 'POST', url, data: formData, ...options });
  }
}

export default ApiService;
