import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { Card, Text, Chip, Divider } from 'react-native-paper';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { committeeApi } from '../../api';
import { colors } from '../../theme';

export default function CommitteeScreen() {
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchMessages = async () => {
    try {
      const { data } = await committeeApi.getMessages({ limit: 50 });
      setMessages(data.data || []);
    } catch {} finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchMessages(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchMessages();
    setRefreshing(false);
  };

  const renderItem = ({ item }: { item: any }) => (
    <Card style={styles.card} onPress={() => committeeApi.markMessageRead(item._id)}>
      <Card.Content>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <View style={styles.row}>
              <Text variant="titleSmall" style={{ fontWeight: '700', flex: 1 }}>{item.title}</Text>
              {item.isPinned && (
                <MaterialIcons name="push-pin" size={16} color={colors.warning} />
              )}
            </View>
            {item.authorId && (
              <Text variant="bodySmall" style={styles.author}>
                {item.authorId.firstName} {item.authorId.lastName}
              </Text>
            )}
          </View>
        </View>
        <Text variant="bodyMedium" style={styles.body} numberOfLines={4}>{item.body}</Text>
        <View style={styles.footer}>
          <Chip compact textStyle={{ fontSize: 10 }}>{item.category || 'כללי'}</Chip>
          <Text variant="bodySmall" style={{ color: colors.textSecondary }}>
            {new Date(item.createdAt).toLocaleDateString('he-IL')}
          </Text>
        </View>
      </Card.Content>
    </Card>
  );

  const pinned = messages.filter((m) => m.isPinned);
  const regular = messages.filter((m) => !m.isPinned);
  const sorted = [...pinned, ...regular];

  return (
    <View style={styles.container}>
      <FlatList
        data={sorted}
        renderItem={renderItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <Text style={styles.empty}>{loading ? 'טוען...' : 'אין הודעות'}</Text>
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
  author: { color: colors.textSecondary, marginTop: 2 },
  body: { marginVertical: 8, lineHeight: 22 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: 40 },
});
