import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import {
  Card,
  CardContent,
  Grid2 as Grid,
  Typography,
  Box,
  IconButton,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TextField,
  InputAdornment,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  CircularProgress,
  Alert,
} from '@mui/material';
import { Edit, Visibility, Search, Apartment, LocationOn } from '@mui/icons-material';
import { buildingsApi } from '../api';
import { PageHeader, EmptyState, LoadingScreen, StatusChip } from '../components/common';

interface BuildingItem {
  _id: string;
  name: string;
  address: { street: string; city: string; zipCode?: string };
  floors: number;
  totalApartments: number;
  monthlyFee: number;
  isActive: boolean;
  commonAreas?: string[];
}

interface BuildingFormData {
  name: string;
  street: string;
  city: string;
  zipCode: string;
  floors: number;
  totalApartments: number;
  monthlyFee: number;
  commonAreas: string;
}

export default function BuildingsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [buildings, setBuildings] = useState<BuildingItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBuilding, setEditingBuilding] = useState<BuildingItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BuildingFormData>();

  const fetchBuildings = async () => {
    try {
      const { data } = await buildingsApi.getAll();
      setBuildings(data.data || []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBuildings();
  }, []);

  const filteredBuildings = buildings.filter((b) => {
    const query = searchQuery.toLowerCase();
    return (
      b.name.toLowerCase().includes(query) ||
      b.address.city.toLowerCase().includes(query) ||
      b.address.street.toLowerCase().includes(query)
    );
  });

  const handleOpenCreate = () => {
    setEditingBuilding(null);
    reset({ name: '', street: '', city: '', zipCode: '', floors: 0, totalApartments: 0, monthlyFee: 0, commonAreas: '' });
    setError('');
    setDialogOpen(true);
  };

  const handleOpenEdit = (building: BuildingItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingBuilding(building);
    reset({
      name: building.name,
      street: building.address.street,
      city: building.address.city,
      zipCode: building.address.zipCode || '',
      floors: building.floors,
      totalApartments: building.totalApartments,
      monthlyFee: building.monthlyFee,
      commonAreas: (building.commonAreas || []).join(', '),
    });
    setError('');
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingBuilding(null);
    setError('');
  };

  const onSubmit = async (formData: BuildingFormData) => {
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: formData.name,
        address: {
          street: formData.street,
          city: formData.city,
          zipCode: formData.zipCode || undefined,
        },
        floors: Number(formData.floors),
        totalApartments: Number(formData.totalApartments),
        monthlyFee: Number(formData.monthlyFee),
        commonAreas: formData.commonAreas
          ? formData.commonAreas.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
      };

      if (editingBuilding) {
        await buildingsApi.update(editingBuilding._id, payload);
      } else {
        await buildingsApi.create(payload);
      }

      handleCloseDialog();
      await fetchBuildings();
    } catch (err: any) {
      setError(err.response?.data?.message || t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  const handleRowClick = (buildingId: string) => {
    navigate(`/buildings/${buildingId}`);
  };

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <Box>
      <PageHeader
        title={t('buildings.title')}
        action={{
          label: t('buildings.addBuilding'),
          onClick: handleOpenCreate,
        }}
      />

      {/* Search Bar */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
          <TextField
            fullWidth
            size="small"
            placeholder={t('common.search')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
        </CardContent>
      </Card>

      {/* Buildings Table */}
      {filteredBuildings.length === 0 ? (
        <EmptyState
          message={t('common.noData')}
          action={{ label: t('buildings.addBuilding'), onClick: handleOpenCreate }}
        />
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>{t('buildings.name')}</TableCell>
                <TableCell>{t('buildings.address')}</TableCell>
                <TableCell align="center">{t('buildings.floors')}</TableCell>
                <TableCell align="center">{t('buildings.totalApartments')}</TableCell>
                <TableCell align="center">{t('buildings.monthlyFee')}</TableCell>
                <TableCell align="center">{t('common.actions')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredBuildings.map((building) => (
                <TableRow
                  key={building._id}
                  hover
                  sx={{ cursor: 'pointer' }}
                  onClick={() => handleRowClick(building._id)}
                >
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Apartment fontSize="small" color="primary" />
                      <Typography fontWeight={500}>{building.name}</Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <LocationOn fontSize="small" color="action" />
                      <Typography variant="body2">
                        {building.address.city}, {building.address.street}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell align="center">{building.floors}</TableCell>
                  <TableCell align="center">{building.totalApartments}</TableCell>
                  <TableCell align="center">
                    {t('common.shekel')}{building.monthlyFee.toLocaleString()}
                  </TableCell>
                  <TableCell align="center">
                    <IconButton
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/buildings/${building._id}`);
                      }}
                    >
                      <Visibility fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={(e) => handleOpenEdit(building, e)}
                    >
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
          {editingBuilding ? t('buildings.editBuilding') : t('buildings.addBuilding')}
        </DialogTitle>
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogContent>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}
            <Grid container spacing={2}>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  label={t('buildings.name')}
                  {...register('name', { required: t('common.required') })}
                  error={!!errors.name}
                  helperText={errors.name?.message}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label={t('buildings.street')}
                  {...register('street', { required: t('common.required') })}
                  error={!!errors.street}
                  helperText={errors.street?.message}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label={t('buildings.city')}
                  {...register('city', { required: t('common.required') })}
                  error={!!errors.city}
                  helperText={errors.city?.message}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label={t('buildings.zipCode')}
                  {...register('zipCode')}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label={t('buildings.floors')}
                  type="number"
                  {...register('floors', {
                    required: t('common.required'),
                    min: { value: 1, message: t('common.required') },
                  })}
                  error={!!errors.floors}
                  helperText={errors.floors?.message}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label={t('buildings.totalApartments')}
                  type="number"
                  {...register('totalApartments', {
                    required: t('common.required'),
                    min: { value: 1, message: t('common.required') },
                  })}
                  error={!!errors.totalApartments}
                  helperText={errors.totalApartments?.message}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label={t('buildings.monthlyFee')}
                  type="number"
                  {...register('monthlyFee', {
                    required: t('common.required'),
                    min: { value: 0, message: t('common.required') },
                  })}
                  error={!!errors.monthlyFee}
                  helperText={errors.monthlyFee?.message}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  label={t('buildings.commonAreas')}
                  {...register('commonAreas')}
                  helperText={t('buildings.commonAreas')}
                  placeholder="e.g. lobby, gym, garden"
                />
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
