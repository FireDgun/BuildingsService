import api from './axios';

export const qrCodesApi = {
  getAll: (params?: Record<string, unknown>) =>
    api.get('/qr-codes', { params }),

  getById: (id: string) =>
    api.get(`/qr-codes/${id}`),

  create: (data: Record<string, unknown>) =>
    api.post('/qr-codes', data),

  update: (id: string, data: Record<string, unknown>) =>
    api.put(`/qr-codes/${id}`, data),

  print: (id: string) =>
    api.get(`/qr-codes/${id}/print`),
};

export const qrScansApi = {
  create: (data: Record<string, unknown>) =>
    api.post('/qr-scans', data),

  getAll: (params?: Record<string, unknown>) =>
    api.get('/qr-scans', { params }),

  getAttendance: (workerId: string, params?: Record<string, unknown>) =>
    api.get(`/qr-scans/attendance/${workerId}`, { params }),
};
