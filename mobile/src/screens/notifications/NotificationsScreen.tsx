import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { Card, Text, Button, IconButton } from 'react-native-paper';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { notificationsApi } from '../../api';
import { colors } from '../../theme';

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotifications = useCallback(async () => {
    try {
      const { data } = await notificationsApi.getAll({ limit: 50 });
      setNotifications(data.data || []);
    } catch {} finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchNotifications();
    setRefreshing(false);
  };

  const handleMarkRead = async (id: string) => {
    try {
      await notificationsApi.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch {}
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {}
  };

  const iconForType = (type: string) => {
    const map: Record<string, string> = {
      payment: 'payment', payment_reminder: 'payment', payment_overdue: 'warning',
      service_request: 'build', attendance_alert: 'access-time',
      approval_reminder: 'fact-check', approval_overdue: 'warning',
      voting: 'how-to-vote',
    };
    return map[type] || 'info';
  };

  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 60) return `לפני ${minutes} דקות`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `לפני ${hours} שעות`;
    const days = Math.floor(hours / 24);
    return `לפני ${days} ימים`;
  };

  const renderItem = ({ item }: { item: any }) => (
    <Card
      style={[styles.card, !item.isRead && styles.unread]}
      onPress={() => !item.isRead && handleMarkRead(item._id)}
    >
      <Card.Content style={styles.content}>
        <View style={[styles.iconWrap, { backgroundColor: item.isRead ? '#f0f0f0' : colors.primary + '20' }]}>
          <MaterialIcons name={iconForType(item.type)} size={24}
            color={item.isRead ? colors.textSecondary : colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="titleSmall" style={{ fontWeight: item.isRead ? '400' : '700' }}>
            {item.title}
          </Text>
          <Text variant="bodySmall" style={{ color: colors.textSecondary }} numberOfLines={2}>
            {item.body}
          </Text>
          <Text variant="bodySmall" style={{ color: colors.textSecondary, marginTop: 4, fontSize: 11 }}>
            {timeAgo(item.createdAt)}
          </Text>
        </View>
        {!item.isRead && <View style={styles.dot} />}
      </Card.Content>
    </Card>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.title}>התראות</Text>
        <Button compact onPress={handleMarkAllRead}>סמן הכל כנקרא</Button>
      </View>
      <FlatList
        data={notifications}
        renderItem={renderItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <Text style={styles.empty}>{loading ? 'טוען...' : 'אין התראות'}</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, paddingBottom: 8 },
  title: { fontWeight: '700' },
  list: { padding: 16, paddingTop: 8 },
  card: { marginBottom: 8, borderRadius: 12 },
  unread: { borderLeftWidth: 3, borderLeftColor: colors.primary },
  content: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  iconWrap: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary, marginTop: 4 },
  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: 40 },
});
