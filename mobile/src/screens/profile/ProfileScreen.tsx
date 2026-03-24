import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Card, Text, TextInput, Button, Avatar, Chip, Divider } from 'react-native-paper';
import { useAuth } from '../../context/AuthContext';
import { usersApi } from '../../api';
import { colors } from '../../theme';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);

  const roleLabels: Record<string, string> = {
    resident: 'דייר',
    committee: 'ועד בית',
    maintenance_worker: 'עובד תחזוקה',
    management_company: 'חברת ניהול',
    super_admin: 'מנהל על',
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await usersApi.updateMe({ firstName, lastName, phone });
      Alert.alert('הצלחה', 'הפרופיל עודכן בהצלחה');
    } catch (err: any) {
      Alert.alert('שגיאה', err.response?.data?.message || 'שגיאה בעדכון הפרופיל');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('התנתקות', 'האם אתה בטוח שברצונך להתנתק?', [
      { text: 'ביטול', style: 'cancel' },
      { text: 'התנתק', style: 'destructive', onPress: logout },
    ]);
  };

  const initials = `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.title}>פרופיל</Text>
      </View>

      <Card style={styles.card}>
        <Card.Content style={styles.profileHeader}>
          <Avatar.Text
            size={80}
            label={initials}
            style={{ backgroundColor: colors.primary }}
          />
          <Text variant="titleLarge" style={{ fontWeight: '700', marginTop: 12 }}>
            {user?.firstName} {user?.lastName}
          </Text>
          <Text variant="bodyMedium" style={{ color: colors.textSecondary }}>
            {user?.email}
          </Text>
          <Chip compact style={styles.roleChip}>
            {roleLabels[user?.role || ''] || user?.role}
          </Chip>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleMedium" style={styles.sectionTitle}>עריכת פרטים</Text>

          <TextInput
            label="שם פרטי"
            value={firstName}
            onChangeText={setFirstName}
            mode="outlined"
            style={styles.input}
          />
          <TextInput
            label="שם משפחה"
            value={lastName}
            onChangeText={setLastName}
            mode="outlined"
            style={styles.input}
          />
          <TextInput
            label="טלפון"
            value={phone}
            onChangeText={setPhone}
            mode="outlined"
            keyboardType="phone-pad"
            style={styles.input}
          />
          <TextInput
            label="אימייל"
            value={user?.email || ''}
            mode="outlined"
            disabled
            style={styles.input}
          />

          <Button
            mode="contained"
            onPress={handleSave}
            loading={saving}
            disabled={saving}
            style={styles.saveBtn}
          >
            שמור שינויים
          </Button>
        </Card.Content>
      </Card>

      <Button
        mode="outlined"
        onPress={handleLogout}
        icon="logout"
        textColor={colors.error}
        style={styles.logoutBtn}
      >
        התנתק
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: 16, paddingBottom: 8 },
  title: { fontWeight: '700' },
  card: { margin: 16, marginTop: 8, borderRadius: 12 },
  profileHeader: { alignItems: 'center', paddingVertical: 20 },
  roleChip: { marginTop: 8 },
  sectionTitle: { fontWeight: '600', marginBottom: 16 },
  input: { marginBottom: 12 },
  saveBtn: { marginTop: 8, borderRadius: 8 },
  logoutBtn: { margin: 16, borderRadius: 8, borderColor: colors.error },
});
