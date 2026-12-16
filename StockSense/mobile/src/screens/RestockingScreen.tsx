import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ClipboardPlus } from 'lucide-react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { getPalette } from '../theme/colors';
import { StockHealthStatus } from '../shared/types';
import { StockStatusBadge } from '../components/StatusBadge';

export const RestockingScreen: React.FC = () => {
  const { theme, recommendations, createPurchaseOrder } = useMobileApp();
  const palette = getPalette(theme);
  const [filter, setFilter] = useState<'all' | StockHealthStatus>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return recommendations;
    return recommendations.filter((r) => r.status === filter);
  }, [recommendations, filter]);

  const handleDraftPo = async (productId: string) => {
    const rec = recommendations.find((r) => r.product.id === productId);
    if (!rec || rec.suggestedRestockQty <= 0) return;

    const expectedDeliveryDate = new Date(
      Date.now() + Math.max(1, rec.product.leadTimeDays) * 86400000
    )
      .toISOString()
      .slice(0, 10);

    await createPurchaseOrder({
      supplierId: rec.product.supplierId,
      items: [
        {
          productId: rec.product.id,
          productName: rec.product.name,
          sku: rec.product.sku,
          quantity: rec.suggestedRestockQty,
          unitCost: rec.product.purchasePrice,
          totalCost: rec.suggestedRestockQty * rec.product.purchasePrice,
        },
      ],
      expectedDeliveryDate,
      notes: `Mobile Restocking Engine: ${rec.message}`,
      status: 'draft',
    });

    Alert.alert(
      'Draft PO Created',
      `Created draft Purchase Order for +${rec.suggestedRestockQty} ${rec.product.unit} of ${rec.product.name}.`
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.bg }]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterContent}
      >
        {(
          [
            { id: 'all', label: `All (${recommendations.length})` },
            { id: 'out_of_stock', label: 'Out' },
            { id: 'critical', label: 'Critical' },
            { id: 'low', label: 'Low' },
            { id: 'excess', label: 'Excess' },
            { id: 'healthy', label: 'Healthy' },
          ] as const
        ).map((f) => {
          const active = filter === f.id;
          return (
            <TouchableOpacity
              key={f.id}
              onPress={() => setFilter(f.id)}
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

      <FlatList
        data={filtered}
        keyExtractor={(r) => r.product.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item: rec }) => (
          <View
            style={[
              styles.card,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.name, { color: palette.text }]} numberOfLines={1}>
                {rec.product.name}
              </Text>
              <StockStatusBadge status={rec.status} />
            </View>
            <Text style={{ fontSize: 12, color: palette.textMuted, lineHeight: 17 }}>
              {rec.message}
            </Text>

            <View style={styles.metricsRow}>
              <Text style={{ fontSize: 11.5, color: palette.text }}>
                Stock: <Text style={{ fontWeight: '800' }}>{rec.product.quantity}</Text>
                {rec.pendingOrderQty > 0 ? ` (+${rec.pendingOrderQty} PO)` : ''}
              </Text>
              <Text style={{ fontSize: 11.5, color: palette.textMuted }}>
                ADD: {rec.averageDailyDemand}/d • ROP: {rec.reorderPoint}
              </Text>
            </View>

            <View style={styles.footer}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: palette.danger }}>
                {rec.daysUntilStockout !== null
                  ? `Stockout in ${rec.daysUntilStockout}d`
                  : '0 recent demand'}
              </Text>
              {rec.suggestedRestockQty > 0 && (
                <TouchableOpacity
                  onPress={() => handleDraftPo(rec.product.id)}
                  style={[styles.poBtn, { backgroundColor: palette.primary }]}
                >
                  <ClipboardPlus size={14} color="#ffffff" />
                  <Text style={styles.poBtnText}>
                    Draft PO (+{rec.suggestedRestockQty})
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  filterScroll: { maxHeight: 50 },
  filterContent: { paddingHorizontal: 14, gap: 8, alignItems: 'center' },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  listContent: { padding: 14, gap: 10, paddingBottom: 28 },
  card: { borderRadius: 16, borderWidth: 1, padding: 13, gap: 7 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  name: { fontSize: 14.5, fontWeight: '700', flex: 1 },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  poBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
  },
  poBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 12 },
});
