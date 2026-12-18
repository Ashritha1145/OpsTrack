import axiosClient from './axiosClient';

export const authApi = {
  register: (payload) => axiosClient.post('/auth/register', payload).then((res) => res.data),
  login: (payload) => axiosClient.post('/auth/login', payload).then((res) => res.data),
  me: () => axiosClient.get('/auth/me').then((res) => res.data),
};

export const incidentApi = {
  list: (params) => axiosClient.get('/incidents', { params }).then((res) => res.data),
  getById: (id) => axiosClient.get(`/incidents/${id}`).then((res) => res.data),
  create: (payload) => axiosClient.post('/incidents', payload).then((res) => res.data),
  update: (id, payload) => axiosClient.patch(`/incidents/${id}`, payload).then((res) => res.data),
  assign: (id, assignedTo) =>
    axiosClient.patch(`/incidents/${id}/assign`, { assignedTo }).then((res) => res.data),
  updateStatus: (id, payload) =>
    axiosClient.patch(`/incidents/${id}/status`, payload).then((res) => res.data),
  remove: (id) => axiosClient.delete(`/incidents/${id}`).then((res) => res.data),
};

export const dashboardApi = {
  getStats: () => axiosClient.get('/dashboard/stats').then((res) => res.data),
};

export const userApi = {
  list: () => axiosClient.get('/users').then((res) => res.data),
};
