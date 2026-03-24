import { ApprovalStatus, ApprovalFrequency } from '../enums/statuses.enum.js';

export interface IApprovalHistoryEntry {
  completedAt: Date;
  completedBy: string;
  status: ApprovalStatus;
  documentUrl?: string;
  notes?: string;
}

export interface IBuildingApproval {
  _id: string;
  buildingId: string;
  type: string;
  title: string;
  description?: string;
  frequency: ApprovalFrequency;
  nextDueDate: Date;
  lastCompletedDate?: Date;
  status: ApprovalStatus;
  assignedTo?: string;
  documents?: string[];
  history: IApprovalHistoryEntry[];
  reminderDaysBefore: number;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}
