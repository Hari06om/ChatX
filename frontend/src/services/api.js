import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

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
};
export const userApi = {
  search: (search) => api.get('/users', { params: { search } }),
  get: (id) => api.get(`/users/${id}`),
  updateProfile: (formData) => api.put('/users/profile', formData),
};
export const conversationApi = {
  list: () => api.get('/conversations'),
  create: (userId) => api.post('/conversations', { userId }),
  get: (id) => api.get(`/conversations/${id}`),
};
export const messageApi = {
  list: (conversationId, params) => api.get(`/messages/${conversationId}`, { params }),
  send: (formData, onUploadProgress) => api.post('/messages', formData, { onUploadProgress }),
  markRead: (id) => api.put(`/messages/${id}/read`),
};
export const callApi = {
  list: (params) => api.get('/calls', { params }),
  get: (id) => api.get(`/calls/${id}`),
  iceServers: () => api.get('/calls/ice-servers'),
};

export default api;
