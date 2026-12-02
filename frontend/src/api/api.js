import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: API_URL
});

// Attach the stored token to every protected request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// An expired or invalid token clears the session and sends the user to login.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/signup') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const pictureUrl = (profilePicture) => {
  if (!profilePicture) return '';
  if (profilePicture.startsWith('http')) return profilePicture;
  return `${API_URL}${profilePicture}`;
};

export const errorMessage = (error, fallback) => {
  if (error.response) {
    if (error.response.status === 429) {
      return 'Too many requests. Please wait a few minutes and try again.';
    }
    if (error.response.data) {
      if (error.response.data.errors && error.response.data.errors.length > 0) {
        return error.response.data.errors.map((e) => e.message).join(' ');
      }
      if (error.response.data.message) return error.response.data.message;
    }
    return fallback;
  }
  if (error.request) {
    return 'Cannot reach the server. Check that the backend is running and try again.';
  }
  return fallback;
};

export default api;
