import { CommitteeMessageCategory } from '../enums/statuses.enum.js';

export interface ICommitteeMessage {
  _id: string;
  buildingId: string;
  authorId: string;
  title: string;
  body: string;
  category: CommitteeMessageCategory;
  attachments?: string[];
  isPinned: boolean;
  readBy: string[];
  createdAt: Date;
  updatedAt: Date;
}
