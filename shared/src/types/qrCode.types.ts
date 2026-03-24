export interface IQRCode {
  _id: string;
  buildingId: string;
  location: string;
  description?: string;
  code: string;
  qrImageUrl?: string;
  isActive: boolean;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}
