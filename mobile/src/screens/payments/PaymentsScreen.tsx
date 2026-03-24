import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, Linking, Alert } from 'react-native';
import { Card, Text, Button, Chip } from 'react-native-paper';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { paymentsApi } from '../../api';
import { colors } from '../../theme';

export default function PaymentsScreen() {
  const [payments, setPayments] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [payingId, setPayingId] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      const [paymentsRes, summaryRes] = await Promise.all([
        paymentsApi.getAll({ limit: 50 }),
        paymentsApi.getResidentSummary(),
      ]);
      setPayments(paymentsRes.data.data || []);
      setSummary(summaryRes.data.data);
    } catch {} finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const handlePay = async (paymentId: string) => {
    setPayingId(paymentId);
    try {
      const { data } = await paymentsApi.createProcess(paymentId);
      const url = data.data?.paymentUrl;
      if (url) {
        await Linking.openURL(url);
      } else {
        Alert.alert('שגיאה', 'לא התקבל קישור לתשלום');
      }
    } catch (err: any) {
      Alert.alert('שגיאה', err.response?.data?.message || 'שגיאה ביצירת תהליך תשלום');
    } finally {
      setPayingId(null);
    }
  };

  const statusColor = (status: string) => ({
    pending: colors.warning, processing: colors.primary,
    completed: colors.success, failed: colors.error, refunded: colors.textSecondary,
  }[status] || colors.textSecondary);

  const statusLabel = (status: string) => ({
    pending: 'ממתין', processing: 'בתהליך',
    completed: 'שולם', failed: 'נכשל', refunded: 'הוחזר',
  }[status] || status);

  const renderItem = ({ item }: { item: any }) => (
    <Card style={styles.card}>
      <Card.Content>
        <View style={styles.row}>
          <Text variant="titleSmall" style={{ flex: 1, fontWeight: '600' }}>
            {item.description || 'דמי ועד'}
          </Text>
          <Chip compact textStyle={{ fontSize: 10, color: 'white' }}
            style={{ backgroundColor: statusColor(item.status) }}>
            {statusLabel(item.status)}
          </Chip>
        </View>
        <View style={styles.row}>
          <Text variant="headlineSmall" style={styles.amount}>{item.amount} ₪</Text>
          {item.period && <Text variant="bodySmall" style={styles.period}>{item.period}</Text>}
        </View>
        <View style={styles.row}>
          <Text variant="bodySmall" style={styles.date}>
            יעד: {new Date(item.dueDate).toLocaleDateString('he-IL')}
          </Text>
          {item.paidAt && (
            <Text variant="bodySmall" style={{ color: colors.success }}>
              שולם: {new Date(item.paidAt).toLocaleDateString('he-IL')}
            </Text>
          )}
        </View>
        {item.status === 'pending' && (
          <Button
            mode="contained"
            onPress={() => handlePay(item._id)}
            loading={payingId === item._id}
            disabled={payingId !== null}
            style={styles.payBtn}
            icon="credit-card"
          >
            שלם עכשיו
          </Button>
        )}
      </Card.Content>
    </Card>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.title}>תשלומים</Text>
      </View>

      {summary && (
        <View style={styles.summaryRow}>
          <Card style={[styles.summaryCard, { marginRight: 8 }]}>
            <Card.Content style={styles.summaryContent}>
              <MaterialIcons name="pending-actions" size={24} color={colors.warning} />
              <Text variant="titleMedium" style={{ fontWeight: '700' }}>{summary.pending?.total || 0} ₪</Text>
              <Text variant="bodySmall" style={{ color: colors.textSecondary }}>ממתין</Text>
            </Card.Content>
          </Card>
          <Card style={[styles.summaryCard, { marginLeft: 8 }]}>
            <Card.Content style={styles.summaryContent}>
              <MaterialIcons name="check-circle" size={24} color={colors.success} />
              <Text variant="titleMedium" style={{ fontWeight: '700' }}>{summary.paid?.total || 0} ₪</Text>
              <Text variant="bodySmall" style={{ color: colors.textSecondary }}>שולם</Text>
            </Card.Content>
          </Card>
        </View>
      )}

      <FlatList
        data={payments}
        renderItem={renderItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <Text style={styles.empty}>{loading ? 'טוען...' : 'אין תשלומים'}</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: 16, paddingBottom: 8 },
  title: { fontWeight: '700' },
  summaryRow: { flexDirection: 'row', paddingHorizontal: 16, marginBottom: 8 },
  summaryCard: { flex: 1, borderRadius: 12 },
  summaryContent: { alignItems: 'center', paddingVertical: 12 },
  list: { padding: 16, paddingTop: 8 },
  card: { marginBottom: 10, borderRadius: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  amount: { fontWeight: '700', color: colors.primary },
  period: { color: colors.textSecondary },
  date: { color: colors.textSecondary },
  payBtn: { marginTop: 8, borderRadius: 8 },
  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: 40 },
});
