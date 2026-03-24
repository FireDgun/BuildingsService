import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm, Controller } from 'react-hook-form';
import {
  Grid2 as Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Chip,
  IconButton,
  Avatar,
  List,
  ListItem,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  FormControlLabel,
  FormGroup,
} from '@mui/material';
import {
  MeetingRoom,
  Add,
  Edit,
  People,
  Schedule,
  AttachMoney,
} from '@mui/icons-material';
import { UserRole } from '@buildings-service/shared';
import { roomsApi, buildingsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { PageHeader, LoadingScreen, EmptyState } from '../components/common';

interface PopulatedRef {
  _id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  address?: string;
}

interface Room {
  _id: string;
  buildingId: string | PopulatedRef;
  name: string;
  description?: string;
  capacity?: number;
  floor?: number;
  amenities?: string[];
  bookingFee: number;
  maxBookingHours: number;
  availableHours: {
    start: string;
    end: string;
  };
  availableDays: number[];
  requiresApproval: boolean;
  isActive: boolean;
}

interface Building {
  _id: string;
  name: string;
}

interface RoomForm {
  buildingId: string;
  name: string;
  description: string;
  capacity: number;
  bookingFee: number;
  maxBookingHours: number;
  availableHoursStart: string;
  availableHoursEnd: string;
  availableDays: number[];
}

const DAY_NAMES = [
  'rooms.days.sun',
  'rooms.days.mon',
  'rooms.days.tue',
  'rooms.days.wed',
  'rooms.days.thu',
  'rooms.days.fri',
  'rooms.days.sat',
];

export default function RoomsPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [selectedDays, setSelectedDays] = useState<number[]>([0, 1, 2, 3, 4]);

  const isManagement =
    user?.role === UserRole.MANAGEMENT_COMPANY || user?.role === UserRole.COMMITTEE;

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors },
  } = useForm<RoomForm>();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [roomsRes, buildingsRes] = await Promise.all([
        roomsApi.getAll(),
        buildingsApi.getAll(),
      ]);
      setRooms(roomsRes.data.data || []);
      setBuildings(buildingsRes.data.data || []);
    } catch {
      // Error handled silently
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingRoom(null);
    reset({
      buildingId: '',
      name: '',
      description: '',
      capacity: 10,
      bookingFee: 0,
      maxBookingHours: 4,
      availableHoursStart: '08:00',
      availableHoursEnd: '22:00',
      availableDays: [0, 1, 2, 3, 4],
    });
    setSelectedDays([0, 1, 2, 3, 4]);
    setDialogOpen(true);
  };

  const handleOpenEdit = (room: Room) => {
    setEditingRoom(room);
    reset({
      buildingId: getRefId(room.buildingId),
      name: room.name,
      description: room.description || '',
      capacity: room.capacity || 10,
      bookingFee: room.bookingFee,
      maxBookingHours: room.maxBookingHours,
      availableHoursStart: room.availableHours.start,
      availableHoursEnd: room.availableHours.end,
      availableDays: room.availableDays,
    });
    setSelectedDays(room.availableDays);
    setDialogOpen(true);
  };

  const handleDayToggle = (day: number) => {
    setSelectedDays((prev) => {
      const newDays = prev.includes(day)
        ? prev.filter((d) => d !== day)
        : [...prev, day].sort();
      setValue('availableDays', newDays);
      return newDays;
    });
  };

  const onSubmit = async (data: RoomForm) => {
    try {
      const payload = {
        buildingId: data.buildingId,
        name: data.name,
        description: data.description,
        capacity: Number(data.capacity),
        bookingFee: Number(data.bookingFee),
        maxBookingHours: Number(data.maxBookingHours),
        availableHours: {
          start: data.availableHoursStart,
          end: data.availableHoursEnd,
        },
        availableDays: selectedDays,
      };

      if (editingRoom) {
        await roomsApi.update(editingRoom._id, payload);
      } else {
        await roomsApi.create(payload);
      }

      setDialogOpen(false);
      reset();
      loadData();
    } catch {
      // Error handled silently
    }
  };

  const getRefId = (ref: string | PopulatedRef): string => {
    return typeof ref === 'object' ? ref._id : ref;
  };

  const getBuildingName = (buildingId: string | PopulatedRef) => {
    if (typeof buildingId === 'object') return buildingId.name || buildingId._id;
    const building = buildings.find((b) => b._id === buildingId);
    return building?.name || buildingId;
  };

  const getDayNames = (days: number[]) => {
    return days.map((d) => t(DAY_NAMES[d])).join(', ');
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <Box>
      <PageHeader
        title={t('rooms.title')}
        subtitle={t('rooms.subtitle')}
        action={
          isManagement
            ? {
                label: t('rooms.addRoom'),
                onClick: handleOpenCreate,
                icon: <Add />,
              }
            : undefined
        }
      />

      {rooms.length === 0 ? (
        <EmptyState
          message={t('rooms.noRooms')}
          action={
            isManagement
              ? { label: t('rooms.addRoom'), onClick: handleOpenCreate }
              : undefined
          }
        />
      ) : (
        <Grid container spacing={3}>
          {rooms.map((room) => (
            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={room._id}>
              <Card
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'box-shadow 0.2s',
                  '&:hover': { boxShadow: '0 4px 20px rgba(0,0,0,0.1)' },
                }}
              >
                <CardContent sx={{ flexGrow: 1, p: 3 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Avatar sx={{ bgcolor: 'primary.light', width: 44, height: 44 }}>
                        <MeetingRoom />
                      </Avatar>
                      <Box>
                        <Typography variant="h6" fontWeight={600}>
                          {room.name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {getBuildingName(room.buildingId)}
                        </Typography>
                      </Box>
                    </Box>
                    {isManagement && (
                      <IconButton size="small" onClick={() => handleOpenEdit(room)}>
                        <Edit fontSize="small" />
                      </IconButton>
                    )}
                  </Box>

                  {room.description && (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {room.description}
                    </Typography>
                  )}

                  <List dense disablePadding>
                    <ListItem disableGutters sx={{ py: 0.5 }}>
                      <People fontSize="small" color="action" sx={{ mr: 1 }} />
                      <Typography variant="body2">
                        {t('rooms.capacity')}: {room.capacity || '-'}
                      </Typography>
                    </ListItem>
                    <ListItem disableGutters sx={{ py: 0.5 }}>
                      <AttachMoney fontSize="small" color="action" sx={{ mr: 1 }} />
                      <Typography variant="body2">
                        {t('rooms.bookingFee')}: {room.bookingFee > 0 ? `${room.bookingFee} \u20AA` : t('rooms.free')}
                      </Typography>
                    </ListItem>
                    <ListItem disableGutters sx={{ py: 0.5 }}>
                      <Schedule fontSize="small" color="action" sx={{ mr: 1 }} />
                      <Typography variant="body2">
                        {room.availableHours.start} - {room.availableHours.end}
                      </Typography>
                    </ListItem>
                  </List>

                  <Box sx={{ mt: 2, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {room.availableDays.map((day) => (
                      <Chip
                        key={day}
                        label={t(DAY_NAMES[day])}
                        size="small"
                        variant="outlined"
                        color="primary"
                      />
                    ))}
                  </Box>
                </CardContent>

                <Box sx={{ p: 2, pt: 0 }}>
                  <Button
                    fullWidth
                    variant="contained"
                    href="/room-bookings"
                    sx={{ borderRadius: 2 }}
                  >
                    {t('rooms.book')}
                  </Button>
                </Box>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Add/Edit Room Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogTitle>
            {editingRoom ? t('rooms.editRoom') : t('rooms.addRoom')}
          </DialogTitle>
          <DialogContent>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
              <FormControl fullWidth error={!!errors.buildingId}>
                <InputLabel>{t('rooms.form.building')}</InputLabel>
                <Select
                  label={t('rooms.form.building')}
                  defaultValue={editingRoom ? getRefId(editingRoom.buildingId) : ''}
                  {...register('buildingId', { required: t('common.required') })}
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
                label={t('rooms.form.name')}
                {...register('name', { required: t('common.required') })}
                error={!!errors.name}
                helperText={errors.name?.message}
              />

              <TextField
                fullWidth
                label={t('rooms.form.description')}
                multiline
                rows={2}
                {...register('description')}
              />

              <Grid container spacing={2}>
                <Grid size={{ xs: 6 }}>
                  <TextField
                    fullWidth
                    label={t('rooms.form.capacity')}
                    type="number"
                    {...register('capacity', {
                      required: t('common.required'),
                      min: { value: 1, message: t('rooms.form.minCapacity') },
                    })}
                    error={!!errors.capacity}
                    helperText={errors.capacity?.message}
                  />
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <TextField
                    fullWidth
                    label={t('rooms.form.bookingFee')}
                    type="number"
                    InputProps={{
                      endAdornment: (
                        <Typography variant="body2" color="text.secondary">
                          {'\u20AA'}
                        </Typography>
                      ),
                    }}
                    {...register('bookingFee', { min: 0 })}
                    error={!!errors.bookingFee}
                    helperText={errors.bookingFee?.message}
                  />
                </Grid>
              </Grid>

              <TextField
                fullWidth
                label={t('rooms.form.maxBookingHours')}
                type="number"
                {...register('maxBookingHours', {
                  required: t('common.required'),
                  min: { value: 1, message: t('rooms.form.minHours') },
                })}
                error={!!errors.maxBookingHours}
                helperText={errors.maxBookingHours?.message}
              />

              <Typography variant="subtitle2" sx={{ mt: 1 }}>
                {t('rooms.form.availableHours')}
              </Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 6 }}>
                  <TextField
                    fullWidth
                    label={t('rooms.form.startTime')}
                    type="time"
                    InputLabelProps={{ shrink: true }}
                    {...register('availableHoursStart', { required: t('common.required') })}
                    error={!!errors.availableHoursStart}
                  />
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <TextField
                    fullWidth
                    label={t('rooms.form.endTime')}
                    type="time"
                    InputLabelProps={{ shrink: true }}
                    {...register('availableHoursEnd', { required: t('common.required') })}
                    error={!!errors.availableHoursEnd}
                  />
                </Grid>
              </Grid>

              <Typography variant="subtitle2" sx={{ mt: 1 }}>
                {t('rooms.form.availableDays')}
              </Typography>
              <FormGroup row>
                {DAY_NAMES.map((dayKey, index) => (
                  <FormControlLabel
                    key={index}
                    control={
                      <Checkbox
                        checked={selectedDays.includes(index)}
                        onChange={() => handleDayToggle(index)}
                        size="small"
                      />
                    }
                    label={t(dayKey)}
                  />
                ))}
              </FormGroup>
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="contained">
              {editingRoom ? t('common.save') : t('common.create')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
