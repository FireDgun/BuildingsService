import api from './axios';

export const committeeApi = {
  getMessages: (params?: Record<string, unknown>) =>
    api.get('/committee/messages', { params }),

  getMessageById: (id: string) =>
    api.get(`/committee/messages/${id}`),

  createMessage: (data: Record<string, unknown>) =>
    api.post('/committee/messages', data),

  updateMessage: (id: string, data: Record<string, unknown>) =>
    api.put(`/committee/messages/${id}`, data),

  pinMessage: (id: string) =>
    api.patch(`/committee/messages/${id}/pin`),

  markMessageRead: (id: string) =>
    api.patch(`/committee/messages/${id}/read`),
};

export const votingApi = {
  getAll: (params?: Record<string, unknown>) =>
    api.get('/committee/voting', { params }),

  getById: (id: string) =>
    api.get(`/committee/voting/${id}`),

  create: (data: Record<string, unknown>) =>
    api.post('/committee/voting', data),

  activate: (id: string) =>
    api.patch(`/committee/voting/${id}/activate`),

  close: (id: string) =>
    api.patch(`/committee/voting/${id}/close`),

  vote: (id: string, selectedOption: string) =>
    api.post(`/committee/voting/${id}/vote`, { selectedOption }),

  getResults: (id: string) =>
    api.get(`/committee/voting/${id}/results`),
};
