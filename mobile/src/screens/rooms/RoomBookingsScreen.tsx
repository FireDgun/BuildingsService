import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, Alert } from 'react-native';
import { Card, Text, Button, Chip } from 'react-native-paper';
import { roomBookingsApi } from '../../api';
import { colors } from '../../theme';

export default function RoomBookingsScreen() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchBookings = async () => {
    try {
      const { data } = await roomBookingsApi.getAll({ limit: 50 });
      setBookings(data.data || []);
    } catch {} finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchBookings(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchBookings();
    setRefreshing(false);
  };

  const handleCancel = async (id: string) => {
    Alert.alert('ביטול הזמנה', 'האם אתה בטוח?', [
      { text: 'לא', style: 'cancel' },
      {
        text: 'כן, בטל',
        style: 'destructive',
        onPress: async () => {
          try {
            await roomBookingsApi.cancel(id);
            await fetchBookings();
          } catch (err: any) {
            Alert.alert('שגיאה', err.response?.data?.message || 'שגיאה בביטול');
          }
        },
      },
    ]);
  };

  const statusColor = (status: string) => ({
    pending: colors.warning, approved: colors.success,
    rejected: colors.error, cancelled: colors.textSecondary,
  }[status] || colors.textSecondary);

  const statusLabel = (status: string) => ({
    pending: 'ממתין', approved: 'מאושר',
    rejected: 'נדחה', cancelled: 'בוטל',
  }[status] || status);

  const renderItem = ({ item }: { item: any }) => (
    <Card style={styles.card}>
      <Card.Content>
        <View style={styles.row}>
          <Text variant="titleSmall" style={{ flex: 1, fontWeight: '600' }}>
            {item.roomId?.name || item.title || 'הזמנת חדר'}
          </Text>
          <Chip compact textStyle={{ fontSize: 10, color: 'white' }}
            style={{ backgroundColor: statusColor(item.status) }}>
            {statusLabel(item.status)}
          </Chip>
        </View>
        <View style={styles.details}>
          <Text variant="bodySmall">{new Date(item.date).toLocaleDateString('he-IL')}</Text>
          <Text variant="bodySmall">{item.startTime} - {item.endTime}</Text>
        </View>
        {(item.status === 'pending' || item.status === 'approved') && (
          <Button compact mode="text" textColor={colors.error} onPress={() => handleCancel(item._id)}>
            בטל הזמנה
          </Button>
        )}
      </Card.Content>
    </Card>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={bookings}
        renderItem={renderItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <Text style={styles.empty}>{loading ? 'טוען...' : 'אין הזמנות'}</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { padding: 16 },
  card: { marginBottom: 10, borderRadius: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  details: { flexDirection: 'row', gap: 16, marginTop: 8, marginBottom: 4 },
  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: 40 },
});
