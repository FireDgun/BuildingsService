import { UserRole } from '../enums/roles.enum.js';

export type Permission =
  | 'buildings:read' | 'buildings:write'
  | 'apartments:read' | 'apartments:write'
  | 'users:read' | 'users:write' | 'users:manage_roles'
  | 'service_requests:read' | 'service_requests:write' | 'service_requests:manage'
  | 'payments:read' | 'payments:write' | 'payments:manage'
  | 'invoices:read' | 'invoices:write'
  | 'notifications:read'
  | 'qr_codes:read' | 'qr_codes:write'
  | 'qr_scans:read' | 'qr_scans:write'
  | 'approvals:read' | 'approvals:write'
  | 'rooms:read' | 'rooms:write'
  | 'room_bookings:read' | 'room_bookings:write' | 'room_bookings:manage'
  | 'committee:read' | 'committee:write'
  | 'voting:read' | 'voting:write' | 'voting:vote'
  | 'tenants:manage';

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  [UserRole.SUPER_ADMIN]: [
    'tenants:manage',
    'buildings:read', 'buildings:write',
    'apartments:read', 'apartments:write',
    'users:read', 'users:write', 'users:manage_roles',
    'service_requests:read', 'service_requests:write', 'service_requests:manage',
    'payments:read', 'payments:write', 'payments:manage',
    'invoices:read', 'invoices:write',
    'notifications:read',
    'qr_codes:read', 'qr_codes:write',
    'qr_scans:read', 'qr_scans:write',
    'approvals:read', 'approvals:write',
    'rooms:read', 'rooms:write',
    'room_bookings:read', 'room_bookings:write', 'room_bookings:manage',
    'committee:read', 'committee:write',
    'voting:read', 'voting:write', 'voting:vote',
  ],
  [UserRole.MANAGEMENT_COMPANY]: [
    'buildings:read', 'buildings:write',
    'apartments:read', 'apartments:write',
    'users:read', 'users:write', 'users:manage_roles',
    'service_requests:read', 'service_requests:write', 'service_requests:manage',
    'payments:read', 'payments:write', 'payments:manage',
    'invoices:read', 'invoices:write',
    'notifications:read',
    'qr_codes:read', 'qr_codes:write',
    'qr_scans:read',
    'approvals:read', 'approvals:write',
    'rooms:read', 'rooms:write',
    'room_bookings:read', 'room_bookings:write', 'room_bookings:manage',
    'committee:read', 'committee:write',
    'voting:read', 'voting:write',
  ],
  [UserRole.COMMITTEE]: [
    'buildings:read',
    'apartments:read', 'apartments:write',
    'users:read',
    'service_requests:read', 'service_requests:write', 'service_requests:manage',
    'payments:read', 'payments:manage',
    'invoices:read', 'invoices:write',
    'notifications:read',
    'qr_codes:read', 'qr_codes:write',
    'qr_scans:read',
    'approvals:read', 'approvals:write',
    'rooms:read', 'rooms:write',
    'room_bookings:read', 'room_bookings:write', 'room_bookings:manage',
    'committee:read', 'committee:write',
    'voting:read', 'voting:write', 'voting:vote',
  ],
  [UserRole.MAINTENANCE_WORKER]: [
    'buildings:read',
    'service_requests:read', 'service_requests:write',
    'notifications:read',
    'qr_scans:write',
    'committee:read',
  ],
  [UserRole.RESIDENT]: [
    'buildings:read',
    'apartments:read',
    'service_requests:read', 'service_requests:write',
    'payments:read', 'payments:write',
    'notifications:read',
    'rooms:read',
    'room_bookings:read', 'room_bookings:write',
    'committee:read',
    'voting:read', 'voting:vote',
  ],
};
