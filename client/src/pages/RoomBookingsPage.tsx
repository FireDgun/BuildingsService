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
  Grid2 as Grid,
  Paper,
  FormControl,
  InputLabel,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  EventNote,
  Add,
  Check,
  Cancel,
} from '@mui/icons-material';
import { UserRole } from '@buildings-service/shared';
import { roomBookingsApi, roomsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { PageHeader, StatusChip, LoadingScreen, EmptyState, ConfirmDialog } from '../components/common';

interface PopulatedRef {
  _id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  address?: string;
  floor?: number;
}

interface Room {
  _id: string;
  name: string;
  buildingId: string | PopulatedRef;
  bookingFee: number;
  availableHours: {
    start: string;
    end: string;
  };
}

interface Booking {
  _id: string;
  roomId: string | PopulatedRef;
  buildingId: string | PopulatedRef;
  bookedBy: string | PopulatedRef;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  notes?: string;
  approvedBy?: string | PopulatedRef;
  createdAt: string;
}

interface BookingForm {
  roomId: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
}

const STATUS_MAP: Record<string, { color: 'warning' | 'success' | 'error' | 'default'; key: string }> = {
  pending: { color: 'warning', key: 'roomBookings.status.pending' },
  approved: { color: 'success', key: 'roomBookings.status.approved' },
  rejected: { color: 'error', key: 'roomBookings.status.rejected' },
  cancelled: { color: 'default', key: 'roomBookings.status.cancelled' },
};

export default function RoomBookingsPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    title: string;
    message: string;
    action: () => Promise<void>;
    color: 'primary' | 'error' | 'warning';
  }>({
    open: false,
    title: '',
    message: '',
    action: async () => {},
    color: 'primary',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isManagement =
    user?.role === UserRole.MANAGEMENT_COMPANY || user?.role === UserRole.COMMITTEE;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BookingForm>();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [bookingsRes, roomsRes] = await Promise.all([
        roomBookingsApi.getAll(),
        roomsApi.getAll(),
      ]);
      setBookings(bookingsRes.data.data || []);
      setRooms(roomsRes.data.data || []);
    } catch {
      // Error handled silently
    } finally {
      setIsLoading(false);
    }
  };

  const onCreateBooking = async (data: BookingForm) => {
    try {
      setIsSubmitting(true);
      await roomBookingsApi.create({
        roomId: data.roomId,
        title: data.title,
        date: data.date,
        startTime: data.startTime,
        endTime: data.endTime,
      });
      setCreateDialogOpen(false);
      reset();
      loadData();
    } catch {
      // Error handled silently
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApprove = (booking: Booking) => {
    setConfirmDialog({
      open: true,
      title: t('roomBookings.approveDialog.title'),
      message: t('roomBookings.approveDialog.message', { title: booking.title }),
      color: 'primary',
      action: async () => {
        try {
          await roomBookingsApi.approve(booking._id);
          loadData();
        } catch {
          // Error handled silently
        }
      },
    });
  };

  const handleCancel = (booking: Booking) => {
    setConfirmDialog({
      open: true,
      title: t('roomBookings.cancelDialog.title'),
      message: t('roomBookings.cancelDialog.message', { title: booking.title }),
      color: 'error',
      action: async () => {
        try {
          await roomBookingsApi.cancel(booking._id);
          loadData();
        } catch {
          // Error handled silently
        }
      },
    });
  };

  const handleConfirmAction = async () => {
    setIsSubmitting(true);
    await confirmDialog.action();
    setIsSubmitting(false);
    setConfirmDialog((prev) => ({ ...prev, open: false }));
  };

  const getRefId = (ref: string | PopulatedRef): string => {
    return typeof ref === 'object' ? ref._id : ref;
  };

  const getRoomName = (roomId: string | PopulatedRef) => {
    if (typeof roomId === 'object') return roomId.name || roomId._id;
    const room = rooms.find((r) => r._id === roomId);
    return room?.name || roomId;
  };

  const getUserDisplayName = (ref: string | PopulatedRef | undefined): string => {
    if (!ref) return '-';
    if (typeof ref === 'object') return `${ref.firstName || ''} ${ref.lastName || ''}`.trim() || ref._id;
    return ref;
  };

  const canCancel = (booking: Booking) => {
    return (
      getRefId(booking.bookedBy) === user?.userId &&
      (booking.status === 'pending' || booking.status === 'approved')
    );
  };

  const canManage = (booking: Booking) => {
    return isManagement && booking.status === 'pending';
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <Box>
      <PageHeader
        title={t('roomBookings.title')}
        subtitle={t('roomBookings.subtitle')}
        action={{
          label: t('roomBookings.bookRoom'),
          onClick: () => {
            reset({
              roomId: '',
              title: '',
              date: '',
              startTime: '',
              endTime: '',
            });
            setCreateDialogOpen(true);
          },
          icon: <Add />,
        }}
      />

      <Card>
        {bookings.length === 0 ? (
          <EmptyState
            message={t('roomBookings.noBookings')}
            action={{
              label: t('roomBookings.bookRoom'),
              onClick: () => setCreateDialogOpen(true),
            }}
          />
        ) : (
          <TableContainer component={Paper} elevation={0}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>{t('roomBookings.table.room')}</TableCell>
                  <TableCell>{t('roomBookings.table.title')}</TableCell>
                  <TableCell>{t('roomBookings.table.bookedBy')}</TableCell>
                  <TableCell>{t('roomBookings.table.date')}</TableCell>
                  <TableCell>{t('roomBookings.table.time')}</TableCell>
                  <TableCell>{t('roomBookings.table.status')}</TableCell>
                  <TableCell align="right">{t('common.actions')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {bookings.map((booking) => {
                  const statusInfo = STATUS_MAP[booking.status] || {
                    color: 'default' as const,
                    key: booking.status,
                  };

                  return (
                    <TableRow key={booking._id} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <EventNote fontSize="small" color="primary" />
                          <Typography variant="body2" fontWeight={500}>
                            {getRoomName(booking.roomId)}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>{booking.title}</TableCell>
                      <TableCell>{getUserDisplayName(booking.bookedBy)}</TableCell>
                      <TableCell>
                        {new Date(booking.date).toLocaleDateString('he-IL')}
                      </TableCell>
                      <TableCell>
                        {booking.startTime} - {booking.endTime}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={t(statusInfo.key)}
                          color={statusInfo.color}
                          size="small"
                          variant="filled"
                          sx={{ fontWeight: 500 }}
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
                          {canManage(booking) && (
                            <Tooltip title={t('roomBookings.approve')}>
                              <IconButton
                                size="small"
                                color="success"
                                onClick={() => handleApprove(booking)}
                              >
                                <Check fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          {canManage(booking) && (
                            <Tooltip title={t('roomBookings.reject')}>
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => handleCancel(booking)}
                              >
                                <Cancel fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          {canCancel(booking) && !canManage(booking) && (
                            <Tooltip title={t('roomBookings.cancel')}>
                              <IconButton
                                size="small"
                                color="default"
                                onClick={() => handleCancel(booking)}
                              >
                                <Cancel fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Box>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      {/* Create Booking Dialog */}
      <Dialog
        open={createDialogOpen}
        onClose={() => setCreateDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <form onSubmit={handleSubmit(onCreateBooking)}>
          <DialogTitle>{t('roomBookings.createDialog.title')}</DialogTitle>
          <DialogContent>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
              <FormControl fullWidth error={!!errors.roomId}>
                <InputLabel>{t('roomBookings.createDialog.room')}</InputLabel>
                <Select
                  label={t('roomBookings.createDialog.room')}
                  defaultValue=""
                  {...register('roomId', { required: t('common.required') })}
                >
                  {rooms.map((room) => (
                    <MenuItem key={room._id} value={room._id}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                        <span>{room.name}</span>
                        {room.bookingFee > 0 && (
                          <Typography variant="body2" color="text.secondary">
                            {room.bookingFee} {'\u20AA'}
                          </Typography>
                        )}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                fullWidth
                label={t('roomBookings.createDialog.bookingTitle')}
                {...register('title', { required: t('common.required') })}
                error={!!errors.title}
                helperText={errors.title?.message}
              />

              <TextField
                fullWidth
                label={t('roomBookings.createDialog.date')}
                type="date"
                InputLabelProps={{ shrink: true }}
                {...register('date', { required: t('common.required') })}
                error={!!errors.date}
                helperText={errors.date?.message}
              />

              <Grid container spacing={2}>
                <Grid size={{ xs: 6 }}>
                  <TextField
                    fullWidth
                    label={t('roomBookings.createDialog.startTime')}
                    type="time"
                    InputLabelProps={{ shrink: true }}
                    {...register('startTime', { required: t('common.required') })}
                    error={!!errors.startTime}
                    helperText={errors.startTime?.message}
                  />
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <TextField
                    fullWidth
                    label={t('roomBookings.createDialog.endTime')}
                    type="time"
                    InputLabelProps={{ shrink: true }}
                    {...register('endTime', { required: t('common.required') })}
                    error={!!errors.endTime}
                    helperText={errors.endTime?.message}
                  />
                </Grid>
              </Grid>
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setCreateDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="contained" disabled={isSubmitting}>
              {t('roomBookings.bookRoom')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Confirm Action Dialog */}
      <ConfirmDialog
        open={confirmDialog.open}
        title={confirmDialog.title}
        message={confirmDialog.message}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, open: false }))}
        confirmColor={confirmDialog.color}
        isLoading={isSubmitting}
      />
    </Box>
  );
}
