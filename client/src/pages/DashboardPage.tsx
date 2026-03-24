import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Grid2 as Grid,
  Card,
  CardContent,
  Typography,
  Box,
  List,
  ListItem,
  ListItemText,
  Chip,
} from '@mui/material';
import {
  Apartment,
  People,
  Build,
  Payment,
  Warning,
  CheckCircle,
} from '@mui/icons-material';
import { buildingsApi, serviceRequestsApi, paymentsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { PageHeader, StatsCard, LoadingScreen } from '../components/common';

interface DashboardStats {
  totalBuildings: number;
  totalApartments: number;
  openRequests: number;
  pendingPaymentsSum: number;
  completedPaymentsSum: number;
  assignedRequests: number;
  residentPendingSum: number;
  residentPaidSum: number;
}

interface ServiceRequestItem {
  _id: string;
  title: string;
  status: string;
  priority: string;
  createdAt: string;
  category: string;
}

const statusColors: Record<string, 'info' | 'warning' | 'success' | 'error' | 'default'> = {
  new: 'info',
  in_progress: 'warning',
  completed: 'success',
  rejected: 'error',
  on_hold: 'default',
};

const priorityColors: Record<string, 'info' | 'warning' | 'error' | 'default'> = {
  low: 'info',
  medium: 'warning',
  high: 'error',
  urgent: 'error',
};

export default function DashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    totalBuildings: 0,
    totalApartments: 0,
    openRequests: 0,
    pendingPaymentsSum: 0,
    completedPaymentsSum: 0,
    assignedRequests: 0,
    residentPendingSum: 0,
    residentPaidSum: 0,
  });
  const [recentRequests, setRecentRequests] = useState<ServiceRequestItem[]>([]);

  const role = user?.role || '';
  const isManagement = role === 'management_company' || role === 'committee';
  const isResident = role === 'resident';
  const isWorker = role === 'maintenance_worker';

  useEffect(() => {
    const fetchData = async () => {
      try {
        const promises: Promise<unknown>[] = [];

        if (isManagement) {
          promises.push(
            buildingsApi.getAll().then(({ data }) => {
              const buildings = data.data || [];
              setStats((prev) => ({
                ...prev,
                totalBuildings: buildings.length,
                totalApartments: buildings.reduce(
                  (sum: number, b: { totalApartments?: number }) =>
                    sum + (b.totalApartments || 0),
                  0,
                ),
              }));
            }),
          );

          promises.push(
            serviceRequestsApi
              .getAll({ status: 'new,in_progress', limit: 100 })
              .then(({ data }) => {
                const requests = data.data || [];
                setStats((prev) => ({
                  ...prev,
                  openRequests: requests.length,
                }));
              }),
          );

          promises.push(
            paymentsApi.getSummary().then(({ data }) => {
              const summary = data.data || {};
              setStats((prev) => ({
                ...prev,
                pendingPaymentsSum: summary.sumPending ?? summary.pendingAmount ?? 0,
                completedPaymentsSum: summary.sumCompleted ?? summary.completedAmount ?? 0,
              }));
            }),
          );

          promises.push(
            serviceRequestsApi
              .getAll({ limit: 5, sort: '-createdAt' })
              .then(({ data }) => {
                setRecentRequests(data.data || []);
              }),
          );
        }

        if (isResident) {
          promises.push(
            paymentsApi.getResidentSummary().then(({ data }) => {
              const summary = data.data || {};
              setStats((prev) => ({
                ...prev,
                residentPendingSum: summary.pending?.total ?? 0,
                residentPaidSum: summary.paid?.total ?? 0,
              }));
            }),
          );

          promises.push(
            serviceRequestsApi
              .getAll({ limit: 5, sort: '-createdAt' })
              .then(({ data }) => {
                setRecentRequests(data.data || []);
              }),
          );
        }

        if (isWorker) {
          promises.push(
            serviceRequestsApi
              .getAll({ assignedTo: user?.userId, status: 'new,in_progress' })
              .then(({ data }) => {
                const requests = data.data || [];
                setStats((prev) => ({
                  ...prev,
                  assignedRequests: requests.length,
                }));
                setRecentRequests(requests.slice(0, 5));
              }),
          );
        }

        await Promise.allSettled(promises);
      } catch {
        // errors are handled per-promise via allSettled
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [isManagement, isResident, isWorker, user?.userId]);

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <Box>
      <PageHeader
        title={t('dashboard.title')}
        subtitle={`${t('auth.welcomeBack')} ${user?.firstName || ''}`}
      />

      {/* Management / Committee Dashboard */}
      {isManagement && (
        <>
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <StatsCard
                title={t('dashboard.totalBuildings')}
                value={stats.totalBuildings}
                icon={<Apartment />}
                color="#1976d2"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <StatsCard
                title={t('dashboard.totalApartments')}
                value={stats.totalApartments}
                icon={<People />}
                color="#9c27b0"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <StatsCard
                title={t('dashboard.openRequests')}
                value={stats.openRequests}
                icon={<Build />}
                color="#ed6c02"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 6 }}>
              <StatsCard
                title={t('dashboard.pendingPayments')}
                value={`${t('common.shekel')}${stats.pendingPaymentsSum.toLocaleString()}`}
                icon={<Warning />}
                color="#d32f2f"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 6 }}>
              <StatsCard
                title={t('dashboard.completedPayments')}
                value={`${t('common.shekel')}${stats.completedPaymentsSum.toLocaleString()}`}
                icon={<CheckCircle />}
                color="#2e7d32"
              />
            </Grid>
          </Grid>

          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                {t('dashboard.recentActivity')}
              </Typography>
              {recentRequests.length === 0 ? (
                <Typography color="text.secondary" sx={{ py: 2 }}>
                  {t('common.noData')}
                </Typography>
              ) : (
                <List disablePadding>
                  {recentRequests.map((req) => (
                    <ListItem
                      key={req._id}
                      divider
                      secondaryAction={
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Chip
                            label={t(`serviceRequests.statuses.${req.status}`)}
                            color={statusColors[req.status] || 'default'}
                            size="small"
                          />
                          <Chip
                            label={t(`serviceRequests.priorities.${req.priority}`)}
                            color={priorityColors[req.priority] || 'default'}
                            size="small"
                            variant="outlined"
                          />
                        </Box>
                      }
                    >
                      <ListItemText
                        primary={req.title}
                        secondary={`${t(`serviceRequests.categories.${req.category}`)} - ${new Date(req.createdAt).toLocaleDateString('he-IL')}`}
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* Resident Dashboard */}
      {isResident && (
        <>
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <StatsCard
                title={t('dashboard.pendingPayments')}
                value={`${t('common.shekel')}${stats.residentPendingSum.toLocaleString()}`}
                icon={<Payment />}
                color="#ed6c02"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <StatsCard
                title={t('dashboard.completedPayments')}
                value={`${t('common.shekel')}${stats.residentPaidSum.toLocaleString()}`}
                icon={<CheckCircle />}
                color="#2e7d32"
              />
            </Grid>
          </Grid>

          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                {t('serviceRequests.title')}
              </Typography>
              {recentRequests.length === 0 ? (
                <Typography color="text.secondary" sx={{ py: 2 }}>
                  {t('common.noData')}
                </Typography>
              ) : (
                <List disablePadding>
                  {recentRequests.map((req) => (
                    <ListItem
                      key={req._id}
                      divider
                      secondaryAction={
                        <Chip
                          label={t(`serviceRequests.statuses.${req.status}`)}
                          color={statusColors[req.status] || 'default'}
                          size="small"
                        />
                      }
                    >
                      <ListItemText
                        primary={req.title}
                        secondary={new Date(req.createdAt).toLocaleDateString('he-IL')}
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* Maintenance Worker Dashboard */}
      {isWorker && (
        <>
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <StatsCard
                title={t('dashboard.openRequests')}
                value={stats.assignedRequests}
                icon={<Build />}
                color="#ed6c02"
              />
            </Grid>
          </Grid>

          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                {t('serviceRequests.title')}
              </Typography>
              {recentRequests.length === 0 ? (
                <Typography color="text.secondary" sx={{ py: 2 }}>
                  {t('common.noData')}
                </Typography>
              ) : (
                <List disablePadding>
                  {recentRequests.map((req) => (
                    <ListItem
                      key={req._id}
                      divider
                      secondaryAction={
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Chip
                            label={t(`serviceRequests.statuses.${req.status}`)}
                            color={statusColors[req.status] || 'default'}
                            size="small"
                          />
                          <Chip
                            label={t(`serviceRequests.priorities.${req.priority}`)}
                            color={priorityColors[req.priority] || 'default'}
                            size="small"
                            variant="outlined"
                          />
                        </Box>
                      }
                    >
                      <ListItemText
                        primary={req.title}
                        secondary={`${t(`serviceRequests.categories.${req.category}`)} - ${new Date(req.createdAt).toLocaleDateString('he-IL')}`}
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </Box>
  );
}
