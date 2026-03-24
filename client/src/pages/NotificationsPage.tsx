import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  IconButton,
  Badge,
  Divider,
  Chip,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  Notifications,
  MarkEmailRead,
  Circle,
  Payment,
  Build,
  HowToVote,
  Info,
  Campaign,
  EventAvailable,
  MeetingRoom,
} from '@mui/icons-material';
import { NotificationType, type INotification } from '@buildings-service/shared';
import { notificationsApi } from '../api';
import { PageHeader, LoadingScreen, EmptyState } from '../components/common';

const ITEMS_PER_PAGE = 20;

const notificationIcons: Record<string, React.ReactNode> = {
  [NotificationType.PAYMENT]: <Payment />,
  [NotificationType.SERVICE_REQUEST]: <Build />,
  [NotificationType.VOTING]: <HowToVote />,
  [NotificationType.GENERAL]: <Info />,
  [NotificationType.COMMITTEE_MESSAGE]: <Campaign />,
  [NotificationType.APPROVAL]: <EventAvailable />,
  [NotificationType.ROOM_BOOKING]: <MeetingRoom />,
  [NotificationType.ATTENDANCE]: <EventAvailable />,
};

const notificationColors: Record<string, string> = {
  [NotificationType.PAYMENT]: '#2e7d32',
  [NotificationType.SERVICE_REQUEST]: '#ed6c02',
  [NotificationType.VOTING]: '#9c27b0',
  [NotificationType.GENERAL]: '#0288d1',
  [NotificationType.COMMITTEE_MESSAGE]: '#d32f2f',
  [NotificationType.APPROVAL]: '#0288d1',
  [NotificationType.ROOM_BOOKING]: '#7b1fa2',
  [NotificationType.ATTENDANCE]: '#1565c0',
};

function getTimeAgo(date: Date | string, t: (key: string) => string): string {
  const now = new Date();
  const then = new Date(date);
  const diffMs = now.getTime() - then.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return t('notifications.timeAgo.now');
  if (diffMins < 60) return t('notifications.timeAgo.minutes').replace('{{count}}', String(diffMins));
  if (diffHours < 24) return t('notifications.timeAgo.hours').replace('{{count}}', String(diffHours));
  if (diffDays < 7) return t('notifications.timeAgo.days').replace('{{count}}', String(diffDays));
  return then.toLocaleDateString('he-IL', {
    month: 'short',
    day: 'numeric',
    year: diffDays > 365 ? 'numeric' : undefined,
  });
}

export default function NotificationsPage() {
  const { t } = useTranslation();
  const [notifications, setNotifications] = useState<INotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const fetchNotifications = async (pageNum: number, append = false) => {
    try {
      if (pageNum === 1) setIsLoading(true);
      else setIsLoadingMore(true);

      const { data } = await notificationsApi.getAll({
        page: pageNum,
        limit: ITEMS_PER_PAGE,
      });

      const items: INotification[] = data.data || [];
      const pagination = data.pagination;

      if (append) {
        setNotifications((prev) => [...prev, ...items]);
      } else {
        setNotifications(items);
      }

      setHasMore(pagination ? pageNum < pagination.totalPages : items.length === ITEMS_PER_PAGE);
    } catch {
      setError(t('common.error'));
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchNotifications(1);
  }, []);

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationsApi.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) =>
          n._id === id ? { ...n, isRead: true, readAt: new Date() } : n
        )
      );
    } catch {
      // silently fail
    }
  };

  const handleMarkAllRead = async () => {
    setIsMarkingAll(true);
    try {
      await notificationsApi.markAllRead();
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true, readAt: new Date() }))
      );
      setSuccessMsg(t('common.success'));
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch {
      setError(t('common.error'));
    } finally {
      setIsMarkingAll(false);
    }
  };

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchNotifications(nextPage, true);
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  if (isLoading) return <LoadingScreen />;

  return (
    <Box>
      <PageHeader
        title={t('notifications.title')}
        subtitle={
          unreadCount > 0
            ? `${unreadCount} ${t('notifications.unread')}`
            : undefined
        }
        action={
          unreadCount > 0
            ? {
                label: t('notifications.markAllRead'),
                onClick: handleMarkAllRead,
                icon: isMarkingAll ? <CircularProgress size={20} /> : <MarkEmailRead />,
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

      {notifications.length === 0 ? (
        <EmptyState message={t('notifications.noNotifications')} />
      ) : (
        <Card>
          <List disablePadding>
            {notifications.map((notification, index) => {
              const iconColor = notificationColors[notification.type] || '#757575';
              const icon = notificationIcons[notification.type] || <Notifications />;

              return (
                <Box key={notification._id}>
                  <ListItem
                    sx={{
                      px: 3,
                      py: 2,
                      bgcolor: notification.isRead
                        ? 'background.paper'
                        : 'action.hover',
                      cursor: notification.isRead ? 'default' : 'pointer',
                      transition: 'background-color 0.2s',
                      '&:hover': {
                        bgcolor: notification.isRead
                          ? 'action.hover'
                          : 'action.selected',
                      },
                    }}
                    onClick={() => {
                      if (!notification.isRead) {
                        handleMarkAsRead(notification._id);
                      }
                    }}
                    secondaryAction={
                      !notification.isRead ? (
                        <IconButton
                          edge="end"
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMarkAsRead(notification._id);
                          }}
                          title={t('notifications.markAsRead')}
                        >
                          <MarkEmailRead fontSize="small" />
                        </IconButton>
                      ) : undefined
                    }
                  >
                    <ListItemIcon sx={{ minWidth: 48 }}>
                      <Badge
                        variant="dot"
                        invisible={notification.isRead}
                        color="primary"
                        anchorOrigin={{
                          vertical: 'top',
                          horizontal: 'left',
                        }}
                      >
                        <Box
                          sx={{
                            width: 40,
                            height: 40,
                            borderRadius: 2,
                            bgcolor: `${iconColor}15`,
                            color: iconColor,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {icon}
                        </Box>
                      </Badge>
                    </ListItemIcon>
                    <ListItemText
                      sx={{ ml: 1 }}
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography
                            variant="subtitle2"
                            fontWeight={notification.isRead ? 400 : 700}
                            sx={{ flex: 1 }}
                          >
                            {notification.title}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
                            {getTimeAgo(notification.createdAt, t)}
                          </Typography>
                        </Box>
                      }
                      secondary={
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{
                            mt: 0.5,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                          }}
                        >
                          {notification.body}
                        </Typography>
                      }
                    />
                  </ListItem>
                  {index < notifications.length - 1 && <Divider component="li" />}
                </Box>
              );
            })}
          </List>

          {/* Load More */}
          {hasMore && (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
              <Button
                onClick={handleLoadMore}
                disabled={isLoadingMore}
                startIcon={isLoadingMore ? <CircularProgress size={18} /> : undefined}
              >
                {isLoadingMore ? t('common.loading') : t('notifications.loadMore')}
              </Button>
            </Box>
          )}
        </Card>
      )}
    </Box>
  );
}
