import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm, Controller } from 'react-hook-form';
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
  TextField,
  IconButton,
  Avatar,
  Divider,
  List,
  ListItem,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  PushPin,
  Add,
  Forum,
  Person,
} from '@mui/icons-material';
import {
  UserRole,
  CommitteeMessageCategory,
} from '@buildings-service/shared';
import { committeeApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { PageHeader, LoadingScreen, EmptyState } from '../components/common';

interface PopulatedRef {
  _id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  address?: string;
  email?: string;
}

interface MessageWithAuthor {
  _id: string;
  buildingId: string | PopulatedRef;
  authorId: string | PopulatedRef;
  title: string;
  body: string;
  category: CommitteeMessageCategory;
  attachments?: string[];
  isPinned: boolean;
  readBy: (string | PopulatedRef)[];
  createdAt: Date;
  updatedAt: Date;
  author?: {
    firstName: string;
    lastName: string;
    avatar?: string;
  };
}

interface MessageForm {
  title: string;
  body: string;
  category: CommitteeMessageCategory;
}

const categoryColors: Record<string, 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning'> = {
  [CommitteeMessageCategory.GENERAL]: 'default',
  [CommitteeMessageCategory.MAINTENANCE]: 'warning',
  [CommitteeMessageCategory.FINANCIAL]: 'info',
  [CommitteeMessageCategory.URGENT]: 'error',
  [CommitteeMessageCategory.ANNOUNCEMENT]: 'success',
};

