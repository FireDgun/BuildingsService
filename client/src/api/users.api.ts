import api from './axios';

export const usersApi = {
  getMe: () =>
    api.get('/users/me'),

  updateMe: (data: Record<string, unknown>) =>
    api.put('/users/me', data),

  getAll: (params?: Record<string, unknown>) =>
    api.get('/users', { params }),

  getById: (id: string) =>
    api.get(`/users/${id}`),

  create: (data: Record<string, unknown>) =>
    api.post('/users', data),

  update: (id: string, data: Record<string, unknown>) =>
    api.put(`/users/${id}`, data),

  changeRole: (id: string, role: string) =>
    api.patch(`/users/${id}/role`, { role }),

  deactivate: (id: string) =>
    api.patch(`/users/${id}/deactivate`),

  registerPushToken: (token: string) =>
    api.post('/users/me/push-token', { token }),
};
