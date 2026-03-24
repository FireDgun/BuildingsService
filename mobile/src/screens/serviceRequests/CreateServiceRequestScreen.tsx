import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { TextInput, Button, SegmentedButtons, Text } from 'react-native-paper';
import { serviceRequestsApi } from '../../api';
import { colors } from '../../theme';

const CATEGORIES = [
  { value: 'plumbing', label: 'אינסטלציה' },
  { value: 'electrical', label: 'חשמל' },
  { value: 'elevator', label: 'מעלית' },
  { value: 'cleaning', label: 'ניקיון' },
  { value: 'security', label: 'אבטחה' },
  { value: 'gardening', label: 'גינון' },
  { value: 'general', label: 'כללי' },
  { value: 'other', label: 'אחר' },
];

const PRIORITIES = [
  { value: 'low', label: 'נמוכה' },
  { value: 'medium', label: 'בינונית' },
  { value: 'high', label: 'גבוהה' },
  { value: 'urgent', label: 'דחופה' },
];

export default function CreateServiceRequestScreen({ navigation }: any) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('general');
  const [priority, setPriority] = useState('medium');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('שגיאה', 'אנא הזן כותרת');
      return;
    }
    if (!description.trim()) {
      Alert.alert('שגיאה', 'אנא הזן תיאור');
      return;
    }

    setLoading(true);
    try {
      await serviceRequestsApi.create({ title, description, category, priority });
      Alert.alert('הצלחה', 'הקריאה נוצרה בהצלחה', [
        { text: 'אישור', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Alert.alert('שגיאה', err.response?.data?.message || 'שגיאה ביצירת הקריאה');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <TextInput
        label="כותרת"
        value={title}
        onChangeText={setTitle}
        mode="outlined"
        style={styles.input}
      />

      <TextInput
        label="תיאור"
        value={description}
        onChangeText={setDescription}
        mode="outlined"
        multiline
        numberOfLines={4}
        style={styles.input}
      />

      <Text variant="titleSmall" style={styles.sectionLabel}>קטגוריה</Text>
      <View style={styles.chipRow}>
        {CATEGORIES.map((cat) => (
          <Button
            key={cat.value}
            mode={category === cat.value ? 'contained' : 'outlined'}
            compact
            onPress={() => setCategory(cat.value)}
            style={styles.chip}
            labelStyle={{ fontSize: 12 }}
          >
            {cat.label}
          </Button>
        ))}
      </View>

      <Text variant="titleSmall" style={styles.sectionLabel}>דחיפות</Text>
      <SegmentedButtons
        value={priority}
        onValueChange={setPriority}
        buttons={PRIORITIES}
        style={styles.input}
      />

      <Button
        mode="contained"
        onPress={handleSubmit}
        loading={loading}
        disabled={loading}
        style={styles.submitBtn}
        contentStyle={{ paddingVertical: 8 }}
      >
        שלח קריאה
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 16 },
  input: { marginBottom: 16 },
  sectionLabel: { fontWeight: '600', marginBottom: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 16 },
  chip: { borderRadius: 8 },
  submitBtn: { marginTop: 8, borderRadius: 8 },
});
