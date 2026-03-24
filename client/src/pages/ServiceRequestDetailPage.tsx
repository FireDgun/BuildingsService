import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Card,
  CardContent,
  Grid2 as Grid,
  Typography,
  Box,
  Divider,
  Chip,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  List,
  ListItem,
  ListItemText,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  Build,
  Person,
  CalendarToday,
  ArrowBack,
  Edit,
  Category,
  LocationOn,
  Assignment,
} from '@mui/icons-material';
import { UserRole } from '@buildings-service/shared';
import { serviceRequestsApi, usersApi, buildingsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { PageHeader, StatusChip, LoadingScreen } from '../components/common';

interface StatusHistoryEntry {
  status: string;
  changedBy: string;
  changedAt: string;
  note?: string;
}

interface ServiceRequest {
  _id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  buildingId: string;
  apartmentId?: string;
  requestedBy: string;
  assignedTo?: string;
  location?: string;
  images?: string[];
  statusHistory: StatusHistoryEntry[];
  resolution?: string;
  estimatedCost?: number;
  actualCost?: number;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

interface User {
  _id: string;
  firstName: string;
  lastName: string;
  role: string;
}

interface Building {
  _id: string;
  name: string;
}

const PRIORITY_COLORS: Record<string, 'default' | 'info' | 'warning' | 'error'> = {
  low: 'default',
  medium: 'info',
  high: 'warning',
  urgent: 'error',
};

const MANAGEMENT_STATUSES = ['new', 'in_progress', 'completed', 'rejected', 'on_hold'] as const;
const WORKER_STATUSES = ['in_progress', 'completed'] as const;

export default function ServiceRequestDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [request, setRequest] = useState<ServiceRequest | null>(null);
  const [building, setBuilding] = useState<Building | null>(null);
  const [usersMap, setUsersMap] = useState<Record<string, User>>({});
  const [workers, setWorkers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Status update dialog
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Assign dialog
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedWorker, setSelectedWorker] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);

  const isManagement =
    user?.role === UserRole.MANAGEMENT_COMPANY || user?.role === UserRole.SUPER_ADMIN;
  const isWorker = user?.role === UserRole.MAINTENANCE_WORKER;
  const isCommittee = user?.role === UserRole.COMMITTEE;

  const fetchRequest = useCallback(async () => {
    if (!id) return;
    try {
      setIsLoading(true);
      setError('');
      const { data } = await serviceRequestsApi.getById(id);
      const sr: ServiceRequest = data.data;
      setRequest(sr);

      // Fetch building info
      try {
        const buildingRes = await buildingsApi.getById(sr.buildingId);
        setBuilding(buildingRes.data.data);
      } catch {
        // Non-critical
      }

      // Collect all user IDs for resolution
      const userIds = new Set<string>();
      if (sr.requestedBy) userIds.add(sr.requestedBy);
      if (sr.assignedTo) userIds.add(sr.assignedTo);
      sr.statusHistory?.forEach((entry) => {
        if (entry.changedBy) userIds.add(entry.changedBy);
      });

      if (userIds.size > 0) {
        try {
          const usersRes = await usersApi.getAll({ ids: Array.from(userIds).join(',') });
          const list: User[] = Array.isArray(usersRes.data.data)
            ? usersRes.data.data
            : usersRes.data.data.items || [];
          const map: Record<string, User> = {};
          list.forEach((u) => {
            map[u._id] = u;
          });
          setUsersMap(map);
        } catch {
          // Non-critical
        }
      }
    } catch {
      setError(t('common.error'));
    } finally {
      setIsLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    fetchRequest();
  }, [fetchRequest]);

  // Load maintenance workers for assignment
  useEffect(() => {
    if (!isManagement && !isCommittee) return;
    const loadWorkers = async () => {
      try {
        const { data } = await usersApi.getAll({ role: UserRole.MAINTENANCE_WORKER });
        const list: User[] = Array.isArray(data.data) ? data.data : data.data.items || [];
        setWorkers(list);
      } catch {
        // Non-critical
      }
    };
    loadWorkers();
  }, [isManagement, isCommittee]);

  const getUserName = (userId?: string): string => {
    if (!userId) return '-';
    const u = usersMap[userId];
    return u ? `${u.firstName} ${u.lastName}` : userId;
  };

  const handleStatusUpdate = async () => {
    if (!id || !newStatus) return;
    setIsUpdatingStatus(true);
    try {
      await serviceRequestsApi.updateStatus(id, {
        status: newStatus,
        note: statusNote || undefined,
      });
      setStatusDialogOpen(false);
      setNewStatus('');
      setStatusNote('');
      fetchRequest();
    } catch {
      setError(t('common.error'));
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleAssign = async () => {
    if (!id || !selectedWorker) return;
    setIsAssigning(true);
    try {
      await serviceRequestsApi.assign(id, selectedWorker);
      setAssignDialogOpen(false);
      setSelectedWorker('');
      fetchRequest();
    } catch {
      setError(t('common.error'));
    } finally {
      setIsAssigning(false);
    }
  };

  const openStatusDialog = () => {
    setNewStatus('');
    setStatusNote('');
    setStatusDialogOpen(true);
  };

  const openAssignDialog = () => {
    setSelectedWorker(request?.assignedTo || '');
    setAssignDialogOpen(true);
  };

  const getAvailableStatuses = () => {
    if (isManagement || isCommittee) return MANAGEMENT_STATUSES;
    if (isWorker) return WORKER_STATUSES;
    return [];
  };

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!request) {
    return (
      <Box>
        <Alert severity="error">{error || t('common.error')}</Alert>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate('/service-requests')}
          sx={{ mt: 2 }}
        >
          {t('common.back')}
        </Button>
      </Box>
    );
  }

  return (
    <Box>
      <PageHeader
        title={request.title}
        breadcrumbs={[
          { label: t('serviceRequests.title'), path: '/service-requests' },
          { label: `#${request._id.slice(-6)}` },
        ]}
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Main Details */}
        <Grid size={{ xs: 12, md: 8 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <StatusChip
                  status={request.status}
                  label={t(`serviceRequests.statuses.${request.status}`)}
                  size="medium"
                />
                <Chip
                  label={t(`serviceRequests.priorities.${request.priority}`)}
                  color={PRIORITY_COLORS[request.priority] || 'default'}
                  size="medium"
                />
              </Box>

              <Typography variant="h6" gutterBottom>
                {t('serviceRequests.description')}
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 3, whiteSpace: 'pre-wrap' }}>
                {request.description}
              </Typography>

              <Divider sx={{ my: 2 }} />

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                    <Category fontSize="small" color="action" />
                    <Typography variant="body2" color="text.secondary">
                      {t('serviceRequests.category')}
                    </Typography>
                  </Box>
                  <Typography variant="body1" sx={{ ml: 3.5 }}>
                    {t(`serviceRequests.categories.${request.category}`)}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                    <LocationOn fontSize="small" color="action" />
                    <Typography variant="body2" color="text.secondary">
                      {t('users.building')}
                    </Typography>
                  </Box>
                  <Typography variant="body1" sx={{ ml: 3.5 }}>
                    {building?.name || request.buildingId}
                    {request.apartmentId && ` - ${t('users.apartment')} ${request.apartmentId}`}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                    <Person fontSize="small" color="action" />
                    <Typography variant="body2" color="text.secondary">
                      {t('serviceRequests.requestedBy')}
                    </Typography>
                  </Box>
                  <Typography variant="body1" sx={{ ml: 3.5 }}>
                    {getUserName(request.requestedBy)}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                    <Build fontSize="small" color="action" />
                    <Typography variant="body2" color="text.secondary">
                      {t('serviceRequests.assignedTo')}
                    </Typography>
                  </Box>
                  <Typography variant="body1" sx={{ ml: 3.5 }}>
                    {getUserName(request.assignedTo)}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                    <CalendarToday fontSize="small" color="action" />
                    <Typography variant="body2" color="text.secondary">
                      {t('common.date')}
                    </Typography>
                  </Box>
                  <Typography variant="body1" sx={{ ml: 3.5 }}>
                    {new Date(request.createdAt).toLocaleDateString('he-IL', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Typography>
                </Grid>

                {request.resolution && (
                  <Grid size={{ xs: 12 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                      <Assignment fontSize="small" color="action" />
                      <Typography variant="body2" color="text.secondary">
                        {t('serviceRequests.resolution')}
                      </Typography>
                    </Box>
                    <Typography variant="body1" sx={{ ml: 3.5, whiteSpace: 'pre-wrap' }}>
                      {request.resolution}
                    </Typography>
                  </Grid>
                )}
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Sidebar: Actions + Status History */}
        <Grid size={{ xs: 12, md: 4 }}>
          {/* Actions Card */}
          {(isManagement || isCommittee || isWorker) && (
            <Card sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                  {t('common.actions')}
                </Typography>

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  {(isManagement || isCommittee) && (
                    <Button
                      variant="outlined"
                      startIcon={<Person />}
                      onClick={openAssignDialog}
                      fullWidth
                    >
                      {t('serviceRequests.assignedTo')}
                    </Button>
                  )}

                  <Button
                    variant="contained"
                    startIcon={<Edit />}
                    onClick={openStatusDialog}
                    fullWidth
                  >
                    {t('common.status')}
                  </Button>
                </Box>
              </CardContent>
            </Card>
          )}

          {/* Status History Card */}
          <Card>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                {t('serviceRequests.statusHistory')}
              </Typography>

              {request.statusHistory && request.statusHistory.length > 0 ? (
                <List disablePadding>
                  {[...request.statusHistory]
                    .sort(
                      (a, b) =>
                        new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime()
                    )
                    .map((entry, index) => (
                      <ListItem
                        key={index}
                        disablePadding
                        sx={{
                          display: 'block',
                          py: 1.5,
                          borderBottom:
                            index < request.statusHistory.length - 1
                              ? '1px solid'
                              : 'none',
                          borderColor: 'divider',
                        }}
                      >
                        <ListItemText
                          primary={
                            <Box
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                mb: 0.5,
                              }}
                            >
                              <StatusChip
                                status={entry.status}
                                label={t(`serviceRequests.statuses.${entry.status}`)}
                              />
                              <Typography variant="caption" color="text.secondary">
                                {new Date(entry.changedAt).toLocaleDateString('he-IL', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </Typography>
                            </Box>
                          }
                          secondary={
                            <Box>
                              <Typography variant="caption" color="text.secondary">
                                {getUserName(entry.changedBy)}
                              </Typography>
                              {entry.note && (
                                <Typography
                                  variant="body2"
                                  color="text.secondary"
                                  sx={{ mt: 0.5, fontStyle: 'italic' }}
                                >
                                  {entry.note}
                                </Typography>
                              )}
                            </Box>
                          }
                        />
                      </ListItem>
                    ))}
                </List>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  {t('common.noData')}
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Status Update Dialog */}
      <Dialog
        open={statusDialogOpen}
        onClose={() => setStatusDialogOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>{t('common.status')}</DialogTitle>
        <DialogContent dividers>
          <FormControl fullWidth sx={{ mb: 2, mt: 1 }}>
            <InputLabel>{t('common.status')}</InputLabel>
            <Select
              value={newStatus}
              label={t('common.status')}
              onChange={(e) => setNewStatus(e.target.value)}
            >
              {getAvailableStatuses().map((s) => (
                <MenuItem key={s} value={s}>
                  {t(`serviceRequests.statuses.${s}`)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            fullWidth
            multiline
            rows={3}
            label={
              newStatus === 'completed'
                ? t('serviceRequests.resolution')
                : t('serviceRequests.statusHistory')
            }
            value={statusNote}
            onChange={(e) => setStatusNote(e.target.value)}
            placeholder={
              newStatus === 'completed'
                ? t('serviceRequests.resolution')
                : undefined
            }
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setStatusDialogOpen(false)} disabled={isUpdatingStatus}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="contained"
            onClick={handleStatusUpdate}
            disabled={!newStatus || isUpdatingStatus}
          >
            {isUpdatingStatus ? <CircularProgress size={22} /> : t('common.confirm')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Assign Worker Dialog */}
      <Dialog
        open={assignDialogOpen}
        onClose={() => setAssignDialogOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>{t('serviceRequests.assignedTo')}</DialogTitle>
        <DialogContent dividers>
          <FormControl fullWidth sx={{ mt: 1 }}>
            <InputLabel>{t('serviceRequests.assignedTo')}</InputLabel>
            <Select
              value={selectedWorker}
              label={t('serviceRequests.assignedTo')}
              onChange={(e) => setSelectedWorker(e.target.value)}
            >
              {workers.map((w) => (
                <MenuItem key={w._id} value={w._id}>
                  {w.firstName} {w.lastName}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setAssignDialogOpen(false)} disabled={isAssigning}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="contained"
            onClick={handleAssign}
            disabled={!selectedWorker || isAssigning}
          >
            {isAssigning ? <CircularProgress size={22} /> : t('common.confirm')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
