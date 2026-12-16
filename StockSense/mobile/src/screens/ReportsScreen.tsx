import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Download } from 'lucide-react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { getPalette } from '../theme/colors';
import { BarChartSvg } from '../components/BarChartSvg';

export const ReportsScreen: React.FC = () => {
  const { theme, products, transactions, recommendations, settings } =
    useMobileApp();
  const palette = getPalette(theme);
  const currencySymbol = settings.currency === 'USD' ? '$' : '₹';

  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('weekly');

  const valuation = useMemo(() => {
    let cost = 0;
    let retail = 0;
    for (const p of products) {
      cost += p.quantity * p.purchasePrice;
      retail += p.quantity * p.sellingPrice;
    }
    return { cost, retail, margin: retail - cost };
  }, [products]);

  const movementSummary = useMemo(() => {
    const buckets = new Map<
      string,
      { label: string; incoming: number; outgoing: number }
    >();

    for (const tx of transactions) {
      const d = new Date(tx.timestamp);
      let key = tx.timestamp.slice(5, 10);
      if (period === 'weekly') {
        const ws = new Date(d);
        ws.setUTCDate(d.getUTCDate() - d.getUTCDay());
        key = `W${ws.toISOString().slice(5, 10)}`;
      } else if (period === 'monthly') {
        key = tx.timestamp.slice(0, 7);
      }
      const entry = buckets.get(key) ?? { label: key, incoming: 0, outgoing: 0 };
      if (tx.type === 'in') entry.incoming += tx.quantity;
      if (tx.type === 'out') entry.outgoing += tx.quantity;
      buckets.set(key, entry);
    }
    return Array.from(buckets.values()).reverse().slice(-10);
  }, [transactions, period]);

  const fastMoving = useMemo(
    () =>
      [...recommendations]
        .sort((a, b) => b.averageDailyDemand - a.averageDailyDemand)
        .slice(0, 5),
    [recommendations]
  );

  const slowMoving = useMemo(
    () =>
      [...recommendations]
        .sort((a, b) => a.averageDailyDemand - b.averageDailyDemand)
        .slice(0, 5),
    [recommendations]
  );

  const handleExportCsv = async () => {
    try {
      const header = 'SKU,Product,Category,Stock,Status,AvgDailyDemand,CostValue,RetailValue';
      const rows = recommendations.map((r) =>
        [
          r.product.sku,
          `"${r.product.name.replace(/"/g, '""')}"`,
          `"${r.product.category}"`,
          r.product.quantity,
          r.status,
          r.averageDailyDemand,
          r.product.quantity * r.product.purchasePrice,
          r.product.quantity * r.product.sellingPrice,
        ].join(',')
      );
      const csv = [header, ...rows].join('\n');
      const file = new File(Paths.cache, 'stocksense-inventory-report.csv');
      file.create({ overwrite: true });
      file.write(csv);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: 'text/csv',
          dialogTitle: 'Export StockSense Inventory Report',
        });
      } else {
        Alert.alert('Saved CSV', `Report written to ${file.uri}`);
      }
    } catch (err) {
      Alert.alert(
        'Export Error',
        err instanceof Error ? err.message : 'Unable to export CSV.'
      );
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.bg }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.topRow}>
        <View style={styles.segRow}>
          {(['daily', 'weekly', 'monthly'] as const).map((p) => {
            const active = period === p;
            return (
              <TouchableOpacity
                key={p}
                onPress={() => setPeriod(p)}
                style={[
                  styles.segBtn,
                  {
                    backgroundColor: active ? palette.primary : palette.card,
                    borderColor: active ? palette.primary : palette.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    textTransform: 'capitalize',
                    color: active ? '#ffffff' : palette.textMuted,
                  }}
                >
                  {p}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <TouchableOpacity
          onPress={handleExportCsv}
          style={[styles.exportBtn, { backgroundColor: palette.primary }]}
        >
          <Download size={14} color="#ffffff" />
          <Text style={{ color: '#ffffff', fontSize: 12, fontWeight: '700' }}>
            Export CSV
          </Text>
        </TouchableOpacity>
      </View>

      {/* Valuation */}
      <View style={styles.valGrid}>
        <View
          style={[
            styles.valCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <Text style={{ fontSize: 11, color: palette.textMuted }}>Cost Value</Text>
          <Text style={{ fontSize: 16, fontWeight: '800', color: palette.text }}>
            {currencySymbol}
            {valuation.cost.toLocaleString()}
          </Text>
        </View>
        <View
          style={[
            styles.valCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <Text style={{ fontSize: 11, color: palette.textMuted }}>Retail Value</Text>
          <Text style={{ fontSize: 16, fontWeight: '800', color: palette.text }}>
            {currencySymbol}
            {valuation.retail.toLocaleString()}
          </Text>
        </View>
        <View
          style={[
            styles.valCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <Text style={{ fontSize: 11, color: palette.textMuted }}>Gross Margin</Text>
          <Text style={{ fontSize: 16, fontWeight: '800', color: palette.success }}>
            {currencySymbol}
            {valuation.margin.toLocaleString()}
          </Text>
        </View>
      </View>

      {/* Chart */}
      <View
        style={[
          styles.card,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: palette.text }]}>
          Incoming vs Outgoing ({period.toUpperCase()})
        </Text>
        <BarChartSvg data={movementSummary} />
      </View>

      {/* Fast & Slow Movers */}
      <View
        style={[
          styles.card,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: palette.success }]}>
          Fast-Moving Products
        </Text>
        {fastMoving.map((r) => (
          <View
            key={r.product.id}
            style={[styles.rankRow, { backgroundColor: palette.cardAlt }]}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '600', color: palette.text, flex: 1 }}>
              {r.product.name}
            </Text>
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: palette.text }}>
              {r.averageDailyDemand}/d
            </Text>
          </View>
        ))}
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: palette.warning }]}>
          Slow-Moving Products
        </Text>
        {slowMoving.map((r) => (
          <View
            key={r.product.id}
            style={[styles.rankRow, { backgroundColor: palette.cardAlt }]}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '600', color: palette.text, flex: 1 }}>
              {r.product.name}
            </Text>
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: palette.text }}>
              {r.averageDailyDemand}/d
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 14, gap: 12, paddingBottom: 28 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  segRow: { flexDirection: 'row', gap: 6 },
  segBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
  },
  valGrid: { flexDirection: 'row', gap: 8 },
  valCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 11,
    gap: 3,
  },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  rankRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 9,
    borderRadius: 10,
  },
});
