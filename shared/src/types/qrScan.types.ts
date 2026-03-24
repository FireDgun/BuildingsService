import { QRScanType } from '../enums/statuses.enum.js';

export interface IQRScan {
  _id: string;
  qrCodeId: string;
  scannedBy: string;
  buildingId: string;
  scannedAt: Date;
  location?: {
    latitude: number;
    longitude: number;
  };
  notes?: string;
  scanType: QRScanType;
}
