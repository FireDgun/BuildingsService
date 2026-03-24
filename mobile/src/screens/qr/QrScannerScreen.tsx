import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { Text, Button, Card, SegmentedButtons } from 'react-native-paper';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { qrScansApi } from '../../api';
import { colors } from '../../theme';

export default function QrScannerScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [scanType, setScanType] = useState<string>('check_in');
  const [lastScan, setLastScan] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text variant="bodyLarge" style={{ marginBottom: 16, textAlign: 'center' }}>
          נדרשת הרשאת מצלמה לסריקת קודי QR
        </Text>
        <Button mode="contained" onPress={requestPermission}>
          אשר גישה למצלמה
        </Button>
      </View>
    );
  }

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (scanned || submitting) return;
    setScanned(true);
    setSubmitting(true);

    try {
      await qrScansApi.create({ qrCode: data, scanType });
      setLastScan(data);
      Alert.alert(
        'סריקה הצליחה',
        `סריקת ${scanType === 'check_in' ? 'כניסה' : scanType === 'check_out' ? 'יציאה' : 'ביקורת'} נרשמה בהצלחה`,
        [{ text: 'אישור' }]
      );
    } catch (err: any) {
      Alert.alert('שגיאה', err.response?.data?.message || 'שגיאה בסריקה');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.title}>סריקת QR</Text>
        <SegmentedButtons
          value={scanType}
          onValueChange={setScanType}
          buttons={[
            { value: 'check_in', label: 'כניסה' },
            { value: 'check_out', label: 'יציאה' },
            { value: 'inspection', label: 'ביקורת' },
          ]}
          style={styles.segments}
        />
      </View>

      <View style={styles.cameraContainer}>
        <CameraView
          style={styles.camera}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        />
        <View style={styles.overlay}>
          <View style={styles.scanFrame} />
        </View>
      </View>

      {scanned && (
        <Card style={styles.resultCard}>
          <Card.Content>
            <Text variant="bodyMedium" style={{ textAlign: 'center', marginBottom: 8 }}>
              {lastScan ? 'הסריקה נרשמה בהצלחה' : 'סריקה נכשלה'}
            </Text>
            <Button mode="contained" onPress={() => setScanned(false)}>
              סרוק שוב
            </Button>
          </Card.Content>
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  header: { padding: 16 },
  title: { fontWeight: '700', marginBottom: 12 },
  segments: { marginBottom: 8 },
  cameraContainer: { flex: 1, position: 'relative', margin: 16, borderRadius: 16, overflow: 'hidden' },
  camera: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  scanFrame: { width: 250, height: 250, borderWidth: 3, borderColor: colors.primary, borderRadius: 16 },
  resultCard: { margin: 16, borderRadius: 12 },
});