export default function CommitteeMessagesPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [messages, setMessages] = useState<MessageWithAuthor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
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
  } = useForm<MessageForm>({
    defaultValues: {
      title: '',
      body: '',
      category: CommitteeMessageCategory.GENERAL,
    },
  });

  const fetchMessages = async () => {
    try {
      setIsLoading(true);
      const { data } = await committeeApi.getMessages();
      setMessages(data.data || []);
    } catch {
      setError(t('common.error'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, []);

  const handleCreateMessage = async (formData: MessageForm) => {
    setIsSubmitting(true);
    setError('');
    try {
      await committeeApi.createMessage({ ...formData });
      setDialogOpen(false);
      reset();
      setSuccessMsg(t('common.success'));
      await fetchMessages();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch {
      setError(t('common.error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTogglePin = async (messageId: string) => {
    try {
      await committeeApi.pinMessage(messageId);
      await fetchMessages();
    } catch {
      setError(t('common.error'));
    }
  };

  const handleMarkRead = async (messageId: string) => {
    try {
      await committeeApi.markMessageRead(messageId);
      setMessages((prev) =>
        prev.map((msg) =>
          msg._id === messageId && user
            ? { ...msg, readBy: [...msg.readBy, user.userId] }
            : msg
        )
      );
    } catch {
      // silently fail for read marking
    }
  };

  const getAuthorInfo = (message: MessageWithAuthor): { firstName?: string; lastName?: string } | undefined => {
    if (message.author) return message.author;
    if (typeof message.authorId === 'object') return message.authorId;
    return undefined;
  };

  const getInitials = (firstName?: string, lastName?: string) => {
    return `${(firstName || '?')[0]}${(lastName || '')[0]}`.toUpperCase();
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('he-IL', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getCategoryLabel = (category: CommitteeMessageCategory): string => {
    const labels: Record<CommitteeMessageCategory, string> = {
      [CommitteeMessageCategory.GENERAL]: t('serviceRequests.categories.general'),
      [CommitteeMessageCategory.MAINTENANCE]: t('nav.serviceRequests'),
      [CommitteeMessageCategory.FINANCIAL]: t('payments.title'),
      [CommitteeMessageCategory.URGENT]: t('serviceRequests.priorities.urgent'),
      [CommitteeMessageCategory.ANNOUNCEMENT]: t('committee.messages'),
    };
    return labels[category] || category;
  };

  const pinnedMessages = messages.filter((m) => m.isPinned);
  const regularMessages = messages.filter((m) => !m.isPinned);
  const sortedMessages = [...pinnedMessages, ...regularMessages];

  if (isLoading) return <LoadingScreen />;

  return (
    <Box>
      <PageHeader
        title={t('committee.messages')}
        subtitle={t('committee.title')}
        action={
          isCommitteeOrManagement
            ? {
                label: t('committee.addMessage'),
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

      {sortedMessages.length === 0 ? (
        <EmptyState
          message={t('common.noData')}
          action={
            isCommitteeOrManagement
              ? { label: t('committee.addMessage'), onClick: () => setDialogOpen(true) }
              : undefined
          }
        />
      ) : (
        <List disablePadding>
          {sortedMessages.map((message, index) => {
            const isUnread = user ? !message.readBy.some((r) => {
              const id = typeof r === 'object' ? r._id : r;
              return id === user.userId;
            }) : false;

            return (
              <ListItem
                key={message._id}
                disablePadding
                sx={{ display: 'block', mb: 2 }}
              >
                <Card
                  sx={{
                    bgcolor: isUnread ? 'action.hover' : 'background.paper',
                    cursor: 'pointer',
                    transition: 'box-shadow 0.2s',
                    '&:hover': { boxShadow: 4 },
                    border: message.isPinned ? '1px solid' : 'none',
                    borderColor: message.isPinned ? 'warning.main' : 'transparent',
                  }}
                  onClick={() => handleMarkRead(message._id)}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                      <Avatar
                        sx={{
                          bgcolor: 'primary.main',
                          width: 44,
                          height: 44,
                        }}
                      >
                        {(() => {
                          const author = getAuthorInfo(message);
                          return author
                            ? getInitials(author.firstName, author.lastName)
                            : <Person />;
                        })()}
                      </Avatar>

                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5, flexWrap: 'wrap' }}>
                          <Typography variant="subtitle2" fontWeight={600}>
                            {(() => {
                              const author = getAuthorInfo(message);
                              return author
                                ? `${author.firstName || ''} ${author.lastName || ''}`.trim()
                                : t('nav.users');
                            })()}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {formatDate(message.createdAt)}
                          </Typography>
                          <Chip
                            label={getCategoryLabel(message.category)}
                            size="small"
                            color={categoryColors[message.category] || 'default'}
                            variant="outlined"
                          />
                          {message.isPinned && (
                            <Chip
                              icon={<PushPin sx={{ fontSize: 14 }} />}
                              label={t('committee.pinned')}
                              size="small"
                              color="warning"
                              variant="filled"
                            />
                          )}
                        </Box>

                        <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
                          {message.title}
                        </Typography>

                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word',
                          }}
                        >
                          {message.body}
                        </Typography>
                      </Box>

                      {isCommitteeOrManagement && (
                        <IconButton
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTogglePin(message._id);
                          }}
                          color={message.isPinned ? 'warning' : 'default'}
                          title={message.isPinned ? t('committee.unpin') : t('committee.pin')}
                        >
                          <PushPin fontSize="small" />
                        </IconButton>
                      )}
                    </Box>
                  </CardContent>
                </Card>

                {index < sortedMessages.length - 1 && pinnedMessages.length > 0 && index === pinnedMessages.length - 1 && (
                  <Divider sx={{ my: 2 }}>
                    <Chip
                      icon={<Forum sx={{ fontSize: 16 }} />}
                      label={t('committee.messages')}
                      size="small"
                      variant="outlined"
                    />
                  </Divider>
                )}
              </ListItem>
            );
          })}
        </List>
      )}

      {/* New Message Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
          reset();
        }}
        maxWidth="sm"
        fullWidth
      >
        <form onSubmit={handleSubmit(handleCreateMessage)}>
          <DialogTitle>{t('committee.addMessage')}</DialogTitle>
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
                label={t('committee.body')}
                multiline
                rows={4}
                {...register('body', { required: t('common.required') })}
                error={!!errors.body}
                helperText={errors.body?.message}
              />

              <Controller
                name="category"
                control={control}
                rules={{ required: t('common.required') }}
                render={({ field }) => (
                  <FormControl fullWidth error={!!errors.category}>
                    <InputLabel>{t('committee.category')}</InputLabel>
                    <Select {...field} label={t('committee.category')}>
                      {Object.values(CommitteeMessageCategory).map((cat) => (
                        <MenuItem key={cat} value={cat}>
                          {getCategoryLabel(cat)}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}
              />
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
              startIcon={isSubmitting ? <CircularProgress size={18} /> : <Add />}
            >
              {t('common.submit')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
