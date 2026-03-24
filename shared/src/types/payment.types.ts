import { PaymentStatus, PaymentType } from '../enums/statuses.enum.js';

export interface IGrowPaymentData {
  transactionCode?: string;
  processId?: string;
  processToken?: string;
  asmachta?: string;
  cardSuffix?: string;
  cardBrand?: string;
  paymentUrl?: string;
}

export interface IPayment {
  _id: string;
  buildingId: string;
  apartmentId: string;
  userId: string;
  invoiceId?: string;
  type: PaymentType;
  amount: number;
  currency: string;
  status: PaymentStatus;
  dueDate: Date;
  paidAt?: Date;
  grow: IGrowPaymentData;
  description?: string;
  period?: string;
  createdAt: Date;
  updatedAt: Date;
}
