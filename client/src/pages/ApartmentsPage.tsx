import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Grid2 as Grid,
  Switch,
  FormControlLabel,
  Box,
  CircularProgress,
  Alert,
} from '@mui/material';
import { Edit } from '@mui/icons-material';
import { apartmentsApi, buildingsApi } from '../api';
import { PageHeader, EmptyState, LoadingScreen } from '../components/common';

interface ApartmentItem {
  _id: string;
  number: string;
  floor: number;
  rooms?: number;
  size?: number;
  ownerName?: string;
  ownerPhone?: string;
  ownerEmail?: string;
  hasParking: boolean;
  hasStorage: boolean;
  isOccupied: boolean;
}

interface ApartmentFormData {
  number: string;
  floor: number;
  rooms: number;
  size: number;
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;
  hasParking: boolean;
  hasStorage: boolean;
  isOccupied: boolean;
}

interface BuildingData {
  _id: string;
  name: string;
}

export default function ApartmentsPage() {
  const { t } = useTranslation();
  const { buildingId } = useParams<{ buildingId: string }>();
  const [loading, setLoading] = useState(true);
  const [apartments, setApartments] = useState<ApartmentItem[]>([]);
  const [building, setBuilding] = useState<BuildingData | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingApartment, setEditingApartment] = useState<ApartmentItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ApartmentFormData>({
    defaultValues: {
      hasParking: false,
      hasStorage: false,
      isOccupied: false,
    },
  });

  const hasParking = watch('hasParking');
  const hasStorage = watch('hasStorage');
  const isOccupied = watch('isOccupied');

  const fetchData = async () => {
    if (!buildingId) return;
    try {
      const [apartmentsRes, buildingRes] = await Promise.allSettled([
        apartmentsApi.getAll(buildingId),
        buildingsApi.getById(buildingId),
      ]);

      if (apartmentsRes.status === 'fulfilled') {
        setApartments(apartmentsRes.value.data.data || []);
      }

      if (buildingRes.status === 'fulfilled') {
        setBuilding(buildingRes.value.data.data);
      }
    } catch {
      // handled per-promise
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [buildingId]);

  const handleOpenCreate = () => {
    setEditingApartment(null);
    reset({
      number: '',
      floor: 0,
      rooms: 0,
      size: 0,
      ownerName: '',
      ownerPhone: '',
      ownerEmail: '',
      hasParking: false,
      hasStorage: false,
      isOccupied: false,
    });
    setError('');
    setDialogOpen(true);
  };

  const handleOpenEdit = (apartment: ApartmentItem) => {
    setEditingApartment(apartment);
    reset({
      number: apartment.number,
      floor: apartment.floor,
      rooms: apartment.rooms || 0,
      size: apartment.size || 0,
      ownerName: apartment.ownerName || '',
      ownerPhone: apartment.ownerPhone || '',
      ownerEmail: apartment.ownerEmail || '',
      hasParking: apartment.hasParking,
      hasStorage: apartment.hasStorage,
      isOccupied: apartment.isOccupied,
    });
    setError('');
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingApartment(null);
    setError('');
  };

  const onSubmit = async (formData: ApartmentFormData) => {
    if (!buildingId) return;
    setSaving(true);
    setError('');
    try {
      const payload = {
        number: formData.number,
        floor: Number(formData.floor),
        rooms: Number(formData.rooms) || undefined,
        size: Number(formData.size) || undefined,
        ownerName: formData.ownerName || undefined,
        ownerPhone: formData.ownerPhone || undefined,
        ownerEmail: formData.ownerEmail || undefined,
        hasParking: formData.hasParking,
        hasStorage: formData.hasStorage,
        isOccupied: formData.isOccupied,
      };

      if (editingApartment) {
        await apartmentsApi.update(buildingId, editingApartment._id, payload);
      } else {
        await apartmentsApi.create(buildingId, payload);
      }

      handleCloseDialog();
      await fetchData();
    } catch (err: any) {
      setError(err.response?.data?.message || t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <Box>
      <PageHeader
        title={t('apartments.title')}
        subtitle={building?.name}
        breadcrumbs={[
          { label: t('nav.buildings'), path: '/buildings' },
          { label: building?.name || '', path: `/buildings/${buildingId}` },
          { label: t('nav.apartments') },
        ]}
        action={{
          label: t('apartments.addApartment'),
          onClick: handleOpenCreate,
        }}
      />

      {apartments.length === 0 ? (
        <EmptyState
          message={t('common.noData')}
          action={{ label: t('apartments.addApartment'), onClick: handleOpenCreate }}
        />
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>{t('apartments.number')}</TableCell>
                <TableCell align="center">{t('apartments.floor')}</TableCell>
                <TableCell align="center">{t('apartments.rooms')}</TableCell>
                <TableCell align="center">{t('apartments.size')}</TableCell>
                <TableCell>{t('apartments.ownerName')}</TableCell>
                <TableCell align="center">{t('apartments.hasParking')}</TableCell>
                <TableCell align="center">{t('apartments.hasStorage')}</TableCell>
                <TableCell align="center">{t('apartments.isOccupied')}</TableCell>
                <TableCell align="center">{t('common.actions')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {apartments.map((apartment) => (
                <TableRow key={apartment._id} hover>
                  <TableCell sx={{ fontWeight: 500 }}>{apartment.number}</TableCell>
                  <TableCell align="center">{apartment.floor}</TableCell>
                  <TableCell align="center">{apartment.rooms || '-'}</TableCell>
                  <TableCell align="center">
                    {apartment.size ? `${apartment.size} ${t('apartments.size').replace(/.*\(/, '').replace(/\).*/, '')}` : '-'}
                  </TableCell>
                  <TableCell>{apartment.ownerName || '-'}</TableCell>
                  <TableCell align="center">
                    <Chip
                      label={apartment.hasParking ? t('common.yes') : t('common.no')}
                      color={apartment.hasParking ? 'success' : 'default'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Chip
                      label={apartment.hasStorage ? t('common.yes') : t('common.no')}
                      color={apartment.hasStorage ? 'success' : 'default'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Chip
                      label={apartment.isOccupied ? t('common.yes') : t('common.no')}
                      color={apartment.isOccupied ? 'success' : 'default'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="center">
                    <IconButton size="small" onClick={() => handleOpenEdit(apartment)}>
                      <Edit fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingApartment ? t('apartments.editApartment') : t('apartments.addApartment')}
        </DialogTitle>
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogContent>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label={t('apartments.number')}
                  {...register('number', { required: t('common.required') })}
                  error={!!errors.number}
                  helperText={errors.number?.message}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label={t('apartments.floor')}
                  type="number"
                  {...register('floor', { required: t('common.required') })}
                  error={!!errors.floor}
                  helperText={errors.floor?.message}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label={t('apartments.rooms')}
                  type="number"
                  {...register('rooms')}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label={t('apartments.size')}
                  type="number"
                  {...register('size')}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  label={t('apartments.ownerName')}
                  {...register('ownerName')}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label={t('apartments.ownerPhone')}
                  {...register('ownerPhone')}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label={t('apartments.ownerEmail')}
                  type="email"
                  {...register('ownerEmail')}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={hasParking}
                        onChange={(e) => setValue('hasParking', e.target.checked)}
                      />
                    }
                    label={t('apartments.hasParking')}
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        checked={hasStorage}
                        onChange={(e) => setValue('hasStorage', e.target.checked)}
                      />
                    }
                    label={t('apartments.hasStorage')}
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        checked={isOccupied}
                        onChange={(e) => setValue('isOccupied', e.target.checked)}
                      />
                    }
                    label={t('apartments.isOccupied')}
                  />
                </Box>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog} disabled={saving}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? <CircularProgress size={24} /> : t('common.save')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
