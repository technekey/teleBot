import axios from 'axios';

// In production, we serve from the same origin, so relative path works.
// In dev, we might need a proxy, but for this setup, we will rely on the production build.
const BASE_URL = '/api';

export const api = axios.create({
  baseURL: BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && (error.response.status === 401 || error.response.status === 403)) {
      localStorage.removeItem('token');
      window.location.reload();
    }
    return Promise.reject(error);
  }
);

export const getStatus = () => api.get('/dashboard');
export const getSystemStats = () => api.get('/system-stats');
export const getSubscribers = () => api.get('/subscribers');
export const addSubscriber = (chatId, name) => api.post('/subscribers', { chatId, name });
export const updateSubscriberStatus = (id, status) => api.put(`/subscribers/${id}/status`, { status });
export const updateSubscriberRole = (id, role) => api.put(`/subscribers/${id}/role`, { role });
export const removeSubscriber = (id) => api.delete(`/subscribers/${id}`);
export const sendMessage = (formData) => api.post('/send', formData, {
  headers: { 'Content-Type': 'multipart/form-data' }
});
export const getConfig = () => api.get('/settings');
export const updateConfig = (data) => api.post('/settings', data);
export const getAutomations = () => api.get('/automations');
export const addAutomation = (data) => api.post('/automations', data);
export const toggleAutomation = (id, enabled) => api.put(`/automations/${id}`, { enabled });
export const deleteAutomation = (id) => api.delete(`/automations/${id}`);
export const getKeyboard = () => api.get('/keyboard');
export const saveKeyboard = (data) => api.post('/keyboard', data);
export const getHistory = () => api.get('/history');
export const setup2FA = () => api.post('/2fa/setup');
export const verify2FA = (data) => api.post('/2fa/verify', data);
export const disable2FA = () => api.post('/2fa/disable');
