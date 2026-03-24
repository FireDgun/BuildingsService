import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import {
  Card,
  CardContent,
  Grid2 as Grid,
  Typography,
  Box,
  TextField,
  Button,
  Avatar,
  Divider,
  Chip,
  CircularProgress,
  Alert,
  InputAdornment,
} from '@mui/material';
import {
  Person,
  Email,
  Phone,
  Apartment,
  Badge,
  Save,
} from '@mui/icons-material';
import { UserRole } from '@buildings-service/shared';
import { usersApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { PageHeader, LoadingScreen } from '../components/common';

interface ProfileForm {
  firstName: string;
  lastName: string;
  phone: string;
}

const roleColors: Record<string, 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning'> = {
  [UserRole.RESIDENT]: 'primary',
  [UserRole.COMMITTEE]: 'secondary',
  [UserRole.MAINTENANCE_WORKER]: 'warning',
  [UserRole.MANAGEMENT_COMPANY]: 'info',
  [UserRole.SUPER_ADMIN]: 'error',
};

export default function ProfilePage() {
  const { t } = useTranslation();
  const { user, updateUser } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProfileForm>();

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setIsLoading(true);
        const { data } = await usersApi.getMe();
        const userData = data.data;
        reset({
          firstName: userData.firstName || '',
          lastName: userData.lastName || '',
          phone: userData.phone || '',
        });
      } catch {
        setError(t('common.error'));
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, [reset, t]);

  const onSubmit = async (formData: ProfileForm) => {
    setIsSaving(true);
    setError('');
    try {
      const { data } = await usersApi.updateMe({
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone,
      });

      const updatedUser = data.data;
      if (user) {
        updateUser({
          ...user,
          firstName: updatedUser.firstName,
          lastName: updatedUser.lastName,
          phone: updatedUser.phone,
        });
      }

      reset(formData);
      setSuccessMsg(t('common.success'));
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch {
      setError(t('common.error'));
    } finally {
      setIsSaving(false);
    }
  };

  const getInitials = () => {
    if (!user) return '?';
    return `${(user.firstName || '?')[0]}${(user.lastName || '')[0]}`.toUpperCase();
  };

  const getRoleLabel = (role: string): string => {
    return t(`users.roles.${role}`) || role;
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <Box>
      <PageHeader title={t('nav.profile')} />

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

      <Grid container spacing={3}>
        {/* Profile Summary Card */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card>
            <CardContent sx={{ p: 4, textAlign: 'center' }}>
              <Avatar
                sx={{
                  width: 96,
                  height: 96,
                  fontSize: 36,
                  fontWeight: 700,
                  bgcolor: 'primary.main',
                  mx: 'auto',
                  mb: 2,
                }}
              >
                {getInitials()}
              </Avatar>

              <Typography variant="h6" fontWeight={700}>
                {user?.firstName} {user?.lastName}
              </Typography>

              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {user?.email}
              </Typography>

              <Chip
                icon={<Badge sx={{ fontSize: 16 }} />}
                label={getRoleLabel(user?.role || '')}
                color={roleColors[user?.role || ''] || 'default'}
                sx={{ fontWeight: 500 }}
              />

              <Divider sx={{ my: 3 }} />

              <Box sx={{ textAlign: 'left' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                  <Email fontSize="small" color="action" />
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      {t('auth.email')}
                    </Typography>
                    <Typography variant="body2">{user?.email}</Typography>
                  </Box>
                </Box>

                {user?.phone && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                    <Phone fontSize="small" color="action" />
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        {t('auth.phone')}
                      </Typography>
                      <Typography variant="body2">{user.phone}</Typography>
                    </Box>
                  </Box>
                )}

                {user?.buildingId && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Apartment fontSize="small" color="action" />
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        {t('users.building')}
                      </Typography>
                      <Typography variant="body2">{user.buildingId}</Typography>
                    </Box>
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Edit Form Card */}
        <Grid size={{ xs: 12, md: 8 }}>
          <Card>
            <CardContent sx={{ p: 4 }}>
              <Typography variant="h6" fontWeight={700} sx={{ mb: 3 }}>
                {t('profile.editDetails')}
              </Typography>

              <form onSubmit={handleSubmit(onSubmit)}>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      label={t('auth.firstName')}
                      {...register('firstName', { required: t('common.required') })}
                      error={!!errors.firstName}
                      helperText={errors.firstName?.message}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Person fontSize="small" />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      label={t('auth.lastName')}
                      {...register('lastName', { required: t('common.required') })}
                      error={!!errors.lastName}
                      helperText={errors.lastName?.message}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Person fontSize="small" />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>

                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth
                      label={t('auth.phone')}
                      {...register('phone')}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Phone fontSize="small" />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>

                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth
                      label={t('auth.email')}
                      value={user?.email || ''}
                      disabled
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Email fontSize="small" />
                          </InputAdornment>
                        ),
                      }}
                      helperText={t('profile.emailReadOnly')}
                    />
                  </Grid>

                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth
                      label={t('users.role')}
                      value={getRoleLabel(user?.role || '')}
                      disabled
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Badge fontSize="small" />
                          </InputAdornment>
                        ),
                      }}
                      helperText={t('profile.roleReadOnly')}
                    />
                  </Grid>
                </Grid>

                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    disabled={isSaving || !isDirty}
                    startIcon={
                      isSaving ? <CircularProgress size={20} /> : <Save />
                    }
                    sx={{ borderRadius: 2, px: 4 }}
                  >
                    {t('common.save')}
                  </Button>
                </Box>
              </form>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
