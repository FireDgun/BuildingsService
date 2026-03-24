import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Card,
  CardContent,
  Grid2 as Grid,
  Typography,
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  Chip,
  IconButton,
  LinearProgress,
  FormControl,
  InputLabel,
  Paper,
  Tooltip,
} from '@mui/material';
import {
  FactCheck,
  Add,
  CheckCircle,
  Warning,
  CalendarToday,
  Upload,
} from '@mui/icons-material';
import { approvalsApi, buildingsApi } from '../api';
import { PageHeader, StatusChip, LoadingScreen, EmptyState } from '../components/common';

interface PopulatedRef {
  _id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  address?: string;
}

interface Approval {
  _id: string;
  buildingId: string | PopulatedRef;
  type: string;
  title: string;
  description?: string;
  frequency: string;
  nextDueDate: string;
  lastCompletedDate?: string;
  status: string;
  assignedTo?: string | PopulatedRef;
  documents?: string[];
  reminderDaysBefore: number;
  createdBy: string | PopulatedRef;
  createdAt: string;
}

interface Building {
  _id: string;
  name: string;
}

interface CreateApprovalForm {
  buildingId: string;
  type: string;
  title: string;
  frequency: string;
  nextDueDate: string;
}

interface CompleteApprovalForm {
  completedDate: string;
  notes: string;
}

const FREQUENCY_OPTIONS = [
  { value: 'monthly', labelKey: 'approvals.frequency.monthly' },
  { value: 'quarterly', labelKey: 'approvals.frequency.quarterly' },
  { value: 'semi_annual', labelKey: 'approvals.frequency.semiAnnual' },
  { value: 'annual', labelKey: 'approvals.frequency.annual' },
  { value: 'one_time', labelKey: 'approvals.frequency.oneTime' },
];

const FREQUENCY_COLORS: Record<string, 'primary' | 'secondary' | 'info' | 'warning' | 'success'> = {
  monthly: 'info',
  quarterly: 'primary',
  semi_annual: 'secondary',
  annual: 'warning',
  one_time: 'success',
};

