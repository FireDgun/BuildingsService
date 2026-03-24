import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { Card, Text, Chip, FAB, Searchbar } from 'react-native-paper';
import { serviceRequestsApi } from '../../api';
import { colors } from '../../theme';

export default function ServiceRequestsScreen({ navigation }: any) {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const fetchRequests = useCallback(async () => {
    try {
      const { data } = await serviceRequestsApi.getAll({ limit: 50 });
      setRequests(data.data || []);
    } catch {} finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', fetchRequests);
    return unsubscribe;
  }, [navigation, fetchRequests]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchRequests();
    setRefreshing(false);
  };

  const filtered = requests.filter((r) =>
    r.title?.toLowerCase().includes(search.toLowerCase())
  );

  const statusColor = (status: string) => {
    const map: Record<string, string> = {
      new: colors.primary, in_progress: colors.warning,
      completed: colors.success, rejected: colors.error, on_hold: colors.textSecondary,
    };
    return map[status] || colors.textSecondary;
  };

  const statusLabel = (status: string) => {
    const map: Record<string, string> = {
      new: 'חדש', in_progress: 'בטיפול', completed: 'הושלם',
      rejected: 'נדחה', on_hold: 'בהמתנה',
    };
    return map[status] || status;
  };

  const priorityColor = (priority: string) => {
    const map: Record<string, string> = {
      low: colors.textSecondary, medium: colors.primary,
      high: colors.warning, urgent: colors.error,
    };
    return map[priority] || colors.textSecondary;
  };

  const renderItem = ({ item }: { item: any }) => (
    <Card
      style={styles.card}
      onPress={() => navigation.navigate('ServiceRequestDetail', { id: item._id })}
    >
      <Card.Content>
        <View style={styles.row}>
          <Text variant="titleSmall" style={{ flex: 1, fontWeight: '600' }}>{item.title}</Text>
          <Chip compact textStyle={{ fontSize: 10, color: 'white' }}
            style={{ backgroundColor: statusColor(item.status) }}>
            {statusLabel(item.status)}
          </Chip>
        </View>
        <Text variant="bodySmall" style={styles.desc} numberOfLines={2}>{item.description}</Text>
        <View style={styles.row}>
          <Chip compact icon="flag" textStyle={{ fontSize: 10 }}
            style={{ backgroundColor: `${priorityColor(item.priority)}20` }}>
            {item.priority === 'low' ? 'נמוכה' : item.priority === 'medium' ? 'בינונית' :
             item.priority === 'high' ? 'גבוהה' : 'דחופה'}
          </Chip>
          <Text variant="bodySmall" style={styles.date}>
            {new Date(item.createdAt).toLocaleDateString('he-IL')}
          </Text>
        </View>
      </Card.Content>
    </Card>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.title}>קריאות שירות</Text>
        <Searchbar
          placeholder="חיפוש..."
          value={search}
          onChangeText={setSearch}
          style={styles.searchBar}
          inputStyle={{ fontSize: 14 }}
        />
      </View>
      <FlatList
        data={filtered}
        renderItem={renderItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <Text style={styles.empty}>{loading ? 'טוען...' : 'אין קריאות שירות'}</Text>
        }
      />
      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => navigation.navigate('CreateServiceRequest')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: 16, paddingBottom: 8 },
  title: { fontWeight: '700', marginBottom: 12 },
  searchBar: { borderRadius: 12, elevation: 1 },
  list: { padding: 16, paddingTop: 8 },
  card: { marginBottom: 10, borderRadius: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  desc: { color: colors.textSecondary, marginVertical: 8 },
  date: { color: colors.textSecondary },
  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: 40 },
  fab: { position: 'absolute', right: 16, bottom: 16, borderRadius: 16, backgroundColor: colors.primary },
});
