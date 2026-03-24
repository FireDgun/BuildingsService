import { UserRole } from '@buildings-service/shared';

export interface NavItem {
  key: string;
  labelKey: string;
  path: string;
  icon: string;
  roles: string[];
  children?: NavItem[];
}

const ALL_ROLES = [
  UserRole.MANAGEMENT_COMPANY,
  UserRole.COMMITTEE,
  UserRole.MAINTENANCE_WORKER,
  UserRole.RESIDENT,
];

const MANAGEMENT_ROLES = [UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE];

export const navItems: NavItem[] = [
  {
    key: 'dashboard',
    labelKey: 'nav.dashboard',
    path: '/',
    icon: 'Dashboard',
    roles: ALL_ROLES,
  },
  {
    key: 'buildings',
    labelKey: 'nav.buildings',
    path: '/buildings',
    icon: 'Apartment',
    roles: MANAGEMENT_ROLES,
  },
  {
    key: 'users',
    labelKey: 'nav.users',
    path: '/users',
    icon: 'People',
    roles: [UserRole.MANAGEMENT_COMPANY],
  },
  {
    key: 'serviceRequests',
    labelKey: 'nav.serviceRequests',
    path: '/service-requests',
    icon: 'Build',
    roles: ALL_ROLES,
  },
  {
    key: 'payments',
    labelKey: 'nav.payments',
    path: '/payments',
    icon: 'Payment',
    roles: ALL_ROLES,
  },
  {
    key: 'invoices',
    labelKey: 'nav.invoices',
    path: '/invoices',
    icon: 'Receipt',
    roles: MANAGEMENT_ROLES,
  },
  {
    key: 'qrCodes',
    labelKey: 'nav.qrCodes',
    path: '/qr-codes',
    icon: 'QrCode',
    roles: [UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE, UserRole.MAINTENANCE_WORKER],
  },
  {
    key: 'approvals',
    labelKey: 'nav.approvals',
    path: '/approvals',
    icon: 'FactCheck',
    roles: MANAGEMENT_ROLES,
  },
  {
    key: 'rooms',
    labelKey: 'nav.rooms',
    path: '/rooms',
    icon: 'MeetingRoom',
    roles: ALL_ROLES,
  },
  {
    key: 'committee',
    labelKey: 'nav.committee',
    path: '/committee',
    icon: 'Forum',
    roles: [UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE, UserRole.RESIDENT],
    children: [
      {
        key: 'messages',
        labelKey: 'nav.messages',
        path: '/committee/messages',
        icon: 'Message',
        roles: [UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE, UserRole.RESIDENT],
      },
      {
        key: 'voting',
        labelKey: 'nav.voting',
        path: '/committee/voting',
        icon: 'HowToVote',
        roles: [UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE, UserRole.RESIDENT],
      },
    ],
  },
];

export function getNavItemsForRole(role: string): NavItem[] {
  return navItems
    .filter((item) => item.roles.includes(role as UserRole))
    .map((item) => ({
      ...item,
      children: item.children?.filter((child) => child.roles.includes(role as UserRole)),
    }));
}
