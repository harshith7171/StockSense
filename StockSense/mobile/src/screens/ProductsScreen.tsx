import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Camera, Edit2, Plus, Search, Trash2, X } from 'lucide-react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { getPalette } from '../theme/colors';
import { Product, StockHealthStatus } from '../shared/types';
import { StockStatusBadge } from '../components/StatusBadge';
import { BarcodeScannerModal } from '../components/BarcodeScannerModal';

export const ProductsScreen: React.FC = () => {
  const {
    theme,
    products,
    recommendations,
    suppliers,
    settings,
    addProduct,
    updateProduct,
    deleteProduct,
  } = useMobileApp();
  const palette = getPalette(theme);
  const currencySymbol = settings.currency === 'USD' ? '$' : '₹';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | StockHealthStatus>('all');
  const [scannerOpen, setScannerOpen] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [category, setCategory] = useState('Groceries & Staples');
  const [quantity, setQuantity] = useState('20');
  const [purchasePrice, setPurchasePrice] = useState('50');
  const [sellingPrice, setSellingPrice] = useState('75');
  const [minThreshold, setMinThreshold] = useState('15');
  const [maxThreshold, setMaxThreshold] = useState('120');
  const [safetyStock, setSafetyStock] = useState('8');
  const [unit, setUnit] = useState('units');

  const statusMap = useMemo(() => {
    const map = new Map<string, StockHealthStatus>();
    for (const r of recommendations) map.set(r.product.id, r.status);
    return map;
  }, [recommendations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q);
      const st = statusMap.get(p.id) ?? 'healthy';
      const matchesS = statusFilter === 'all' || st === statusFilter;
      return matchesQ && matchesS;
    });
  }, [products, search, statusFilter, statusMap]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setSku('');
    setBarcode(`890${Date.now().toString().slice(-10)}`);
    setCategory('Groceries & Staples');
    setQuantity('20');
    setPurchasePrice('50');
    setSellingPrice('75');
    setMinThreshold('15');
    setMaxThreshold('120');
    setSafetyStock('8');
    setUnit('units');
    setFormOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setName(p.name);
    setSku(p.sku);
    setBarcode(p.barcode);
    setCategory(p.category);
    setQuantity(String(p.quantity));
    setPurchasePrice(String(p.purchasePrice));
    setSellingPrice(String(p.sellingPrice));
    setMinThreshold(String(p.minThreshold));
    setMaxThreshold(String(p.maxThreshold));
    setSafetyStock(String(p.safetyStock));
    setUnit(p.unit);
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!name.trim() || !sku.trim()) {
      Alert.alert('Validation Error', 'Product name and SKU are required.');
      return;
    }
    const sup = suppliers[0];
    const payload = {
      name: name.trim(),
      sku: sku.trim(),
      barcode: barcode.trim(),
      category: category.trim() || 'General',
      quantity: Math.max(0, Number(quantity) || 0),
      purchasePrice: Math.max(0, Number(purchasePrice) || 0),
      sellingPrice: Math.max(0, Number(sellingPrice) || 0),
      minThreshold: Math.max(0, Number(minThreshold) || 0),
      maxThreshold: Math.max(1, Number(maxThreshold) || 100),
      safetyStock: Math.max(0, Number(safetyStock) || 0),
      supplierId: editing?.supplierId ?? sup?.id ?? 'sup-1',
      supplierName: editing?.supplierName ?? sup?.name ?? 'General Supplier',
      leadTimeDays: editing?.leadTimeDays ?? sup?.leadTimeDays ?? 3,
      unit: unit.trim() || 'units',
    };
    if (editing) {
      await updateProduct(editing.id, payload);
    } else {
      await addProduct(payload);
    }
    setFormOpen(false);
  };

  const confirmDelete = (p: Product) => {
    Alert.alert('Delete Product', `Delete "${p.name}" (${p.sku})?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteProduct(p.id),
      },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.bg }]}>
      {/* Top Toolbar */}
      <View style={styles.topBar}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <Search size={16} color={palette.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search name, SKU, barcode..."
            placeholderTextColor={palette.textMuted}
            style={[styles.searchInput, { color: palette.text }]}
          />
        </View>
        <TouchableOpacity
          onPress={() => setScannerOpen(true)}
          style={[
            styles.iconBtn,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <Camera size={18} color={palette.accent} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={openAdd}
          style={[styles.iconBtn, { backgroundColor: palette.primary }]}
        >
          <Plus size={18} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {/* Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterContent}
      >
        {(
          [
            { id: 'all', label: `All (${products.length})` },
            { id: 'out_of_stock', label: 'Out of Stock' },
            { id: 'critical', label: 'Critical' },
            { id: 'low', label: 'Low' },
            { id: 'healthy', label: 'Healthy' },
            { id: 'excess', label: 'Excess' },
          ] as const
        ).map((f) => {
          const active = statusFilter === f.id;
          return (
            <TouchableOpacity
              key={f.id}
              onPress={() => setStatusFilter(f.id)}
              style={[
                styles.pill,
                {
                  backgroundColor: active ? palette.primary : palette.card,
                  borderColor: active ? palette.primary : palette.border,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: active ? '#ffffff' : palette.textMuted,
                }}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Product List */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const status = statusMap.get(item.id) ?? 'healthy';
          return (
            <View
              style={[
                styles.card,
                { backgroundColor: palette.card, borderColor: palette.border },
              ]}
            >
              <View style={styles.cardRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.prodName, { color: palette.text }]}>
                    {item.name}
                  </Text>
                  <Text style={[styles.prodMeta, { color: palette.textMuted }]}>
                    {item.sku} • {item.category}
                  </Text>
                </View>
                <StockStatusBadge status={status} />
              </View>

              <View style={styles.statsRow}>
                <Text style={[styles.statText, { color: palette.text }]}>
                  Stock:{' '}
                  <Text style={{ fontWeight: '800' }}>
                    {item.quantity} {item.unit}
                  </Text>
                </Text>
                <Text style={[styles.statText, { color: palette.textMuted }]}>
                  Cost {currencySymbol}
                  {item.purchasePrice} / Sell {currencySymbol}
                  {item.sellingPrice}
                </Text>
              </View>

              <View style={styles.cardFooter}>
                <Text style={{ fontSize: 11, color: palette.textMuted }}>
                  Min {item.minThreshold} • Safety {item.safetyStock} •{' '}
                  {item.leadTimeDays}d lead
                </Text>
                <View style={styles.actions}>
                  <TouchableOpacity
                    onPress={() => openEdit(item)}
                    style={styles.actionBtn}
                  >
                    <Edit2 size={15} color={palette.accent} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => confirmDelete(item)}
                    style={styles.actionBtn}
                  >
                    <Trash2 size={15} color={palette.danger} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <Text
            style={{
              textAlign: 'center',
              color: palette.textMuted,
              marginTop: 40,
            }}
          >
            No products found.
          </Text>
        }
      />

      {/* Add / Edit Modal */}
      <Modal visible={formOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: palette.text }]}>
                {editing ? 'Edit Product' : 'Add Product'}
              </Text>
              <TouchableOpacity onPress={() => setFormOpen(false)}>
                <X size={20} color={palette.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ gap: 10 }}>
              {[
                { label: 'Product Name', val: name, set: setName },
                { label: 'SKU', val: sku, set: setSku },
                { label: 'Barcode', val: barcode, set: setBarcode },
                { label: 'Category', val: category, set: setCategory },
                { label: 'Quantity', val: quantity, set: setQuantity, num: true },
                { label: 'Unit', val: unit, set: setUnit },
                {
                  label: 'Purchase Price',
                  val: purchasePrice,
                  set: setPurchasePrice,
                  num: true,
                },
                {
                  label: 'Selling Price',
                  val: sellingPrice,
                  set: setSellingPrice,
                  num: true,
                },
                {
                  label: 'Min Threshold',
                  val: minThreshold,
                  set: setMinThreshold,
                  num: true,
                },
                {
                  label: 'Max Threshold',
                  val: maxThreshold,
                  set: setMaxThreshold,
                  num: true,
                },
                {
                  label: 'Safety Stock',
                  val: safetyStock,
                  set: setSafetyStock,
                  num: true,
                },
              ].map((f) => (
                <View key={f.label}>
                  <Text style={[styles.fieldLabel, { color: palette.textMuted }]}>
                    {f.label}
                  </Text>
                  <TextInput
                    value={f.val}
                    onChangeText={f.set}
                    keyboardType={f.num ? 'numeric' : 'default'}
                    style={[
                      styles.fieldInput,
                      {
                        backgroundColor: palette.cardAlt,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                  />
                </View>
              ))}
            </ScrollView>
            <View style={styles.modalFooter}>
              <TouchableOpacity
                onPress={() => setFormOpen(false)}
                style={[
                  styles.modalBtn,
                  { borderColor: palette.border, borderWidth: 1 },
                ]}
              >
                <Text style={{ color: palette.text, fontWeight: '600' }}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSave}
                style={[styles.modalBtn, { backgroundColor: palette.primary }]}
              >
                <Text style={{ color: '#ffffff', fontWeight: '700' }}>
                  {editing ? 'Save' : 'Create'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <BarcodeScannerModal
        visible={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={(code) => {
          setSearch(code);
          const match = products.find((p) => p.barcode === code || p.sku === code);
          if (match) {
            Alert.alert(
              match.name,
              `SKU: ${match.sku}\nStock: ${match.quantity} ${match.unit}`
            );
          }
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    gap: 8,
  },
  searchInput: { flex: 1, paddingVertical: 9, fontSize: 13.5 },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterScroll: { maxHeight: 44 },
  filterContent: { paddingHorizontal: 14, gap: 8, alignItems: 'center' },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  listContent: { padding: 14, gap: 10, paddingBottom: 28 },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
    gap: 8,
  },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  prodName: { fontSize: 14.5, fontWeight: '700' },
  prodMeta: { fontSize: 11.5, marginTop: 2 },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statText: { fontSize: 12.5 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
  },
  actions: { flexDirection: 'row', gap: 12 },
  actionBtn: { padding: 4 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.7)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    maxHeight: '88%',
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 17, fontWeight: '700' },
  fieldLabel: { fontSize: 11.5, fontWeight: '600', marginBottom: 4 },
  fieldInput: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
  },
});
