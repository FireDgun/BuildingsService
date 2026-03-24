import api from './axios';

export const invoicesApi = {
  getAll: (params?: Record<string, unknown>) =>
    api.get('/invoices', { params }),

  getById: (id: string) =>
    api.get(`/invoices/${id}`),

  generate: (data: Record<string, unknown>) =>
    api.post('/invoices/generate', data),

  send: (id: string) =>
    api.post(`/invoices/${id}/send`),
};
