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
  Paper,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  Button,
  Grid2 as Grid,
  Avatar,
  Box,
  InputAdornment,
  CircularProgress,
  Alert,
  FormControl,
  InputLabel,
  Switch,
  Card,
  CardContent,
} from '@mui/material';
import { Edit, Search, PersonAdd } from '@mui/icons-material';
import { usersApi, buildingsApi } from '../api';
import { PageHeader, EmptyState, LoadingScreen } from '../components/common';

interface UserItem {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: string;
  buildingId?: string;
  avatar?: string;
  isActive: boolean;
}

interface BuildingOption {
  _id: string;
  name: string;
}

interface UserFormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  role: string;
  buildingId: string;
}

const roleColors: Record<string, 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info' | 'default'> = {
  management_company: 'primary',
  committee: 'secondary',
  maintenance_worker: 'warning',
  resident: 'info',
  super_admin: 'error',
};

const ROLES = ['resident', 'committee', 'maintenance_worker', 'management_company'] as const;

export default function UsersPage() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [buildings, setBuildings] = useState<BuildingOption[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [togglingStatus, setTogglingStatus] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<UserFormData>({
    defaultValues: {
      role: 'resident',
      buildingId: '',
    },
  });

  const selectedRole = watch('role');

  const fetchData = async () => {
    try {
      const [usersRes, buildingsRes] = await Promise.allSettled([
        usersApi.getAll(),
        buildingsApi.getAll(),
      ]);

      if (usersRes.status === 'fulfilled') {
        setUsers(usersRes.value.data.data || []);
      }

      if (buildingsRes.status === 'fulfilled') {
        setBuildings(buildingsRes.value.data.data || []);
      }
    } catch {
      // handled per-promise
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredUsers = users.filter((u) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      `${u.firstName} ${u.lastName}`.toLowerCase().includes(query) ||
      u.email.toLowerCase().includes(query) ||
      (u.phone || '').includes(query);
    const matchesRole = !roleFilter || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const getBuildingName = (buildingId?: string) => {
    if (!buildingId) return '-';
    const building = buildings.find((b) => b._id === buildingId);
    return building?.name || '-';
  };

  const handleOpenCreate = () => {
    setEditingUser(null);
    reset({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      role: 'resident',
      buildingId: '',
    });
    setError('');
    setDialogOpen(true);
  };

  const handleOpenEdit = (user: UserItem) => {
    setEditingUser(user);
    reset({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone || '',
      password: '',
      role: user.role,
      buildingId: user.buildingId || '',
    });
    setError('');
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingUser(null);
    setError('');
  };

  const onSubmit = async (formData: UserFormData) => {
    setSaving(true);
    setError('');
    try {
      const payload: Record<string, unknown> = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone || undefined,
        role: formData.role,
        buildingId: formData.buildingId || undefined,
      };

      if (editingUser) {
        // Don't send password if empty during edit
        if (formData.password) {
          payload.password = formData.password;
        }
        await usersApi.update(editingUser._id, payload);
      } else {
        payload.password = formData.password;
        await usersApi.create(payload);
      }

      handleCloseDialog();
      await fetchData();
    } catch (err: any) {
      setError(err.response?.data?.message || t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (user: UserItem) => {
    setTogglingStatus(user._id);
    try {
      if (user.isActive) {
        await usersApi.deactivate(user._id);
      } else {
        await usersApi.update(user._id, { isActive: true });
      }
      await fetchData();
    } catch {
      // silent
    } finally {
      setTogglingStatus(null);
    }
  };

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <Box>
      <PageHeader
        title={t('users.title')}
        action={{
          label: t('users.addUser'),
          onClick: handleOpenCreate,
          icon: <PersonAdd />,
        }}
      />

      {/* Search and Filter */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
          <Grid container spacing={2} alignItems="center">
            <Grid size={{ xs: 12, sm: 8 }}>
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
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <FormControl fullWidth size="small">
                <InputLabel>{t('users.role')}</InputLabel>
                <Select
                  value={roleFilter}
                  label={t('users.role')}
                  onChange={(e) => setRoleFilter(e.target.value)}
                >
                  <MenuItem value="">{t('common.all')}</MenuItem>
                  {ROLES.map((role) => (
                    <MenuItem key={role} value={role}>
                      {t(`users.roles.${role}`)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Users Table */}
      {filteredUsers.length === 0 ? (
        <EmptyState
          message={t('common.noData')}
          action={{ label: t('users.addUser'), onClick: handleOpenCreate }}
        />
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>{t('auth.firstName')}</TableCell>
                <TableCell>{t('auth.email')}</TableCell>
                <TableCell>{t('auth.phone')}</TableCell>
                <TableCell align="center">{t('users.role')}</TableCell>
                <TableCell>{t('users.building')}</TableCell>
                <TableCell align="center">{t('common.status')}</TableCell>
                <TableCell align="center">{t('common.actions')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredUsers.map((user) => (
                <TableRow key={user._id} hover>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Avatar
                        src={user.avatar}
                        sx={{ width: 32, height: 32, fontSize: 14 }}
                      >
                        {user.firstName[0]}
                        {user.lastName[0]}
                      </Avatar>
                      {user.firstName} {user.lastName}
                    </Box>
                  </TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{user.phone || '-'}</TableCell>
                  <TableCell align="center">
                    <Chip
                      label={t(`users.roles.${user.role}`)}
                      color={roleColors[user.role] || 'default'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>{getBuildingName(user.buildingId)}</TableCell>
                  <TableCell align="center">
                    <Switch
                      checked={user.isActive}
                      size="small"
                      disabled={togglingStatus === user._id}
                      onChange={() => handleToggleStatus(user)}
                    />
                  </TableCell>
                  <TableCell align="center">
                    <IconButton size="small" onClick={() => handleOpenEdit(user)}>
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
          {editingUser ? t('users.editUser') : t('users.addUser')}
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
                  label={t('auth.firstName')}
                  {...register('firstName', { required: t('common.required') })}
                  error={!!errors.firstName}
                  helperText={errors.firstName?.message}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label={t('auth.lastName')}
                  {...register('lastName', { required: t('common.required') })}
                  error={!!errors.lastName}
                  helperText={errors.lastName?.message}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  label={t('auth.email')}
                  type="email"
                  {...register('email', { required: t('common.required') })}
                  error={!!errors.email}
                  helperText={errors.email?.message}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label={t('auth.phone')}
                  {...register('phone')}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label={t('auth.password')}
                  type="password"
                  {...register('password', {
                    required: editingUser ? false : t('common.required'),
                    minLength: editingUser
                      ? undefined
                      : { value: 6, message: t('common.required') },
                  })}
                  error={!!errors.password}
                  helperText={
                    errors.password?.message ||
                    (editingUser ? t('auth.password') : '')
                  }
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>{t('users.role')}</InputLabel>
                  <Select
                    value={selectedRole}
                    label={t('users.role')}
                    onChange={(e) => setValue('role', e.target.value)}
                  >
                    {ROLES.map((role) => (
                      <MenuItem key={role} value={role}>
                        {t(`users.roles.${role}`)}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>{t('users.building')}</InputLabel>
                  <Select
                    value={watch('buildingId')}
                    label={t('users.building')}
                    onChange={(e) => setValue('buildingId', e.target.value)}
                  >
                    <MenuItem value="">{t('common.all')}</MenuItem>
                    {buildings.map((building) => (
                      <MenuItem key={building._id} value={building._id}>
                        {building.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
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
