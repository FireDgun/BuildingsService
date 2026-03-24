import api from './axios';

export const paymentsApi = {
  getAll: (params?: Record<string, unknown>) =>
    api.get('/payments', { params }),

  getById: (id: string) =>
    api.get(`/payments/${id}`),

  createProcess: (paymentId: string) =>
    api.post('/payments/create-process', { paymentId }),

  getSummary: (params?: Record<string, unknown>) =>
    api.get('/payments/summary', { params }),

  getResidentSummary: () =>
    api.get('/payments/resident-summary'),
};
