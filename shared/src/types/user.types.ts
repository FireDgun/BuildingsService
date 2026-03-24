import { UserRole } from '../enums/roles.enum.js';

export interface IWorkScheduleEntry {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface IWorkerDetails {
  specialization?: string;
  assignedBuildings?: string[];
  workSchedule?: IWorkScheduleEntry[];
}

export interface IUser {
  _id: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  phone?: string;
  avatar?: string;
  buildingId?: string;
  apartmentId?: string;
  workerDetails?: IWorkerDetails;
  pushTokens?: string[];
  refreshToken?: string;
  isActive: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}
