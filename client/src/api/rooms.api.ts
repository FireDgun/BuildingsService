import api from './axios';

export const roomsApi = {
  getAll: (params?: Record<string, unknown>) =>
    api.get('/rooms', { params }),

  getById: (id: string) =>
    api.get(`/rooms/${id}`),

  create: (data: Record<string, unknown>) =>
    api.post('/rooms', data),

  update: (id: string, data: Record<string, unknown>) =>
    api.put(`/rooms/${id}`, data),
};

export const roomBookingsApi = {
  getAll: (params?: Record<string, unknown>) =>
    api.get('/room-bookings', { params }),

  getById: (id: string) =>
    api.get(`/room-bookings/${id}`),

  create: (data: Record<string, unknown>) =>
    api.post('/room-bookings', data),

  approve: (id: string) =>
    api.patch(`/room-bookings/${id}/approve`),

  cancel: (id: string) =>
    api.patch(`/room-bookings/${id}/cancel`),

  getAvailability: (params: Record<string, unknown>) =>
    api.get('/room-bookings/availability', { params }),
};
