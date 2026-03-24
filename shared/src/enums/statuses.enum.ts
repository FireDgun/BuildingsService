export enum ServiceRequestStatus {
  NEW = 'new',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  REJECTED = 'rejected',
  ON_HOLD = 'on_hold',
}

export enum ServiceRequestCategory {
  PLUMBING = 'plumbing',
  ELECTRICAL = 'electrical',
  ELEVATOR = 'elevator',
  CLEANING = 'cleaning',
  STRUCTURAL = 'structural',
  PEST_CONTROL = 'pest_control',
  GARDENING = 'gardening',
  SECURITY = 'security',
  OTHER = 'other',
}

export enum ServiceRequestPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent',
}

export enum PaymentStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  REFUNDED = 'refunded',
}

export enum PaymentType {
  COMMITTEE_FEE = 'committee_fee',
  ROOM_BOOKING = 'room_booking',
  SPECIAL_ASSESSMENT = 'special_assessment',
  OTHER = 'other',
}

export enum InvoiceStatus {
  DRAFT = 'draft',
  SENT = 'sent',
  PARTIALLY_PAID = 'partially_paid',
  PAID = 'paid',
  OVERDUE = 'overdue',
  CANCELLED = 'cancelled',
}

export enum NotificationType {
  SERVICE_REQUEST = 'service_request',
  PAYMENT = 'payment',
  COMMITTEE_MESSAGE = 'committee_message',
  VOTING = 'voting',
  APPROVAL = 'approval',
  ATTENDANCE = 'attendance',
  ROOM_BOOKING = 'room_booking',
  GENERAL = 'general',
}

export enum NotificationChannel {
  PUSH = 'push',
  SMS = 'sms',
  EMAIL = 'email',
  IN_APP = 'in_app',
}

export enum ApprovalStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  APPROVED = 'approved',
  OVERDUE = 'overdue',
  EXPIRED = 'expired',
}

export enum ApprovalFrequency {
  MONTHLY = 'monthly',
  QUARTERLY = 'quarterly',
  SEMI_ANNUAL = 'semi_annual',
  ANNUAL = 'annual',
  ONE_TIME = 'one_time',
}

export enum RoomBookingStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  CANCELLED = 'cancelled',
}

export enum VotingSessionStatus {
  DRAFT = 'draft',
  ACTIVE = 'active',
  CLOSED = 'closed',
}

export enum CommitteeMessageCategory {
  ANNOUNCEMENT = 'announcement',
  MAINTENANCE = 'maintenance',
  FINANCIAL = 'financial',
  GENERAL = 'general',
  URGENT = 'urgent',
}

export enum QRScanType {
  CHECK_IN = 'check_in',
  CHECK_OUT = 'check_out',
  INSPECTION = 'inspection',
}

export enum TenantPlan {
  FREE = 'free',
  BASIC = 'basic',
  PRO = 'pro',
  ENTERPRISE = 'enterprise',
}
