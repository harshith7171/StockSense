import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowDownRight,
  ArrowUpRight,
  Camera,
  ChevronDown,
  SlidersHorizontal,
} from 'lucide-react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { getPalette } from '../theme/colors';
import { TransactionType } from '../shared/types';
import { BarcodeScannerModal } from '../components/BarcodeScannerModal';

export const StockScreen: React.FC = () => {
  const { theme, products, transactions, recordStockMovement } = useMobileApp();
  const palette = getPalette(theme);

  const [selectedProductId, setSelectedProductId] = useState(
    products[0]?.id ?? ''
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [type, setType] = useState<TransactionType>('out');
  const [quantity, setQuantity] = useState('1');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? products[0],
    [products, selectedProductId]
  );

  const handleCommit = async () => {
    if (!selectedProduct) return;
    const qtyNum = Number(quantity);
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      Alert.alert('Invalid Quantity', 'Please enter a positive number.');
      return;
    }

    setSubmitting(true);
    try {
      await recordStockMovement({
        productId: selectedProduct.id,
        type,
        quantity: qtyNum,
        reason:
          reason.trim() ||
          (type === 'in'
            ? 'Mobile incoming stock'
            : type === 'out'
              ? 'Mobile sale / dispatch'
              : 'Mobile cycle-count adjustment'),
      });
      setReason('');
      setQuantity('1');
      Alert.alert('Stock Updated', `${selectedProduct.name} updated.`);
    } catch (err) {
      Alert.alert(
        'Transaction Blocked',
        err instanceof Error ? err.message : 'Unable to commit movement.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.bg }]}
      contentContainerStyle={styles.content}
    >
      {/* Entry Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <View style={styles.headerRow}>
          <Text style={[styles.cardTitle, { color: palette.text }]}>
            Record Stock Movement
          </Text>
          <TouchableOpacity
            onPress={() => setScannerOpen(true)}
            style={[
              styles.scanBtn,
              { backgroundColor: palette.cardAlt, borderColor: palette.border },
            ]}
          >
            <Camera size={15} color={palette.accent} />
            <Text style={{ fontSize: 12, fontWeight: '600', color: palette.text }}>
              Scan
            </Text>
          </TouchableOpacity>
        </View>

        {/* Product Picker */}
        <TouchableOpacity
          onPress={() => setPickerOpen(true)}
          style={[
            styles.pickerBtn,
            { backgroundColor: palette.cardAlt, borderColor: palette.border },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.pickerName, { color: palette.text }]}>
              {selectedProduct?.name ?? 'Select Product'}
            </Text>
            {selectedProduct && (
              <Text style={{ fontSize: 11.5, color: palette.textMuted }}>
                Available: {selectedProduct.quantity} {selectedProduct.unit}
              </Text>
            )}
          </View>
          <ChevronDown size={18} color={palette.textMuted} />
        </TouchableOpacity>

        {/* Movement Type */}
        <View style={styles.typeRow}>
          {(
            [
              { id: 'in', label: 'Incoming' },
              { id: 'out', label: 'Outgoing' },
              { id: 'adjustment', label: 'Set Exact' },
            ] as const
          ).map((item) => {
            const active = type === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                onPress={() => setType(item.id)}
                style={[
                  styles.typeBtn,
                  {
                    backgroundColor: active ? palette.primary : palette.cardAlt,
                    borderColor: active ? palette.primary : palette.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: '700',
                    color: active ? '#ffffff' : palette.textMuted,
                  }}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TextInput
          value={quantity}
          onChangeText={setQuantity}
          keyboardType="numeric"
          placeholder="Quantity"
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

        <TextInput
          value={reason}
          onChangeText={setReason}
          placeholder="Reason (e.g. Counter sale, Supplier delivery)"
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
          onPress={handleCommit}
          disabled={submitting || !selectedProduct}
          style={[
            styles.commitBtn,
            { backgroundColor: palette.primary, opacity: submitting ? 0.6 : 1 },
          ]}
        >
          <Text style={styles.commitText}>
            {submitting ? 'Recording...' : 'Commit Stock Transaction'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Ledger */}
      <View
        style={[
          styles.card,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: palette.text }]}>
          Recent Transaction Ledger
        </Text>
        <View style={{ gap: 8 }}>
          {transactions.slice(0, 30).map((tx) => (
            <View
              key={tx.id}
              style={[
                styles.txRow,
                { backgroundColor: palette.cardAlt, borderColor: palette.border },
              ]}
            >
              <View style={styles.txLeft}>
                {tx.type === 'in' ? (
                  <ArrowDownRight size={17} color={palette.success} />
                ) : tx.type === 'out' ? (
                  <ArrowUpRight size={17} color={palette.danger} />
                ) : (
                  <SlidersHorizontal size={17} color={palette.accent} />
                )}
                <View style={{ flex: 1 }}>
                  <Text
                    style={{ fontSize: 13, fontWeight: '700', color: palette.text }}
                    numberOfLines={1}
                  >
                    {tx.productName}
                  </Text>
                  <Text
                    style={{ fontSize: 11, color: palette.textMuted }}
                    numberOfLines={1}
                  >
                    {tx.reason} • {new Date(tx.timestamp).toLocaleDateString()}
                  </Text>
                </View>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text
                  style={{
                    fontWeight: '800',
                    fontSize: 13,
                    color:
                      tx.type === 'in'
                        ? palette.success
                        : tx.type === 'out'
                          ? palette.danger
                          : palette.accent,
                  }}
                >
                  {tx.type === 'in' ? '+' : tx.type === 'out' ? '-' : '='}
                  {tx.quantity}
                </Text>
                <Text style={{ fontSize: 11, color: palette.textMuted }}>
                  {tx.previousQuantity} → {tx.newQuantity}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Product Selector Modal */}
      <Modal visible={pickerOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.cardTitle, { color: palette.text }]}>
              Select Product
            </Text>
            <ScrollView style={{ maxHeight: 380 }}>
              {products.map((p) => (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => {
                    setSelectedProductId(p.id);
                    setPickerOpen(false);
                  }}
                  style={[styles.pickItem, { borderBottomColor: palette.border }]}
                >
                  <Text style={{ fontWeight: '600', color: palette.text }}>
                    {p.name}
                  </Text>
                  <Text style={{ fontSize: 12, color: palette.textMuted }}>
                    {p.quantity} {p.unit} • {p.sku}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              onPress={() => setPickerOpen(false)}
              style={[styles.closePicker, { backgroundColor: palette.cardAlt }]}
            >
              <Text style={{ color: palette.text, fontWeight: '600' }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <BarcodeScannerModal
        visible={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={(code) => {
          const match = products.find((p) => p.barcode === code || p.sku === code);
          if (match) {
            setSelectedProductId(match.id);
            Alert.alert('Product Selected', `${match.name} (${match.quantity} ${match.unit})`);
          } else {
            Alert.alert('Not Found', `No product matched barcode ${code}`);
          }
        }}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 14, gap: 14, paddingBottom: 28 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 11 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  scanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  pickerName: { fontSize: 14, fontWeight: '700' },
  typeRow: { flexDirection: 'row', gap: 8 },
  typeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  commitBtn: {
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  commitText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },
  txRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  txLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.7)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 10 },
  pickItem: { paddingVertical: 11, borderBottomWidth: 1 },
  closePicker: { paddingVertical: 11, borderRadius: 12, alignItems: 'center' },
});
