import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Grid2 as Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Tabs,
  Tab,
  Divider,
  Button,
  Chip,
  List,
  ListItem,
  ListItemText,
} from '@mui/material';
import {
  Apartment,
  People,
  Build,
  Payment,
  MeetingRoom,
} from '@mui/icons-material';
import { buildingsApi, serviceRequestsApi, paymentsApi } from '../api';
import { PageHeader, StatsCard, LoadingScreen } from '../components/common';

interface BuildingData {
  _id: string;
  name: string;
  address: { street: string; city: string; zipCode?: string };
  floors: number;
  totalApartments: number;
  monthlyFee: number;
  commonAreas?: string[];
  isActive: boolean;
}

interface BuildingStatsData {
  totalApartments: number;
  occupiedApartments: number;
  residentsCount: number;
  openRequests: number;
  pendingPayments: number;
}

interface ServiceRequestItem {
  _id: string;
  title: string;
  status: string;
  priority: string;
  createdAt: string;
  category: string;
}

interface PaymentItem {
  _id: string;
  amount: number;
  status: string;
  type: string;
  dueDate: string;
  period?: string;
}

const statusColors: Record<string, 'info' | 'warning' | 'success' | 'error' | 'default'> = {
  new: 'info',
  in_progress: 'warning',
  completed: 'success',
  rejected: 'error',
  on_hold: 'default',
};

