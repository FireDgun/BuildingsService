import api from './axios';

export const authApi = {
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  logout: (refreshToken: string) =>
    api.post('/auth/logout', { refreshToken }),
};

export const usersApi = {
  getMe: () => api.get('/users/me'),
  updateMe: (data: Record<string, unknown>) => api.put('/users/me', data),
  registerPushToken: (token: string) => api.post('/users/me/push-token', { token }),
};

export const serviceRequestsApi = {
  getAll: (params?: Record<string, unknown>) => api.get('/service-requests', { params }),
  getById: (id: string) => api.get(`/service-requests/${id}`),
  create: (data: Record<string, unknown>) => api.post('/service-requests', data),
  updateStatus: (id: string, data: { status: string; note?: string }) =>
    api.patch(`/service-requests/${id}/status`, data),
};

export const paymentsApi = {
  getAll: (params?: Record<string, unknown>) => api.get('/payments', { params }),
  getResidentSummary: () => api.get('/payments/resident-summary'),
  createProcess: (paymentId: string) => api.post('/payments/create-process', { paymentId }),
};

export const notificationsApi = {
  getAll: (params?: Record<string, unknown>) => api.get('/notifications', { params }),
  markAsRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
  getUnreadCount: () => api.get('/notifications/unread-count'),
};

export const qrScansApi = {
  create: (data: Record<string, unknown>) => api.post('/qr-scans', data),
  getAll: (params?: Record<string, unknown>) => api.get('/qr-scans', { params }),
};

export const committeeApi = {
  getMessages: (params?: Record<string, unknown>) => api.get('/committee/messages', { params }),
  markMessageRead: (id: string) => api.patch(`/committee/messages/${id}/read`),
};

export const votingApi = {
  getAll: (params?: Record<string, unknown>) => api.get('/committee/voting', { params }),
  vote: (id: string, selectedOption: string) =>
    api.post(`/committee/voting/${id}/vote`, { selectedOption }),
};

export const roomBookingsApi = {
  getAll: (params?: Record<string, unknown>) => api.get('/room-bookings', { params }),
  create: (data: Record<string, unknown>) => api.post('/room-bookings', data),
  cancel: (id: string) => api.patch(`/room-bookings/${id}/cancel`),
};

export { default as api } from './axios';
