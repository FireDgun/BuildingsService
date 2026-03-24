export interface IApartment {
  _id: string;
  buildingId: string;
  number: string;
  floor: number;
  residents?: string[];
  ownerName?: string;
  ownerPhone?: string;
  ownerEmail?: string;
  size?: number;
  rooms?: number;
  hasParking: boolean;
  hasStorage: boolean;
  isOccupied: boolean;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}
