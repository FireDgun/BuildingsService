import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Card, Text, Chip, Button, Divider, ActivityIndicator } from 'react-native-paper';
import { serviceRequestsApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '@buildings-service/shared';
import { colors } from '../../theme';

export default function ServiceRequestDetailScreen({ route }: any) {
  const { id } = route.params;
  const { user } = useAuth();
  const [request, setRequest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    fetchRequest();
  }, [id]);

  const fetchRequest = async () => {
    try {
      const { data } = await serviceRequestsApi.getById(id);
      setRequest(data.data);
    } catch {} finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (status: string) => {
    setUpdating(true);
    try {
      await serviceRequestsApi.updateStatus(id, { status });
      await fetchRequest();
    } catch {} finally {
      setUpdating(false);
    }
  };

  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} />;
  if (!request) return <Text style={styles.empty}>קריאה לא נמצאה</Text>;

  const canUpdateStatus =
    user?.role === UserRole.MAINTENANCE_WORKER ||
    user?.role === UserRole.MANAGEMENT_COMPANY ||
    user?.role === UserRole.COMMITTEE;

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleLarge" style={styles.title}>{request.title}</Text>
          <View style={styles.chips}>
            <Chip compact>{request.category}</Chip>
            <Chip compact style={{ backgroundColor: colors.warning + '30' }}>
              {request.priority === 'low' ? 'נמוכה' : request.priority === 'medium' ? 'בינונית' :
               request.priority === 'high' ? 'גבוהה' : 'דחופה'}
            </Chip>
            <Chip compact style={{ backgroundColor: colors.primary + '30' }}>
              {request.status === 'new' ? 'חדש' : request.status === 'in_progress' ? 'בטיפול' :
               request.status === 'completed' ? 'הושלם' : request.status === 'rejected' ? 'נדחה' : 'בהמתנה'}
            </Chip>
          </View>
          <Divider style={styles.divider} />
          <Text variant="bodyMedium" style={styles.description}>{request.description}</Text>
          <Divider style={styles.divider} />
          <View style={styles.infoRow}>
            <Text variant="bodySmall" style={styles.label}>נפתח בתאריך:</Text>
            <Text variant="bodySmall">{new Date(request.createdAt).toLocaleDateString('he-IL')}</Text>
          </View>
          {request.requestedBy && (
            <View style={styles.infoRow}>
              <Text variant="bodySmall" style={styles.label}>נפתחה ע"י:</Text>
              <Text variant="bodySmall">
                {request.requestedBy.firstName} {request.requestedBy.lastName}
              </Text>
            </View>
          )}
          {request.assignedTo && (
            <View style={styles.infoRow}>
              <Text variant="bodySmall" style={styles.label}>מוקצה ל:</Text>
              <Text variant="bodySmall">
                {request.assignedTo.firstName} {request.assignedTo.lastName}
              </Text>
            </View>
          )}
        </Card.Content>
      </Card>

      {request.statusHistory && request.statusHistory.length > 0 && (
        <Card style={styles.card}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.sectionTitle}>היסטוריית סטטוס</Text>
            {request.statusHistory.map((entry: any, index: number) => (
              <View key={index} style={styles.historyItem}>
                <View style={styles.dot} />
                <View style={{ flex: 1 }}>
                  <Text variant="bodySmall" style={{ fontWeight: '600' }}>{entry.status}</Text>
                  {entry.note && <Text variant="bodySmall" style={{ color: colors.textSecondary }}>{entry.note}</Text>}
                  <Text variant="bodySmall" style={{ color: colors.textSecondary }}>
                    {new Date(entry.changedAt).toLocaleString('he-IL')}
                  </Text>
                </View>
              </View>
            ))}
          </Card.Content>
        </Card>
      )}

      {canUpdateStatus && request.status !== 'completed' && request.status !== 'rejected' && (
        <Card style={styles.card}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.sectionTitle}>עדכון סטטוס</Text>
            <View style={styles.actionsRow}>
              {request.status === 'new' && (
                <Button mode="contained" onPress={() => handleStatusUpdate('in_progress')}
                  loading={updating} disabled={updating} style={styles.actionBtn}>
                  התחל טיפול
                </Button>
              )}
              {request.status === 'in_progress' && (
                <Button mode="contained" onPress={() => handleStatusUpdate('completed')}
                  loading={updating} disabled={updating} style={styles.actionBtn}
                  buttonColor={colors.success}>
                  סיים טיפול
                </Button>
              )}
            </View>
          </Card.Content>
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 16 },
  card: { marginBottom: 12, borderRadius: 12 },
  title: { fontWeight: '700', marginBottom: 8 },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  divider: { marginVertical: 12 },
  description: { lineHeight: 22 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  label: { color: colors.textSecondary, fontWeight: '600' },
  sectionTitle: { fontWeight: '600', marginBottom: 12 },
  historyItem: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12, gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary, marginTop: 4 },
  actionsRow: { flexDirection: 'row', gap: 8 },
  actionBtn: { borderRadius: 8, flex: 1 },
  empty: { textAlign: 'center', marginTop: 40, color: colors.textSecondary },
});
