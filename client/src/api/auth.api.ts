import api from './axios';

export const authApi = {
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),

  register: (data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
    companyCode: string;
  }) => api.post('/auth/register', data),

  registerCompany: (data: {
    companyName: string;
    companySlug: string;
    contactEmail: string;
    contactPhone?: string;
    address?: string;
    adminFirstName: string;
    adminLastName: string;
    adminPassword: string;
  }) => api.post('/auth/register-company', data),

  refreshToken: (refreshToken: string) =>
    api.post('/auth/refresh-token', { refreshToken }),

  logout: (refreshToken: string) =>
    api.post('/auth/logout', { refreshToken }),
};
