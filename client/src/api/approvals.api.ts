import api from './axios';

export const approvalsApi = {
  getAll: (params?: Record<string, unknown>) =>
    api.get('/approvals', { params }),

  getById: (id: string) =>
    api.get(`/approvals/${id}`),

  create: (data: Record<string, unknown>) =>
    api.post('/approvals', data),

  update: (id: string, data: Record<string, unknown>) =>
    api.put(`/approvals/${id}`, data),

  complete: (id: string, data: Record<string, unknown>) =>
    api.patch(`/approvals/${id}/complete`, data),

  getUpcoming: (params?: Record<string, unknown>) =>
    api.get('/approvals/upcoming', { params }),
};
