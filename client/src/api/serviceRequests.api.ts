import api from './axios';

export const serviceRequestsApi = {
  getAll: (params?: Record<string, unknown>) =>
    api.get('/service-requests', { params }),

  getById: (id: string) =>
    api.get(`/service-requests/${id}`),

  create: (data: Record<string, unknown>) =>
    api.post('/service-requests', data),

  update: (id: string, data: Record<string, unknown>) =>
    api.put(`/service-requests/${id}`, data),

  updateStatus: (id: string, data: { status: string; note?: string }) =>
    api.patch(`/service-requests/${id}/status`, data),

  assign: (id: string, assignedTo: string) =>
    api.patch(`/service-requests/${id}/assign`, { assignedTo }),

  getStats: (params?: Record<string, unknown>) =>
    api.get('/service-requests/stats', { params }),
};
