import api from './axios';

export const apartmentsApi = {
  getAll: (buildingId: string, params?: Record<string, unknown>) =>
    api.get(`/buildings/${buildingId}/apartments`, { params }),

  getById: (buildingId: string, id: string) =>
    api.get(`/buildings/${buildingId}/apartments/${id}`),

  create: (buildingId: string, data: Record<string, unknown>) =>
    api.post(`/buildings/${buildingId}/apartments`, data),

  update: (buildingId: string, id: string, data: Record<string, unknown>) =>
    api.put(`/buildings/${buildingId}/apartments/${id}`, data),
};
