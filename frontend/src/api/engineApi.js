import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:8000',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for logging
api.interceptors.request.use(
  (config) => {
    console.log('API Request:', config.method?.toUpperCase(), config.url, config.data);
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    console.log('API Response:', response.status, response.data);
    return response;
  },
  (error) => {
    console.error('API Response Error:', error.response?.data || error.message);
    
    // Handle different error types
    if (error.response) {
      // Server responded with error status
      throw new Error(`Server Error: ${error.response.data?.detail || error.response.statusText}`);
    } else if (error.request) {
      // Network error
      throw new Error('Network Error: Unable to connect to simulation server');
    } else {
      // Request setup error
      throw new Error(`Request Error: ${error.message}`);
    }
  }
);

/**
 * Simulate engine with given parameters
 * @param {Object} parameters - Engine simulation parameters
 * @returns {Promise<Object>} Simulation results
 */
export const simulateEngine = async (parameters) => {
  try {
    const response = await api.post('/simulate', parameters);
    return response.data;
  } catch (error) {
    console.error('Engine simulation failed:', error);
    throw error;
  }
};

/**
 * Get available engine presets
 * @returns {Promise<Object>} Available presets
 */
export const getPresets = async () => {
  try {
    const response = await api.get('/presets');
    return response.data;
  } catch (error) {
    console.error('Failed to fetch presets:', error);
    throw error;
  }
};

/**
 * Health check for the API
 * @returns {Promise<Object>} Health status
 */
export const healthCheck = async () => {
  try {
    const response = await api.get('/health');
    return response.data;
  } catch (error) {
    console.error('Health check failed:', error);
    throw error;
  }
};

export default api;