function getDaysRemaining(dueDateStr: string): number {
  const dueDate = new Date(dueDateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  dueDate.setHours(0, 0, 0, 0);
  return Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function getDaysColor(days: number): string {
  if (days < 7) return '#d32f2f';
  if (days < 30) return '#ed6c02';
  return '#2e7d32';
}

function getDaysProgressColor(days: number): 'error' | 'warning' | 'success' {
  if (days < 7) return 'error';
  if (days < 30) return 'warning';
  return 'success';
}

function getDaysProgress(days: number): number {
  if (days <= 0) return 100;
  if (days >= 90) return 5;
  return Math.max(5, 100 - (days / 90) * 100);
}

export default function ApprovalsPage() {
  const { t } = useTranslation();
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [upcomingApprovals, setUpcomingApprovals] = useState<Approval[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [completeDialogOpen, setCompleteDialogOpen] = useState(false);
  const [selectedApproval, setSelectedApproval] = useState<Approval | null>(null);

  const {
    register: registerCreate,
    handleSubmit: handleSubmitCreate,
    reset: resetCreate,
    formState: { errors: createErrors },
  } = useForm<CreateApprovalForm>();

  const {
    register: registerComplete,
    handleSubmit: handleSubmitComplete,
    reset: resetComplete,
    formState: { errors: completeErrors },
  } = useForm<CompleteApprovalForm>();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [approvalsRes, upcomingRes, buildingsRes] = await Promise.all([
        approvalsApi.getAll(),
        approvalsApi.getUpcoming(),
        buildingsApi.getAll(),
      ]);
      setApprovals(approvalsRes.data.data || []);
      setUpcomingApprovals(upcomingRes.data.data || []);
      setBuildings(buildingsRes.data.data || []);
    } catch {
      // Error handled silently
    } finally {
      setIsLoading(false);
    }
  };

  const onCreateApproval = async (data: CreateApprovalForm) => {
    try {
      await approvalsApi.create({ ...data });
      setCreateDialogOpen(false);
      resetCreate();
      loadData();
    } catch {
      // Error handled silently
    }
  };

  const handleOpenComplete = (approval: Approval) => {
    setSelectedApproval(approval);
    resetComplete({
      completedDate: new Date().toISOString().split('T')[0],
      notes: '',
    });
    setCompleteDialogOpen(true);
  };

  const onCompleteApproval = async (data: CompleteApprovalForm) => {
    if (!selectedApproval) return;
    try {
      await approvalsApi.complete(selectedApproval._id, {
        completedAt: data.completedDate,
        notes: data.notes,
      });
      setCompleteDialogOpen(false);
      resetComplete();
      setSelectedApproval(null);
      loadData();
    } catch {
      // Error handled silently
    }
  };

  const getBuildingName = (buildingId: string | PopulatedRef) => {
    if (typeof buildingId === 'object') return buildingId.name || buildingId._id;
    const building = buildings.find((b) => b._id === buildingId);
    return building?.name || buildingId;
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <Box>
      <PageHeader
        title={t('approvals.title')}
        subtitle={t('approvals.subtitle')}
        action={{
          label: t('approvals.addApproval'),
          onClick: () => {
            resetCreate({
              buildingId: '',
              type: '',
              title: '',
              frequency: '',
              nextDueDate: '',
            });
            setCreateDialogOpen(true);
          },
          icon: <Add />,
        }}
      />

      {/* Upcoming Approvals Section */}
      {upcomingApprovals.length > 0 && (
        <Box sx={{ mb: 4 }}>
          <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
            {t('approvals.upcoming')}
          </Typography>
          <Grid container spacing={2}>
            {upcomingApprovals.map((approval) => {
              const daysRemaining = getDaysRemaining(approval.nextDueDate);
              const daysColor = getDaysColor(daysRemaining);
              const progressColor = getDaysProgressColor(daysRemaining);

              return (
                <Grid size={{ xs: 12, sm: 6, md: 4 }} key={approval._id}>
                  <Card
                    sx={{
                      height: '100%',
                      borderLeft: 4,
                      borderColor: daysColor,
                    }}
                  >
                    <CardContent>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                        <Typography variant="subtitle1" fontWeight={600}>
                          {approval.title}
                        </Typography>
                        <Chip
                          label={t(`approvals.frequency.${approval.frequency === 'semi_annual' ? 'semiAnnual' : approval.frequency}`)}
                          color={FREQUENCY_COLORS[approval.frequency] || 'default'}
                          size="small"
                          variant="outlined"
                        />
                      </Box>

                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        {approval.type}
                      </Typography>

                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 2, mb: 1 }}>
                        <CalendarToday fontSize="small" sx={{ color: daysColor }} />
                        <Typography variant="body2">
                          {new Date(approval.nextDueDate).toLocaleDateString('he-IL')}
                        </Typography>
                      </Box>

                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        <Typography
                          variant="h5"
                          fontWeight={700}
                          sx={{ color: daysColor }}
                        >
                          {daysRemaining}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {t('approvals.daysRemaining')}
                        </Typography>
                      </Box>

                      <LinearProgress
                        variant="determinate"
                        value={getDaysProgress(daysRemaining)}
                        color={progressColor}
                        sx={{ borderRadius: 1, height: 6 }}
                      />

                      <Button
                        size="small"
                        startIcon={<CheckCircle />}
                        sx={{ mt: 2 }}
                        onClick={() => handleOpenComplete(approval)}
                      >
                        {t('approvals.markComplete')}
                      </Button>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        </Box>
      )}

      {/* All Approvals Table */}
      <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
        {t('approvals.allApprovals')}
      </Typography>

      <Card>
        {approvals.length === 0 ? (
          <EmptyState
            message={t('approvals.noApprovals')}
            action={{
              label: t('approvals.addApproval'),
              onClick: () => setCreateDialogOpen(true),
            }}
          />
        ) : (
          <TableContainer component={Paper} elevation={0}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>{t('approvals.table.type')}</TableCell>
                  <TableCell>{t('approvals.table.title')}</TableCell>
                  <TableCell>{t('approvals.table.building')}</TableCell>
                  <TableCell>{t('approvals.table.frequency')}</TableCell>
                  <TableCell>{t('approvals.table.nextDueDate')}</TableCell>
                  <TableCell>{t('approvals.table.lastCompleted')}</TableCell>
                  <TableCell>{t('approvals.table.status')}</TableCell>
                  <TableCell align="right">{t('common.actions')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {approvals.map((approval) => {
                  const daysRemaining = getDaysRemaining(approval.nextDueDate);

                  return (
                    <TableRow key={approval._id} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <FactCheck fontSize="small" color="primary" />
                          <Typography variant="body2">{approval.type}</Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={500}>
                          {approval.title}
                        </Typography>
                      </TableCell>
                      <TableCell>{getBuildingName(approval.buildingId)}</TableCell>
                      <TableCell>
                        <Chip
                          label={t(`approvals.frequency.${approval.frequency === 'semi_annual' ? 'semiAnnual' : approval.frequency}`)}
                          color={FREQUENCY_COLORS[approval.frequency] || 'default'}
                          size="small"
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="body2">
                            {new Date(approval.nextDueDate).toLocaleDateString('he-IL')}
                          </Typography>
                          {daysRemaining <= 30 && (
                            <Chip
                              label={`${daysRemaining} ${t('approvals.days')}`}
                              size="small"
                              sx={{
                                bgcolor: `${getDaysColor(daysRemaining)}15`,
                                color: getDaysColor(daysRemaining),
                                fontWeight: 600,
                                fontSize: 11,
                              }}
                            />
                          )}
                        </Box>
                      </TableCell>
                      <TableCell>
                        {approval.lastCompletedDate
                          ? new Date(approval.lastCompletedDate).toLocaleDateString('he-IL')
                          : '-'}
                      </TableCell>
                      <TableCell>
                        <StatusChip
                          status={approval.status}
                          label={t(`approvals.status.${approval.status}`)}
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Tooltip title={t('approvals.markComplete')}>
                          <IconButton
                            size="small"
                            color="success"
                            onClick={() => handleOpenComplete(approval)}
                          >
                            <CheckCircle fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      {/* Create Approval Dialog */}
      <Dialog
        open={createDialogOpen}
        onClose={() => setCreateDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <form onSubmit={handleSubmitCreate(onCreateApproval)}>
          <DialogTitle>{t('approvals.createDialog.title')}</DialogTitle>
          <DialogContent>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
              <FormControl fullWidth error={!!createErrors.buildingId}>
                <InputLabel>{t('approvals.createDialog.building')}</InputLabel>
                <Select
                  label={t('approvals.createDialog.building')}
                  defaultValue=""
                  {...registerCreate('buildingId', { required: t('common.required') })}
                >
                  {buildings.map((building) => (
                    <MenuItem key={building._id} value={building._id}>
                      {building.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                fullWidth
                label={t('approvals.createDialog.type')}
                placeholder={t('approvals.createDialog.typePlaceholder')}
                {...registerCreate('type', { required: t('common.required') })}
                error={!!createErrors.type}
                helperText={createErrors.type?.message}
              />

              <TextField
                fullWidth
                label={t('approvals.createDialog.approvalTitle')}
                {...registerCreate('title', { required: t('common.required') })}
                error={!!createErrors.title}
                helperText={createErrors.title?.message}
              />

              <FormControl fullWidth error={!!createErrors.frequency}>
                <InputLabel>{t('approvals.createDialog.frequency')}</InputLabel>
                <Select
                  label={t('approvals.createDialog.frequency')}
                  defaultValue=""
                  {...registerCreate('frequency', { required: t('common.required') })}
                >
                  {FREQUENCY_OPTIONS.map((opt) => (
                    <MenuItem key={opt.value} value={opt.value}>
                      {t(opt.labelKey)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                fullWidth
                label={t('approvals.createDialog.nextDueDate')}
                type="date"
                InputLabelProps={{ shrink: true }}
                {...registerCreate('nextDueDate', { required: t('common.required') })}
                error={!!createErrors.nextDueDate}
                helperText={createErrors.nextDueDate?.message}
              />
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setCreateDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="contained">
              {t('common.create')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Complete Approval Dialog */}
      <Dialog
        open={completeDialogOpen}
        onClose={() => setCompleteDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <form onSubmit={handleSubmitComplete(onCompleteApproval)}>
          <DialogTitle>{t('approvals.completeDialog.title')}</DialogTitle>
          <DialogContent>
            {selectedApproval && (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
                <Box sx={{ bgcolor: 'action.hover', borderRadius: 2, p: 2 }}>
                  <Typography variant="subtitle2" fontWeight={600}>
                    {selectedApproval.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {selectedApproval.type} - {getBuildingName(selectedApproval.buildingId)}
                  </Typography>
                </Box>

                <TextField
                  fullWidth
                  label={t('approvals.completeDialog.completedDate')}
                  type="date"
                  InputLabelProps={{ shrink: true }}
                  {...registerComplete('completedDate', { required: t('common.required') })}
                  error={!!completeErrors.completedDate}
                  helperText={completeErrors.completedDate?.message}
                />

                <TextField
                  fullWidth
                  label={t('approvals.completeDialog.notes')}
                  multiline
                  rows={3}
                  placeholder={t('approvals.completeDialog.notesPlaceholder')}
                  {...registerComplete('notes')}
                />
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setCompleteDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="contained" color="success" startIcon={<CheckCircle />}>
              {t('approvals.markComplete')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
