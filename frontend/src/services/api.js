import axios from 'axios';

// In production the API serves this app from the same origin, so relative URLs work.
export const API_URL = import.meta.env.VITE_API_URL || '/api';
export const SERVER_URL = import.meta.env.VITE_SERVER_URL || '';

const api = axios.create({ baseURL: API_URL, withCredentials: true, timeout: 30000 });

api.interceptors.response.use(
  (res) => res.data.data,
  (err) => {
    const message = err.response?.data?.message || (err.code === 'ECONNABORTED' ? 'Request timed out' : err.response ? 'Something went wrong' : 'Cannot reach the server. Check your connection.');
    const e = new Error(message);
    e.status = err.response?.status;
    if (e.status === 401 && !err.config.url.includes('/auth/')) window.dispatchEvent(new Event('chatx:unauthorized'));
    return Promise.reject(e);
  }
);

export const authApi = {
  register: (formData) => api.post('/auth/register', formData),
  login: (body) => api.post('/auth/login', body),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.post('/auth/reset-password', { token, password }),
  verifyEmail: (token) => api.post('/auth/verify-email', { token }),
  resendVerification: () => api.post('/auth/resend-verification'),
};
export const userApi = {
  search: (search, page = 1, limit = 20) => api.get('/users', { params: { search, page, limit } }),
  get: (id) => api.get(`/users/${id}`),
  updateProfile: (formData) => api.put('/users/profile', formData),
  updatePreferences: (prefs) => api.put('/users/preferences', prefs),
};
export const streamApi = {
  chatToken: () => api.get('/stream/chat-token'),
  videoToken: () => api.get('/stream/video-token'),
};
export const conversationApi = {
  direct: (userId) => api.post('/conversations/direct', { userId }),
  createGroup: (formData) => api.post('/conversations/group', formData),
  updateGroup: (id, formData) => api.patch(`/conversations/group/${id}`, formData),
  addMembers: (id, userIds) => api.post(`/conversations/group/${id}/members`, { userIds }),
  removeMember: (id, userId) => api.delete(`/conversations/group/${id}/members/${userId}`),
  leave: (id) => api.post(`/conversations/group/${id}/leave`),
};
export const callApi = {
  list: (params) => api.get('/calls', { params }),
  create: (body) => api.post('/calls', body),
  update: (streamCallId, action) => api.patch(`/calls/${streamCallId}`, { action }),
};

export default api;