export default function BuildingDetailPage() {
  const { t } = useTranslation();
  const { buildingId } = useParams<{ buildingId: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [building, setBuilding] = useState<BuildingData | null>(null);
  const [stats, setStats] = useState<BuildingStatsData>({
    totalApartments: 0,
    occupiedApartments: 0,
    residentsCount: 0,
    openRequests: 0,
    pendingPayments: 0,
  });
  const [tabIndex, setTabIndex] = useState(0);
  const [serviceRequests, setServiceRequests] = useState<ServiceRequestItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);

  useEffect(() => {
    if (!buildingId) return;

    const fetchData = async () => {
      try {
        const [buildingRes, statsRes] = await Promise.allSettled([
          buildingsApi.getById(buildingId),
          buildingsApi.getStats(buildingId),
        ]);

        if (buildingRes.status === 'fulfilled') {
          setBuilding(buildingRes.value.data.data);
        }

        if (statsRes.status === 'fulfilled') {
          const s = statsRes.value.data.data || {};
          setStats({
            totalApartments: s.totalApartments || 0,
            occupiedApartments: s.occupiedApartments || 0,
            residentsCount: s.residentsCount || 0,
            openRequests: s.openRequests || 0,
            pendingPayments: s.pendingPayments || 0,
          });
        }

        const [requestsRes, paymentsRes] = await Promise.allSettled([
          serviceRequestsApi.getAll({ buildingId, limit: 10, sort: '-createdAt' }),
          paymentsApi.getAll({ buildingId, limit: 10, sort: '-createdAt' }),
        ]);

        if (requestsRes.status === 'fulfilled') {
          setServiceRequests(requestsRes.value.data.data || []);
        }

        if (paymentsRes.status === 'fulfilled') {
          setPayments(paymentsRes.value.data.data || []);
        }
      } catch {
        // handled per-promise
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [buildingId]);

  if (loading) {
    return <LoadingScreen />;
  }

  if (!building) {
    return (
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <Typography color="text.secondary">{t('common.noData')}</Typography>
      </Box>
    );
  }

  return (
    <Box>
      <PageHeader
        title={building.name}
        subtitle={`${building.address.city}, ${building.address.street}`}
        breadcrumbs={[
          { label: t('nav.buildings'), path: '/buildings' },
          { label: building.name },
        ]}
      />

      {/* Building Info */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Typography variant="body2" color="text.secondary">
                {t('buildings.floors')}
              </Typography>
              <Typography variant="h6" fontWeight={600}>
                {building.floors}
              </Typography>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Typography variant="body2" color="text.secondary">
                {t('buildings.monthlyFee')}
              </Typography>
              <Typography variant="h6" fontWeight={600}>
                {t('common.shekel')}{building.monthlyFee.toLocaleString()}
              </Typography>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Typography variant="body2" color="text.secondary">
                {t('buildings.commonAreas')}
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                {(building.commonAreas || []).length > 0 ? (
                  building.commonAreas!.map((area, idx) => (
                    <Chip key={idx} label={area} size="small" variant="outlined" />
                  ))
                ) : (
                  <Typography variant="body2" color="text.secondary">-</Typography>
                )}
              </Box>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Typography variant="body2" color="text.secondary">
                {t('common.status')}
              </Typography>
              <Chip
                label={building.isActive ? t('users.isActive') : t('common.no')}
                color={building.isActive ? 'success' : 'default'}
                size="small"
                sx={{ mt: 0.5 }}
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <StatsCard
            title={t('buildings.totalApartments')}
            value={stats.totalApartments}
            icon={<Apartment />}
            color="#1976d2"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <StatsCard
            title={t('buildings.occupancy')}
            value={stats.occupiedApartments}
            icon={<MeetingRoom />}
            color="#9c27b0"
            subtitle={`${t('common.of')} ${stats.totalApartments}`}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <StatsCard
            title={t('buildings.residents')}
            value={stats.residentsCount}
            icon={<People />}
            color="#0288d1"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <StatsCard
            title={t('dashboard.openRequests')}
            value={stats.openRequests}
            icon={<Build />}
            color="#ed6c02"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <StatsCard
            title={t('dashboard.pendingPayments')}
            value={stats.pendingPayments}
            icon={<Payment />}
            color="#d32f2f"
          />
        </Grid>
      </Grid>

      {/* Tabs */}
      <Card>
        <Tabs
          value={tabIndex}
          onChange={(_, newValue) => setTabIndex(newValue)}
          sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}
        >
          <Tab label={t('common.details')} />
          <Tab label={t('nav.apartments')} />
          <Tab label={t('nav.serviceRequests')} />
          <Tab label={t('nav.payments')} />
        </Tabs>

        <CardContent>
          {/* Overview Tab */}
          {tabIndex === 0 && (
            <Box>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                {t('buildings.address')}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {building.address.street}, {building.address.city}
                {building.address.zipCode ? ` - ${building.address.zipCode}` : ''}
              </Typography>
              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                {t('buildings.commonAreas')}
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {(building.commonAreas || []).length > 0 ? (
                  building.commonAreas!.map((area, idx) => (
                    <Chip key={idx} label={area} variant="outlined" />
                  ))
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    {t('common.noData')}
                  </Typography>
                )}
              </Box>
            </Box>
          )}

          {/* Apartments Tab */}
          {tabIndex === 1 && (
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="subtitle1" fontWeight={600}>
                  {t('apartments.title')}
                </Typography>
                <Button
                  variant="contained"
                  size="small"
                  onClick={() => navigate(`/buildings/${buildingId}/apartments`)}
                >
                  {t('apartments.title')}
                </Button>
              </Box>
              <Typography variant="body2" color="text.secondary">
                {t('buildings.totalApartments')}: {stats.totalApartments} | {t('buildings.occupancy')}: {stats.occupiedApartments}
              </Typography>
            </Box>
          )}

          {/* Service Requests Tab */}
          {tabIndex === 2 && (
            <Box>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                {t('serviceRequests.title')}
              </Typography>
              {serviceRequests.length === 0 ? (
                <Typography color="text.secondary" sx={{ py: 2 }}>
                  {t('common.noData')}
                </Typography>
              ) : (
                <List disablePadding>
                  {serviceRequests.map((req) => (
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
                        secondary={`${t(`serviceRequests.categories.${req.category}`)} | ${t(`serviceRequests.priorities.${req.priority}`)} | ${new Date(req.createdAt).toLocaleDateString('he-IL')}`}
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </Box>
          )}

          {/* Payments Tab */}
          {tabIndex === 3 && (
            <Box>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                {t('payments.title')}
              </Typography>
              {payments.length === 0 ? (
                <Typography color="text.secondary" sx={{ py: 2 }}>
                  {t('common.noData')}
                </Typography>
              ) : (
                <List disablePadding>
                  {payments.map((payment) => (
                    <ListItem
                      key={payment._id}
                      divider
                      secondaryAction={
                        <Chip
                          label={t(`payments.statuses.${payment.status}`)}
                          color={
                            payment.status === 'completed'
                              ? 'success'
                              : payment.status === 'pending'
                                ? 'warning'
                                : payment.status === 'failed'
                                  ? 'error'
                                  : 'default'
                          }
                          size="small"
                        />
                      }
                    >
                      <ListItemText
                        primary={`${t('common.shekel')}${payment.amount.toLocaleString()}`}
                        secondary={`${t(`payments.types.${payment.type}`)} | ${new Date(payment.dueDate).toLocaleDateString('he-IL')}${payment.period ? ` | ${payment.period}` : ''}`}
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
