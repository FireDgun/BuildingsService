export interface IRoom {
  _id: string;
  buildingId: string;
  name: string;
  description?: string;
  capacity?: number;
  floor?: number;
  amenities?: string[];
  bookingFee: number;
  maxBookingHours: number;
  availableHours: {
    start: string;
    end: string;
  };
  availableDays: number[];
  requiresApproval: boolean;
  images?: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
