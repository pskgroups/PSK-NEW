import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Full-screen QR code scanner used by the GRN documents step
 * (e-way bill QR). Calls onScanned(rawString) once per open.
 */
export interface QRScannerProps {
  onScanned: (data: string) => void;
  onClose?: () => void;
}

export default function QRScanner({ onScanned, onClose }: QRScannerProps) {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [done, setDone] = useState(false);

  return (
    <View style={styles.container}>
      {permission?.granted ? (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={({ data }) => {
            if (done) return;
            setDone(true);
            onScanned(String(data ?? ''));
          }}
        />
      ) : (
        <View style={styles.permissionBox}>
          <Ionicons name="camera-outline" size={48} color="#9ca3af" />
          <Text style={styles.permissionText}>
            Camera permission is needed to scan the QR code.
          </Text>
          <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
            <Text style={styles.permissionBtnText}>Allow Camera</Text>
          </TouchableOpacity>
        </View>
      )}

      {permission?.granted && (
        <View style={styles.overlay} pointerEvents="none">
          <Text style={styles.hint}>Point the camera at the QR code on the E-way Bill</Text>
          <View style={styles.frame} />
        </View>
      )}

      {onClose && (
        <TouchableOpacity
          style={[styles.closeBtn, { top: insets.top + 12 }]}
          onPress={onClose}
        >
          <Ionicons name="close" size={26} color="#fff" />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  overlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 18 },
  hint: { color: '#fff', fontSize: 14, textAlign: 'center', paddingHorizontal: 30 },
  frame: { width: 240, height: 240, borderWidth: 3, borderColor: '#22c55e', borderRadius: 16 },
  closeBtn: { position: 'absolute', right: 16, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 20, padding: 8 },
  permissionBox: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 30 },
  permissionText: { color: '#e5e7eb', fontSize: 14, textAlign: 'center' },
  permissionBtn: { backgroundColor: '#003366', borderRadius: 10, paddingHorizontal: 20, paddingVertical: 12 },
  permissionBtnText: { color: '#fff', fontWeight: '600' },
});
