import { UserRole } from '../enums/roles.enum.js';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role?: UserRole;
  buildingId?: string;
  apartmentId?: string;
  tenantId?: string;
}

export interface TokenPayload {
  userId: string;
  tenantId: string;
  role: UserRole;
  email: string;
  buildingId?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    _id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: UserRole;
    buildingId?: string;
    apartmentId?: string;
    avatar?: string;
  };
}

export interface RefreshTokenRequest {
  refreshToken: string;
}
