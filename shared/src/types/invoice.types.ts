import { InvoiceStatus } from '../enums/statuses.enum.js';

export interface IInvoiceItem {
  apartmentId: string;
  userId?: string;
  description: string;
  amount: number;
}

export interface IInvoice {
  _id: string;
  buildingId: string;
  invoiceNumber: string;
  period: string;
  generatedBy: string;
  items: IInvoiceItem[];
  totalAmount: number;
  paidAmount: number;
  status: InvoiceStatus;
  dueDate: Date;
  sentAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
