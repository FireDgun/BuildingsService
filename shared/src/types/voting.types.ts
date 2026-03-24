import { VotingSessionStatus } from '../enums/statuses.enum.js';

export interface IVotingOption {
  _id?: string;
  label: string;
  description?: string;
}

export interface IVotingSession {
  _id: string;
  buildingId: string;
  createdBy: string;
  title: string;
  description?: string;
  options: IVotingOption[];
  status: VotingSessionStatus;
  startDate: Date;
  endDate: Date;
  eligibleVoters: string[];
  voterCount: number;
  createdAt: Date;
  updatedAt: Date;
}
