import { ServiceRequestStatus, ServiceRequestCategory, ServiceRequestPriority } from '../enums/statuses.enum.js';

export interface IStatusHistoryEntry {
  status: ServiceRequestStatus;
  changedBy: string;
  changedAt: Date;
  note?: string;
}

export interface IServiceRequest {
  _id: string;
  buildingId: string;
  apartmentId?: string;
  requestedBy: string;
  assignedTo?: string;
  category: ServiceRequestCategory;
  title: string;
  description: string;
  location?: string;
  priority: ServiceRequestPriority;
  status: ServiceRequestStatus;
  images?: string[];
  statusHistory: IStatusHistoryEntry[];
  resolution?: string;
  completedAt?: Date;
  estimatedCost?: number;
  actualCost?: number;
  createdAt: Date;
  updatedAt: Date;
}
