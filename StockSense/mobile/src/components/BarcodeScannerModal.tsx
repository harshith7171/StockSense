import React, { useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Camera, X } from 'lucide-react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { getPalette } from '../theme/colors';

interface BarcodeScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onDetected: (code: string) => void;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  visible,
  onClose,
  onDetected,
}) => {
  const { theme } = useMobileApp();
  const palette = getPalette(theme);
  const [permission, requestPermission] = useCameraPermissions();
  const [manualCode, setManualCode] = useState('');
  const [scanned, setScanned] = useState(false);

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    if (scanned) return;
    setScanned(true);
    onDetected(data);
    setTimeout(() => setScanned(false), 1200);
    onClose();
  };

  const handleManualLookup = () => {
    const trimmed = manualCode.trim();
    if (!trimmed) return;
    onDetected(trimmed);
    setManualCode('');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Camera size={20} color={palette.accent} />
              <Text style={[styles.title, { color: palette.text }]}>
                Barcode Scanner
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={palette.textMuted} />
            </TouchableOpacity>
          </View>

          <View style={[styles.cameraBox, { borderColor: palette.border }]}>
            {permission?.granted ? (
              <CameraView
                style={StyleSheet.absoluteFill}
                facing="back"
                barcodeScannerSettings={{
                  barcodeTypes: [
                    'ean13',
                    'ean8',
                    'upc_a',
                    'upc_e',
                    'code128',
                    'code39',
                    'qr',
                  ],
                }}
                onBarcodeScanned={handleBarcodeScanned}
              />
            ) : (
              <View style={styles.permissionBox}>
                <Camera size={32} color={palette.textMuted} />
                <Text
                  style={[styles.permText, { color: palette.textMuted }]}
                >
                  Camera permission is needed to scan product barcodes live.
                </Text>
                <TouchableOpacity
                  onPress={requestPermission}
                  style={[styles.permBtn, { backgroundColor: palette.accent }]}
                >
                  <Text style={styles.permBtnText}>Grant Camera Access</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          <Text style={[styles.fallbackLabel, { color: palette.textMuted }]}>
            Manual Barcode Fallback (e.g. 8901001000011)
          </Text>
          <View style={styles.inputRow}>
            <TextInput
              value={manualCode}
              onChangeText={setManualCode}
              placeholder="Enter barcode or SKU..."
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: palette.cardAlt,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
            />
            <TouchableOpacity
              onPress={handleManualLookup}
              style={[styles.lookupBtn, { backgroundColor: palette.primary }]}
            >
              <Text style={styles.lookupBtnText}>Lookup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 4,
  },
  cameraBox: {
    height: 220,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    backgroundColor: '#0f172a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  permissionBox: {
    alignItems: 'center',
    padding: 16,
    gap: 10,
  },
  permText: {
    fontSize: 12,
    textAlign: 'center',
  },
  permBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  permBtnText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 13,
  },
  fallbackLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 14,
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  lookupBtn: {
    borderRadius: 12,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  lookupBtnText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
});
