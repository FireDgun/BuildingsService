import { RoomBookingStatus } from '../enums/statuses.enum.js';

export interface IRoomBooking {
  _id: string;
  roomId: string;
  buildingId: string;
  bookedBy: string;
  title: string;
  date: Date;
  startTime: string;
  endTime: string;
  status: RoomBookingStatus;
  paymentId?: string;
  notes?: string;
  approvedBy?: string;
  approvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
