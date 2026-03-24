import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Card, Text, Button, Chip } from 'react-native-paper';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useAuth } from '../../context/AuthContext';
import { serviceRequestsApi, paymentsApi, notificationsApi } from '../../api';
import { UserRole } from '@buildings-service/shared';
import { colors } from '../../theme';

export default function DashboardScreen({ navigation }: any) {
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    openRequests: 0,
    pendingPayments: 0,
    pendingAmount: 0,
    unreadNotifications: 0,
  });
  const [recentRequests, setRecentRequests] = useState<any[]>([]);

  const fetchData = async () => {
    try {
      const [requestsRes, unreadRes] = await Promise.all([
        serviceRequestsApi.getAll({ limit: 5, page: 1 }),
        notificationsApi.getUnreadCount(),
      ]);

      const requests = requestsRes.data.data || [];
      const openCount = requests.filter((r: any) =>
        ['new', 'in_progress'].includes(r.status)
      ).length;

      setRecentRequests(requests);
      setStats((prev) => ({
        ...prev,
        openRequests: requestsRes.data.pagination?.total || openCount,
        unreadNotifications: unreadRes.data.data?.count || 0,
      }));

      if (user?.role === UserRole.RESIDENT) {
        const payRes = await paymentsApi.getResidentSummary();
        const payData = payRes.data.data;
        setStats((prev) => ({
          ...prev,
          pendingPayments: payData?.pending?.count || 0,
          pendingAmount: payData?.pending?.total || 0,
        }));
      }
    } catch {}
  };

  useEffect(() => {
    fetchData();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const statusColor = (status: string) => {
    const map: Record<string, string> = {
      new: colors.primary,
      in_progress: colors.warning,
      completed: colors.success,
      rejected: colors.error,
      on_hold: colors.textSecondary,
    };
    return map[status] || colors.textSecondary;
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.greeting}>
          שלום, {user?.firstName}!
        </Text>
        <Text variant="bodyMedium" style={styles.subtitle}>
          {user?.role === UserRole.MAINTENANCE_WORKER ? 'עובד תחזוקה' :
           user?.role === UserRole.COMMITTEE ? 'ועד בית' :
           user?.role === UserRole.RESIDENT ? 'דייר' : 'חברת ניהול'}
        </Text>
      </View>

      <View style={styles.cardsRow}>
        <Card style={[styles.statCard, { flex: 1, marginRight: 8 }]}>
          <Card.Content style={styles.statContent}>
            <MaterialIcons name="build" size={28} color={colors.warning} />
            <Text variant="headlineMedium" style={styles.statValue}>{stats.openRequests}</Text>
            <Text variant="bodySmall" style={styles.statLabel}>קריאות פתוחות</Text>
          </Card.Content>
        </Card>
        <Card style={[styles.statCard, { flex: 1, marginLeft: 8 }]}>
          <Card.Content style={styles.statContent}>
            <MaterialIcons name="payment" size={28} color={colors.error} />
            <Text variant="headlineMedium" style={styles.statValue}>
              {stats.pendingAmount > 0 ? `${stats.pendingAmount}₪` : stats.pendingPayments}
            </Text>
            <Text variant="bodySmall" style={styles.statLabel}>תשלומים ממתינים</Text>
          </Card.Content>
        </Card>
      </View>

      <View style={styles.quickActions}>
        <Text variant="titleMedium" style={styles.sectionTitle}>פעולות מהירות</Text>
        <View style={styles.actionsRow}>
          <Button
            mode="contained-tonal"
            icon="build"
            onPress={() => navigation.navigate('CreateServiceRequest')}
            style={styles.actionButton}
          >
            קריאה חדשה
          </Button>
          {user?.role === UserRole.MAINTENANCE_WORKER && (
            <Button
              mode="contained-tonal"
              icon="qr-code-scanner"
              onPress={() => navigation.navigate('QrScanTab')}
              style={styles.actionButton}
            >
              סריקת QR
            </Button>
          )}
          <Button
            mode="contained-tonal"
            icon="forum"
            onPress={() => navigation.navigate('Committee')}
            style={styles.actionButton}
          >
            ועד בית
          </Button>
        </View>
      </View>

      <View style={styles.section}>
        <Text variant="titleMedium" style={styles.sectionTitle}>קריאות אחרונות</Text>
        {recentRequests.map((req: any) => (
          <Card
            key={req._id}
            style={styles.requestCard}
            onPress={() => navigation.navigate('ServiceRequestDetail', { id: req._id })}
          >
            <Card.Content>
              <View style={styles.requestHeader}>
                <Text variant="titleSmall" style={{ flex: 1 }}>{req.title}</Text>
                <Chip
                  compact
                  textStyle={{ fontSize: 11, color: 'white' }}
                  style={{ backgroundColor: statusColor(req.status) }}
                >
                  {req.status === 'new' ? 'חדש' :
                   req.status === 'in_progress' ? 'בטיפול' :
                   req.status === 'completed' ? 'הושלם' :
                   req.status === 'rejected' ? 'נדחה' : 'בהמתנה'}
                </Chip>
              </View>
              <Text variant="bodySmall" style={styles.requestDesc} numberOfLines={2}>
                {req.description}
              </Text>
            </Card.Content>
          </Card>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: 20, paddingBottom: 10 },
  greeting: { fontWeight: '700' },
  subtitle: { color: colors.textSecondary, marginTop: 4 },
  cardsRow: { flexDirection: 'row', paddingHorizontal: 16, marginTop: 8 },
  statCard: { borderRadius: 16, elevation: 2 },
  statContent: { alignItems: 'center', paddingVertical: 16 },
  statValue: { fontWeight: '700', marginTop: 8 },
  statLabel: { color: colors.textSecondary, marginTop: 4 },
  quickActions: { padding: 16 },
  sectionTitle: { fontWeight: '600', marginBottom: 12 },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actionButton: { borderRadius: 8 },
  section: { padding: 16 },
  requestCard: { marginBottom: 8, borderRadius: 12 },
  requestHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  requestDesc: { color: colors.textSecondary, marginTop: 4 },
});
