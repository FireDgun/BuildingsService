import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm, Controller, useFieldArray } from 'react-hook-form';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  LinearProgress,
  Radio,
  RadioGroup,
  FormControlLabel,
  Grid2 as Grid,
  TextField,
  IconButton,
  Alert,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import {
  HowToVote,
  Add,
  CheckCircle,
  Poll,
  Delete,
} from '@mui/icons-material';
import {
  UserRole,
  VotingSessionStatus,
  type IVotingSession,
  type IVotingOption,
} from '@buildings-service/shared';
import { votingApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { PageHeader, LoadingScreen, EmptyState, StatusChip } from '../components/common';

interface PopulatedRef {
  _id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  address?: string;
  email?: string;
}

interface VotingResult {
  option: string;
  label: string;
  count: number;
  percentage: number;
}

interface SessionWithResults extends Omit<IVotingSession, 'buildingId' | 'createdBy' | 'eligibleVoters'> {
  buildingId: string | PopulatedRef;
  createdBy: string | PopulatedRef;
  eligibleVoters: (string | PopulatedRef)[];
  results?: VotingResult[];
  hasVoted?: boolean;
}

interface VoteForm {
  title: string;
  description: string;
  options: { label: string }[];
  startDate: string;
  endDate: string;
}

export default function VotingPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [sessions, setSessions] = useState<SessionWithResults[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [votingInProgress, setVotingInProgress] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const isCommitteeOrManagement =
    user?.role === UserRole.COMMITTEE ||
    user?.role === UserRole.MANAGEMENT_COMPANY ||
    user?.role === UserRole.SUPER_ADMIN;

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<VoteForm>({
    defaultValues: {
      title: '',
      description: '',
      options: [{ label: '' }, { label: '' }],
      startDate: '',
      endDate: '',
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'options',
  });

  const fetchSessions = async () => {
    try {
      setIsLoading(true);
      const params: Record<string, unknown> = {};
      if (statusFilter !== 'all') {
        params.status = statusFilter;
      }
      const { data } = await votingApi.getAll(params);
      const sessionsData: IVotingSession[] = data.data || [];

      const sessionsWithResults: SessionWithResults[] = await Promise.all(
        sessionsData.map(async (session): Promise<SessionWithResults> => {
          if (session.status === VotingSessionStatus.CLOSED) {
            try {
              const { data: resultsData } = await votingApi.getResults(session._id);
              return { ...session, results: resultsData.data };
            } catch {
              return { ...session };
            }
          }
          return { ...session };
        })
      );

      setSessions(sessionsWithResults);
    } catch {
      setError(t('common.error'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, [statusFilter]);

  const handleCreateVote = async (formData: VoteForm) => {
    setIsSubmitting(true);
    setError('');
    try {
      await votingApi.create({
        title: formData.title,
        description: formData.description,
        options: formData.options.filter((o) => o.label.trim()).map((o) => ({ label: o.label.trim() })),
        startDate: formData.startDate,
        endDate: formData.endDate,
      });
      setDialogOpen(false);
      reset();
      setSuccessMsg(t('common.success'));
      await fetchSessions();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch {
      setError(t('common.error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVote = async (sessionId: string) => {
    const selected = selectedOptions[sessionId];
    if (!selected) return;

    setVotingInProgress(sessionId);
    try {
      await votingApi.vote(sessionId, selected);
      setSuccessMsg(t('voting.voted'));
      await fetchSessions();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch {
      setError(t('common.error'));
    } finally {
      setVotingInProgress(null);
    }
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('he-IL', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getStatusLabel = (status: VotingSessionStatus): string => {
    return t(`voting.statuses.${status}`);
  };

  const filteredSessions = sessions;

  if (isLoading) return <LoadingScreen />;

  return (
    <Box>
      <PageHeader
        title={t('voting.title')}
        subtitle={t('committee.title')}
        action={
          isCommitteeOrManagement
            ? {
                label: t('voting.createVote'),
                onClick: () => setDialogOpen(true),
                icon: <Add />,
              }
            : undefined
        }
      />

      {successMsg && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccessMsg('')}>
          {successMsg}
        </Alert>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Status Filter */}
      <Box sx={{ mb: 3, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        {['all', VotingSessionStatus.DRAFT, VotingSessionStatus.ACTIVE, VotingSessionStatus.CLOSED].map(
          (status) => (
            <Chip
              key={status}
              label={status === 'all' ? t('common.all') : getStatusLabel(status as VotingSessionStatus)}
              onClick={() => setStatusFilter(status)}
              variant={statusFilter === status ? 'filled' : 'outlined'}
              color={statusFilter === status ? 'primary' : 'default'}
            />
          )
        )}
      </Box>

      {filteredSessions.length === 0 ? (
        <EmptyState
          message={t('common.noData')}
          action={
            isCommitteeOrManagement
              ? { label: t('voting.createVote'), onClick: () => setDialogOpen(true) }
              : undefined
          }
        />
      ) : (
        <Grid container spacing={3}>
          {filteredSessions.map((session) => (
            <Grid size={{ xs: 12, md: 6 }} key={session._id}>
              <Card
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'box-shadow 0.2s',
                  '&:hover': { boxShadow: 4 },
                }}
              >
                <CardContent sx={{ p: 3, flex: 1, display: 'flex', flexDirection: 'column' }}>
                  {/* Header */}
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="h6" fontWeight={700} gutterBottom>
                        {session.title}
                      </Typography>
                      {session.description && (
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                          {session.description}
                        </Typography>
                      )}
                    </Box>
                    <StatusChip
                      status={session.status}
                      label={getStatusLabel(session.status)}
                    />
                  </Box>

                  {/* Date range & voter info */}
                  <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap' }}>
                    <Typography variant="caption" color="text.secondary">
                      {formatDate(session.startDate)} - {formatDate(session.endDate)}
                    </Typography>
                    <Chip
                      icon={<HowToVote sx={{ fontSize: 16 }} />}
                      label={`${session.voterCount} / ${session.eligibleVoters.length}`}
                      size="small"
                      variant="outlined"
                    />
                  </Box>

                  {/* Active session: voting options */}
                  {session.status === VotingSessionStatus.ACTIVE && (
                    <Box sx={{ flex: 1 }}>
                      <RadioGroup
                        value={selectedOptions[session._id] || ''}
                        onChange={(e) =>
                          setSelectedOptions((prev) => ({
                            ...prev,
                            [session._id]: e.target.value,
                          }))
                        }
                      >
                        {session.options.map((option: IVotingOption) => (
                          <FormControlLabel
                            key={option._id || option.label}
                            value={option._id || option.label}
                            control={<Radio size="small" />}
                            label={
                              <Box>
                                <Typography variant="body2">{option.label}</Typography>
                                {option.description && (
                                  <Typography variant="caption" color="text.secondary">
                                    {option.description}
                                  </Typography>
                                )}
                              </Box>
                            }
                            sx={{
                              mb: 0.5,
                              borderRadius: 1,
                              px: 1,
                              '&:hover': { bgcolor: 'action.hover' },
                            }}
                          />
                        ))}
                      </RadioGroup>

                      <Button
                        variant="contained"
                        startIcon={
                          votingInProgress === session._id ? (
                            <CircularProgress size={18} />
                          ) : (
                            <HowToVote />
                          )
                        }
                        onClick={() => handleVote(session._id)}
                        disabled={
                          !selectedOptions[session._id] ||
                          votingInProgress === session._id
                        }
                        fullWidth
                        sx={{ mt: 2, borderRadius: 2 }}
                      >
                        {t('voting.vote')}
                      </Button>
                    </Box>
                  )}

                  {/* Closed session: results */}
                  {session.status === VotingSessionStatus.CLOSED && session.results && (
                    <Box sx={{ flex: 1 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                        <Poll fontSize="small" color="primary" />
                        <Typography variant="subtitle2" fontWeight={600}>
                          {t('voting.results')}
                        </Typography>
                      </Box>

                      {session.results.map((result, idx) => (
                        <Box key={idx} sx={{ mb: 2 }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                            <Typography variant="body2" fontWeight={500}>
                              {result.label}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {result.count} ({result.percentage.toFixed(1)}%)
                            </Typography>
                          </Box>
                          <LinearProgress
                            variant="determinate"
                            value={result.percentage}
                            sx={{
                              height: 10,
                              borderRadius: 5,
                              bgcolor: 'grey.200',
                              '& .MuiLinearProgress-bar': {
                                borderRadius: 5,
                              },
                            }}
                          />
                        </Box>
                      ))}
                    </Box>
                  )}

                  {/* Draft session info */}
                  {session.status === VotingSessionStatus.DRAFT && (
                    <Box
                      sx={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        py: 2,
                      }}
                    >
                      <Typography variant="body2" color="text.secondary">
                        {session.options.length} {t('voting.options')}
                      </Typography>
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Create Vote Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
          reset();
        }}
        maxWidth="sm"
        fullWidth
      >
        <form onSubmit={handleSubmit(handleCreateVote)}>
          <DialogTitle>{t('voting.createVote')}</DialogTitle>
          <DialogContent>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
              <TextField
                fullWidth
                label={t('serviceRequests.requestTitle')}
                {...register('title', { required: t('common.required') })}
                error={!!errors.title}
                helperText={errors.title?.message}
              />

              <TextField
                fullWidth
                label={t('serviceRequests.description')}
                multiline
                rows={3}
                {...register('description')}
              />

              {/* Dynamic options */}
              <Typography variant="subtitle2" fontWeight={600}>
                {t('voting.options')}
              </Typography>

              {fields.map((field, index) => (
                <Box key={field.id} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                  <TextField
                    fullWidth
                    label={`${t('voting.options')} ${index + 1}`}
                    size="small"
                    {...register(`options.${index}.label`, {
                      required: index < 2 ? t('common.required') : false,
                    })}
                    error={!!errors.options?.[index]?.label}
                    helperText={errors.options?.[index]?.label?.message}
                  />
                  {fields.length > 2 && (
                    <IconButton
                      size="small"
                      onClick={() => remove(index)}
                      color="error"
                    >
                      <Delete fontSize="small" />
                    </IconButton>
                  )}
                </Box>
              ))}

              <Button
                variant="outlined"
                size="small"
                startIcon={<Add />}
                onClick={() => append({ label: '' })}
                sx={{ alignSelf: 'flex-start' }}
              >
                {t('common.add')}
              </Button>

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label={t('voting.startDate')}
                    type="date"
                    {...register('startDate', { required: t('common.required') })}
                    error={!!errors.startDate}
                    helperText={errors.startDate?.message}
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label={t('voting.endDate')}
                    type="date"
                    {...register('endDate', { required: t('common.required') })}
                    error={!!errors.endDate}
                    helperText={errors.endDate?.message}
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                </Grid>
              </Grid>
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button
              onClick={() => {
                setDialogOpen(false);
                reset();
              }}
              disabled={isSubmitting}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={isSubmitting}
              startIcon={isSubmitting ? <CircularProgress size={18} /> : <CheckCircle />}
            >
              {t('common.create')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
