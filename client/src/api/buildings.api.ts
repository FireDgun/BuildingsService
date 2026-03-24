import api from './axios';

export const buildingsApi = {
  getAll: (params?: Record<string, unknown>) =>
    api.get('/buildings', { params }),

  getById: (id: string) =>
    api.get(`/buildings/${id}`),

  create: (data: Record<string, unknown>) =>
    api.post('/buildings', data),

  update: (id: string, data: Record<string, unknown>) =>
    api.put(`/buildings/${id}`, data),

  getStats: (id: string) =>
    api.get(`/buildings/${id}/stats`),
};
