import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CheckCircle2, PackageCheck, Plus, Send, X } from 'lucide-react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { getPalette } from '../theme/colors';
import { PoStatusBadge } from '../components/StatusBadge';
import { PurchaseOrder, PurchaseOrderStatus } from '../shared/types';

export const PurchaseOrdersScreen: React.FC = () => {
  const {
    theme,
    purchaseOrders,
    suppliers,
    products,
    settings,
    createPurchaseOrder,
    updatePurchaseOrderStatus,
  } = useMobileApp();
  const palette = getPalette(theme);
  const currencySymbol = settings.currency === 'USD' ? '$' : '₹';

  const [createOpen, setCreateOpen] = useState(false);
  const [supplierIdx, setSupplierIdx] = useState(0);
  const [productIdx, setProductIdx] = useState(0);
  const [qty, setQty] = useState('25');
  const [notes, setNotes] = useState('');

  const confirmTransition = (
    po: PurchaseOrder,
    nextStatus: PurchaseOrderStatus,
    title: string,
    message: string
  ) => {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        onPress: () => updatePurchaseOrderStatus(po.id, nextStatus),
      },
    ]);
  };

  const handleCreate = async () => {
    const sup = suppliers[supplierIdx];
    const prod = products[productIdx];
    const qtyNum = Math.max(1, Number(qty) || 1);
    if (!sup || !prod) return;

    const expectedDeliveryDate = new Date(
      Date.now() + Math.max(1, sup.leadTimeDays) * 86400000
    )
      .toISOString()
      .slice(0, 10);

    await createPurchaseOrder({
      supplierId: sup.id,
      items: [
        {
          productId: prod.id,
          productName: prod.name,
          sku: prod.sku,
          quantity: qtyNum,
          unitCost: prod.purchasePrice,
          totalCost: qtyNum * prod.purchasePrice,
        },
      ],
      expectedDeliveryDate,
      notes: notes.trim(),
      status: 'draft',
    });
    setCreateOpen(false);
    setNotes('');
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.bg }]}>
      <View style={styles.topRow}>
        <Text style={[styles.countText, { color: palette.textMuted }]}>
          {purchaseOrders.length} Purchase Orders
        </Text>
        <TouchableOpacity
          onPress={() => setCreateOpen(true)}
          style={[styles.createBtn, { backgroundColor: palette.primary }]}
        >
          <Plus size={16} color="#ffffff" />
          <Text style={styles.createBtnText}>Draft PO</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={purchaseOrders}
        keyExtractor={(po) => po.id}
        contentContainerStyle={styles.list}
        renderItem={({ item: po }) => (
          <View
            style={[
              styles.card,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.poNum, { color: palette.text }]}>
                {po.poNumber}
              </Text>
              <PoStatusBadge status={po.status} />
            </View>
            <Text style={{ fontSize: 12.5, color: palette.textMuted }}>
              {po.supplierName} • Expected: {po.expectedDeliveryDate}
            </Text>

            {po.items.map((item) => (
              <View
                key={`${po.id}-${item.productId}`}
                style={[styles.itemBox, { backgroundColor: palette.cardAlt }]}
              >
                <Text style={{ fontSize: 12.5, fontWeight: '600', color: palette.text }}>
                  {item.productName}
                </Text>
                <Text style={{ fontSize: 12, color: palette.textMuted }}>
                  {item.quantity} × {currencySymbol}
                  {item.unitCost} = {currencySymbol}
                  {item.totalCost.toLocaleString()}
                </Text>
              </View>
            ))}

            <View style={styles.rowBetween}>
              <Text style={{ fontSize: 14, fontWeight: '800', color: palette.text }}>
                Total: {currencySymbol}
                {po.totalAmount.toLocaleString()}
              </Text>

              <View style={styles.actionsRow}>
                {po.status === 'draft' && (
                  <TouchableOpacity
                    onPress={() =>
                      confirmTransition(
                        po,
                        'pending_approval',
                        'Submit for Approval',
                        `Submit ${po.poNumber} for admin approval?`
                      )
                    }
                    style={[styles.actBtn, { backgroundColor: '#d97706' }]}
                  >
                    <Send size={13} color="#ffffff" />
                    <Text style={styles.actText}>Submit</Text>
                  </TouchableOpacity>
                )}

                {(po.status === 'draft' || po.status === 'pending_approval') && (
                  <TouchableOpacity
                    onPress={() =>
                      confirmTransition(
                        po,
                        'ordered',
                        'Approve & Place Order',
                        `Confirm approval of ${po.poNumber} for ${currencySymbol}${po.totalAmount.toLocaleString()}?`
                      )
                    }
                    style={[styles.actBtn, { backgroundColor: '#2563eb' }]}
                  >
                    <CheckCircle2 size={13} color="#ffffff" />
                    <Text style={styles.actText}>Approve</Text>
                  </TouchableOpacity>
                )}

                {po.status === 'ordered' && (
                  <TouchableOpacity
                    onPress={() =>
                      confirmTransition(
                        po,
                        'received',
                        'Receive Shipment',
                        `Confirm receipt of ${po.poNumber}? Stock quantities will increment automatically.`
                      )
                    }
                    style={[styles.actBtn, { backgroundColor: '#059669' }]}
                  >
                    <PackageCheck size={13} color="#ffffff" />
                    <Text style={styles.actText}>Receive</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        )}
      />

      <Modal visible={createOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: palette.text }}>
                Create Draft PO
              </Text>
              <TouchableOpacity onPress={() => setCreateOpen(false)}>
                <X size={20} color={palette.textMuted} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() =>
                setSupplierIdx((i) => (i + 1) % Math.max(1, suppliers.length))
              }
              style={[
                styles.cycleBtn,
                { backgroundColor: palette.cardAlt, borderColor: palette.border },
              ]}
            >
              <Text style={{ fontSize: 11, color: palette.textMuted }}>
                Tap to cycle Supplier
              </Text>
              <Text style={{ fontSize: 13.5, fontWeight: '700', color: palette.text }}>
                {suppliers[supplierIdx]?.name ?? 'No suppliers'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() =>
                setProductIdx((i) => (i + 1) % Math.max(1, products.length))
              }
              style={[
                styles.cycleBtn,
                { backgroundColor: palette.cardAlt, borderColor: palette.border },
              ]}
            >
              <Text style={{ fontSize: 11, color: palette.textMuted }}>
                Tap to cycle Product
              </Text>
              <Text style={{ fontSize: 13.5, fontWeight: '700', color: palette.text }}>
                {products[productIdx]?.name ?? 'No products'}
              </Text>
            </TouchableOpacity>

            <TextInput
              value={qty}
              onChangeText={setQty}
              keyboardType="numeric"
              placeholder="Order Quantity"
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
              value={notes}
              onChangeText={setNotes}
              placeholder="Notes (optional)"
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
              onPress={handleCreate}
              style={[styles.saveBtn, { backgroundColor: palette.primary }]}
            >
              <Text style={{ color: '#ffffff', fontWeight: '700' }}>
                Create Draft PO
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 4,
  },
  countText: { fontSize: 13, fontWeight: '600' },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 11,
  },
  createBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 12.5 },
  list: { padding: 14, gap: 10, paddingBottom: 28 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 9 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  poNum: { fontSize: 15, fontWeight: '800' },
  itemBox: { borderRadius: 10, padding: 9, gap: 2 },
  actionsRow: { flexDirection: 'row', gap: 6 },
  actBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
  },
  actText: { color: '#ffffff', fontWeight: '700', fontSize: 11.5 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.7)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: { borderRadius: 18, borderWidth: 1, padding: 18, gap: 12 },
  cycleBtn: { borderRadius: 12, borderWidth: 1, padding: 11, gap: 2 },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  saveBtn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
});
