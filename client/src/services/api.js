import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('scc_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'Something went wrong. Please try again.';
    return Promise.reject(new Error(message));
  }
);

export const resolveImageUrl = (img) => {
  if (!img) {
    return 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80';
  }
  if (img.startsWith('http://') || img.startsWith('https://')) {
    return img;
  }
  const serverBase = (import.meta.env.VITE_SOCKET_URL || '').replace(/\/$/, '');
  return `${serverBase}${img.startsWith('/') ? img : `/${img}`}`;
};

export default api;
