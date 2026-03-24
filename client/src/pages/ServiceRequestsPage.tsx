import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useForm, Controller } from 'react-hook-form';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Box,
  Grid2 as Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  InputAdornment,
  Typography,
  TablePagination,
  Alert,
  CircularProgress,
} from '@mui/material';
import { Visibility, Add, Search, FilterList } from '@mui/icons-material';
import { UserRole } from '@buildings-service/shared';
import { serviceRequestsApi, buildingsApi, usersApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { PageHeader, StatusChip, EmptyState, LoadingScreen } from '../components/common';

interface PopulatedRef {
  _id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  address?: string;
}

interface ServiceRequest {
  _id: string;
  title: string;
  category: string;
  buildingId: string | PopulatedRef;
  priority: string;
  status: string;
  requestedBy: string | PopulatedRef;
  assignedTo?: string | PopulatedRef;
  createdAt: string;
}

interface Building {
  _id: string;
  name: string;
}

interface User {
  _id: string;
  firstName: string;
  lastName: string;
}

interface CreateRequestForm {
  buildingId: string;
  title: string;
  description: string;
  category: string;
  priority: string;
}

const PRIORITY_COLORS: Record<string, 'default' | 'info' | 'warning' | 'error'> = {
  low: 'default',
  medium: 'info',
  high: 'warning',
  urgent: 'error',
};

const CATEGORIES = [
  'plumbing',
  'electrical',
  'elevator',
  'cleaning',
  'security',
  'gardening',
  'general',
  'other',
] as const;

const PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;

const STATUSES = ['new', 'in_progress', 'completed', 'rejected', 'on_hold'] as const;

export default function ServiceRequestsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [usersMap, setUsersMap] = useState<Record<string, User>>({});
  const [buildingsMap, setBuildingsMap] = useState<Record<string, Building>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [totalCount, setTotalCount] = useState(0);

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Dialog
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const isResident = user?.role === UserRole.RESIDENT;

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateRequestForm>({
    defaultValues: {
      buildingId: isResident ? user?.buildingId || '' : '',
      title: '',
      description: '',
      category: '',
      priority: 'medium',
    },
  });

  const fetchRequests = useCallback(async () => {
    try {
      setIsLoading(true);
      setError('');
      const params: Record<string, unknown> = {
        page: page + 1,
        limit: rowsPerPage,
      };
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;
      if (searchQuery) params.search = searchQuery;

      const { data } = await serviceRequestsApi.getAll(params);
      const result = data.data;
      setRequests(Array.isArray(result) ? result : result.items || []);
      setTotalCount(
        typeof result.total === 'number' ? result.total : Array.isArray(result) ? result.length : 0
      );
    } catch {
      setError(t('common.error'));
    } finally {
      setIsLoading(false);
    }
  }, [page, rowsPerPage, statusFilter, priorityFilter, searchQuery, t]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  useEffect(() => {
    const loadBuildings = async () => {
      try {
        const { data } = await buildingsApi.getAll();
        const list: Building[] = Array.isArray(data.data) ? data.data : data.data.items || [];
        setBuildings(list);
        const map: Record<string, Building> = {};
        list.forEach((b) => {
          map[b._id] = b;
        });
        setBuildingsMap(map);
      } catch {
        // Buildings load failure is non-critical
      }
    };
    loadBuildings();
  }, []);

  useEffect(() => {
    const userIds = new Set<string>();
    requests.forEach((r) => {
      const reqById = typeof r.requestedBy === 'object' ? r.requestedBy?._id : r.requestedBy;
      const assignId = typeof r.assignedTo === 'object' ? r.assignedTo?._id : r.assignedTo;
      if (reqById) userIds.add(reqById);
      if (assignId) userIds.add(assignId);
    });

    const idsToFetch = Array.from(userIds).filter((id) => !usersMap[id]);
    if (idsToFetch.length === 0) return;

    const fetchUsers = async () => {
      try {
        const { data } = await usersApi.getAll({ ids: idsToFetch.join(',') });
        const list: User[] = Array.isArray(data.data) ? data.data : data.data.items || [];
        const map: Record<string, User> = { ...usersMap };
        list.forEach((u) => {
          map[u._id] = u;
        });
        setUsersMap(map);
      } catch {
        // Non-critical
      }
    };
    fetchUsers();
  }, [requests]); // eslint-disable-line react-hooks/exhaustive-deps

  const getUserName = (userRef?: string | PopulatedRef): string => {
    if (!userRef) return '-';
    // If populated object from server
    if (typeof userRef === 'object' && userRef._id) {
      return `${userRef.firstName || ''} ${userRef.lastName || ''}`.trim() || userRef._id;
    }
    // If string ID, try lookup from map
    const u = usersMap[userRef as string];
    return u ? `${u.firstName} ${u.lastName}` : (userRef as string);
  };

  const getBuildingName = (buildingRef: string | PopulatedRef): string => {
    if (!buildingRef) return '-';
    // If populated object from server
    if (typeof buildingRef === 'object' && buildingRef._id) {
      return buildingRef.name || buildingRef._id;
    }
    const b = buildingsMap[buildingRef as string];
    return b ? b.name : (buildingRef as string);
  };

  const handleOpenDialog = () => {
    reset({
      buildingId: isResident ? user?.buildingId || '' : '',
      title: '',
      description: '',
      category: '',
      priority: 'medium',
    });
    setSubmitError('');
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSubmitError('');
  };

  const onSubmitRequest = async (formData: CreateRequestForm) => {
    setIsSubmitting(true);
    setSubmitError('');
    try {
      await serviceRequestsApi.create({
        buildingId: isResident ? user?.buildingId : formData.buildingId,
        title: formData.title,
        description: formData.description,
        category: formData.category,
        priority: formData.priority,
      });
      handleCloseDialog();
      fetchRequests();
    } catch (err: any) {
      setSubmitError(err.response?.data?.message || t('common.error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRowClick = (id: string) => {
    navigate(`/service-requests/${id}`);
  };

  const handlePageChange = (_: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleRowsPerPageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(e.target.value, 10));
    setPage(0);
  };

  if (isLoading && requests.length === 0) {
    return <LoadingScreen />;
  }

  return (
    <Box>
      <PageHeader
        title={t('serviceRequests.title')}
        action={{
          label: t('serviceRequests.addRequest'),
          onClick: handleOpenDialog,
          icon: <Add />,
        }}
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Filters */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              fullWidth
              size="small"
              placeholder={t('common.search')}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(0);
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search fontSize="small" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <FormControl fullWidth size="small">
              <InputLabel>{t('common.status')}</InputLabel>
              <Select
                value={statusFilter}
                label={t('common.status')}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(0);
                }}
              >
                <MenuItem value="">{t('common.all')}</MenuItem>
                {STATUSES.map((s) => (
                  <MenuItem key={s} value={s}>
                    {t(`serviceRequests.statuses.${s}`)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <FormControl fullWidth size="small">
              <InputLabel>{t('serviceRequests.priority')}</InputLabel>
              <Select
                value={priorityFilter}
                label={t('serviceRequests.priority')}
                onChange={(e) => {
                  setPriorityFilter(e.target.value);
                  setPage(0);
                }}
              >
                <MenuItem value="">{t('common.all')}</MenuItem>
                {PRIORITIES.map((p) => (
                  <MenuItem key={p} value={p}>
                    {t(`serviceRequests.priorities.${p}`)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 2 }}>
            <Button
              fullWidth
              variant="outlined"
              startIcon={<FilterList />}
              onClick={() => {
                setStatusFilter('');
                setPriorityFilter('');
                setSearchQuery('');
                setPage(0);
              }}
            >
              {t('common.reset')}
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Table */}
      {requests.length === 0 && !isLoading ? (
        <EmptyState
          message={t('common.noData')}
          action={{
            label: t('serviceRequests.addRequest'),
            onClick: handleOpenDialog,
          }}
        />
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>{t('serviceRequests.requestTitle')}</TableCell>
                <TableCell>{t('serviceRequests.category')}</TableCell>
                {!isResident && <TableCell>{t('users.building')}</TableCell>}
                <TableCell>{t('serviceRequests.priority')}</TableCell>
                <TableCell>{t('common.status')}</TableCell>
                <TableCell>{t('serviceRequests.requestedBy')}</TableCell>
                <TableCell>{t('serviceRequests.assignedTo')}</TableCell>
                <TableCell>{t('common.date')}</TableCell>
                <TableCell>{t('common.actions')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {requests.map((request) => (
                <TableRow
                  key={request._id}
                  hover
                  sx={{ cursor: 'pointer' }}
                  onClick={() => handleRowClick(request._id)}
                >
                  <TableCell>
                    <Typography variant="body2" fontWeight={500}>
                      {request.title}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {t(`serviceRequests.categories.${request.category}`)}
                  </TableCell>
                  {!isResident && (
                    <TableCell>{getBuildingName(request.buildingId)}</TableCell>
                  )}
                  <TableCell>
                    <Chip
                      label={t(`serviceRequests.priorities.${request.priority}`)}
                      color={PRIORITY_COLORS[request.priority] || 'default'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <StatusChip
                      status={request.status}
                      label={t(`serviceRequests.statuses.${request.status}`)}
                    />
                  </TableCell>
                  <TableCell>{getUserName(request.requestedBy)}</TableCell>
                  <TableCell>{getUserName(request.assignedTo)}</TableCell>
                  <TableCell>
                    {new Date(request.createdAt).toLocaleDateString('he-IL')}
                  </TableCell>
                  <TableCell>
                    <IconButton
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRowClick(request._id);
                      }}
                    >
                      <Visibility fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePagination
            component="div"
            count={totalCount}
            page={page}
            onPageChange={handlePageChange}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={handleRowsPerPageChange}
            rowsPerPageOptions={[5, 10, 25, 50]}
            labelRowsPerPage={t('common.rowsPerPage')}
            labelDisplayedRows={({ from, to, count }) =>
              `${from}-${to} ${t('common.of')} ${count !== -1 ? count : `${t('common.total')} ${to}`}`
            }
          />
        </TableContainer>
      )}

      {/* New Request Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit(onSubmitRequest)}>
          <DialogTitle>{t('serviceRequests.addRequest')}</DialogTitle>
          <DialogContent dividers>
            {submitError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {submitError}
              </Alert>
            )}

            <Grid container spacing={2} sx={{ mt: 0 }}>
              {!isResident && (
                <Grid size={{ xs: 12 }}>
                  <Controller
                    name="buildingId"
                    control={control}
                    rules={{ required: t('common.required') }}
                    render={({ field }) => (
                      <FormControl fullWidth error={!!errors.buildingId}>
                        <InputLabel>{t('users.building')}</InputLabel>
                        <Select {...field} label={t('users.building')}>
                          {buildings.map((b) => (
                            <MenuItem key={b._id} value={b._id}>
                              {b.name}
                            </MenuItem>
                          ))}
                        </Select>
                        {errors.buildingId && (
                          <Typography variant="caption" color="error" sx={{ mt: 0.5, ml: 1.5 }}>
                            {errors.buildingId.message}
                          </Typography>
                        )}
                      </FormControl>
                    )}
                  />
                </Grid>
              )}

              <Grid size={{ xs: 12 }}>
                <Controller
                  name="title"
                  control={control}
                  rules={{ required: t('common.required') }}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      fullWidth
                      label={t('serviceRequests.requestTitle')}
                      error={!!errors.title}
                      helperText={errors.title?.message}
                    />
                  )}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <Controller
                  name="description"
                  control={control}
                  rules={{ required: t('common.required') }}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      fullWidth
                      multiline
                      rows={4}
                      label={t('serviceRequests.description')}
                      error={!!errors.description}
                      helperText={errors.description?.message}
                    />
                  )}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <Controller
                  name="category"
                  control={control}
                  rules={{ required: t('common.required') }}
                  render={({ field }) => (
                    <FormControl fullWidth error={!!errors.category}>
                      <InputLabel>{t('serviceRequests.category')}</InputLabel>
                      <Select {...field} label={t('serviceRequests.category')}>
                        {CATEGORIES.map((c) => (
                          <MenuItem key={c} value={c}>
                            {t(`serviceRequests.categories.${c}`)}
                          </MenuItem>
                        ))}
                      </Select>
                      {errors.category && (
                        <Typography variant="caption" color="error" sx={{ mt: 0.5, ml: 1.5 }}>
                          {errors.category.message}
                        </Typography>
                      )}
                    </FormControl>
                  )}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <Controller
                  name="priority"
                  control={control}
                  rules={{ required: t('common.required') }}
                  render={({ field }) => (
                    <FormControl fullWidth error={!!errors.priority}>
                      <InputLabel>{t('serviceRequests.priority')}</InputLabel>
                      <Select {...field} label={t('serviceRequests.priority')}>
                        {PRIORITIES.map((p) => (
                          <MenuItem key={p} value={p}>
                            {t(`serviceRequests.priorities.${p}`)}
                          </MenuItem>
                        ))}
                      </Select>
                      {errors.priority && (
                        <Typography variant="caption" color="error" sx={{ mt: 0.5, ml: 1.5 }}>
                          {errors.priority.message}
                        </Typography>
                      )}
                    </FormControl>
                  )}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <Button variant="outlined" component="label" fullWidth>
                  {t('serviceRequests.images')}
                  <input type="file" hidden multiple accept="image/*" />
                </Button>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={handleCloseDialog} disabled={isSubmitting}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="contained" disabled={isSubmitting}>
              {isSubmitting ? <CircularProgress size={22} /> : t('common.submit')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
