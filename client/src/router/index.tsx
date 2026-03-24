import { createBrowserRouter } from 'react-router-dom';
import { UserRole } from '@buildings-service/shared';
import MainLayout from '../components/layout/MainLayout';
import ProtectedRoute from './ProtectedRoute';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import DashboardPage from '../pages/DashboardPage';
import BuildingsPage from '../pages/BuildingsPage';
import BuildingDetailPage from '../pages/BuildingDetailPage';
import ApartmentsPage from '../pages/ApartmentsPage';
import UsersPage from '../pages/UsersPage';
import ServiceRequestsPage from '../pages/ServiceRequestsPage';
import ServiceRequestDetailPage from '../pages/ServiceRequestDetailPage';
import PaymentsPage from '../pages/PaymentsPage';
import InvoicesPage from '../pages/InvoicesPage';
import QrCodesPage from '../pages/QrCodesPage';
import ApprovalsPage from '../pages/ApprovalsPage';
import RoomsPage from '../pages/RoomsPage';
import RoomBookingsPage from '../pages/RoomBookingsPage';
import CommitteeMessagesPage from '../pages/CommitteeMessagesPage';
import VotingPage from '../pages/VotingPage';
import NotificationsPage from '../pages/NotificationsPage';
import ProfilePage from '../pages/ProfilePage';

const MANAGEMENT = [UserRole.MANAGEMENT_COMPANY];
const MANAGEMENT_COMMITTEE = [UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE];
const ALL_ROLES = [UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE, UserRole.MAINTENANCE_WORKER, UserRole.RESIDENT];

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <MainLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      {
        path: 'buildings',
        element: <ProtectedRoute roles={MANAGEMENT_COMMITTEE}><BuildingsPage /></ProtectedRoute>,
      },
      {
        path: 'buildings/:buildingId',
        element: <ProtectedRoute roles={MANAGEMENT_COMMITTEE}><BuildingDetailPage /></ProtectedRoute>,
      },
      {
        path: 'buildings/:buildingId/apartments',
        element: <ProtectedRoute roles={MANAGEMENT_COMMITTEE}><ApartmentsPage /></ProtectedRoute>,
      },
      {
        path: 'users',
        element: <ProtectedRoute roles={MANAGEMENT}><UsersPage /></ProtectedRoute>,
      },
      { path: 'service-requests', element: <ServiceRequestsPage /> },
      { path: 'service-requests/:id', element: <ServiceRequestDetailPage /> },
      { path: 'payments', element: <PaymentsPage /> },
      {
        path: 'invoices',
        element: <ProtectedRoute roles={MANAGEMENT_COMMITTEE}><InvoicesPage /></ProtectedRoute>,
      },
      {
        path: 'qr-codes',
        element: (
          <ProtectedRoute roles={[UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE, UserRole.MAINTENANCE_WORKER]}>
            <QrCodesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'approvals',
        element: <ProtectedRoute roles={MANAGEMENT_COMMITTEE}><ApprovalsPage /></ProtectedRoute>,
      },
      { path: 'rooms', element: <RoomsPage /> },
      { path: 'room-bookings', element: <RoomBookingsPage /> },
      {
        path: 'committee/messages',
        element: (
          <ProtectedRoute roles={[UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE, UserRole.RESIDENT]}>
            <CommitteeMessagesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'committee/voting',
        element: (
          <ProtectedRoute roles={[UserRole.MANAGEMENT_COMPANY, UserRole.COMMITTEE, UserRole.RESIDENT]}>
            <VotingPage />
          </ProtectedRoute>
        ),
      },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'profile', element: <ProfilePage /> },
    ],
  },
]);
