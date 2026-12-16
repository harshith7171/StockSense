import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Box,
  DollarSign,
  HeartPulse,
  Sparkles,
} from 'lucide-react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { getPalette } from '../theme/colors';
import { t } from '../shared/i18n/translations';
import { StockStatusBadge } from '../components/StatusBadge';
import { BarChartSvg } from '../components/BarChartSvg';
import { AIAssistantModal } from '../components/AIAssistantModal';

export const DashboardScreen: React.FC = () => {
  const {
    theme,
    language,
    isDemoMode,
    business,
    products,
    transactions,
    recommendations,
    healthSummary,
    settings,
  } = useMobileApp();
  const palette = getPalette(theme);
  const [aiOpen, setAiOpen] = useState(false);

  const currencySymbol = settings.currency === 'USD' ? '$' : '₹';

  const totalCostValue = useMemo(
    () => products.reduce((sum, p) => sum + p.quantity * p.purchasePrice, 0),
    [products]
  );

  const movementSeries = useMemo(() => {
    const days: Record<
      string,
      { label: string; incoming: number; outgoing: number }
    > = {};
    const now = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now);
      d.setUTCDate(d.getUTCDate() - i);
      const key = d.toISOString().slice(0, 10);
      days[key] = { label: key.slice(5), incoming: 0, outgoing: 0 };
    }
    for (const tx of transactions) {
      const key = tx.timestamp.slice(0, 10);
      if (!days[key]) continue;
      if (tx.type === 'in') days[key].incoming += tx.quantity;
      if (tx.type === 'out') days[key].outgoing += tx.quantity;
    }
    return Object.values(days);
  }, [transactions]);

  const urgentRecs = recommendations
    .filter(
      (r) =>
        r.status === 'out_of_stock' ||
        r.status === 'critical' ||
        r.status === 'low'
    )
    .slice(0, 4);

  const recentTx = transactions.slice(0, 5);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.bg }]}
      contentContainerStyle={styles.content}
    >
      {isDemoMode && (
        <View
          style={[
            styles.demoBanner,
            {
              backgroundColor: palette.warningBg,
              borderColor: palette.warning + '44',
            },
          ]}
        >
          <Text style={[styles.demoBannerText, { color: palette.warning }]}>
            {t(language, 'demoBanner')}
          </Text>
        </View>
      )}

      {/* Header Row */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: palette.text }]}>
            {t(language, 'nav_dashboard')}
          </Text>
          <Text style={[styles.subtitle, { color: palette.textMuted }]}>
            {business?.name ?? settings.businessName}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => setAiOpen(true)}
          style={[styles.aiBtn, { backgroundColor: palette.primary }]}
        >
          <Sparkles size={15} color="#ffffff" />
          <Text style={styles.aiBtnText}>AI Assistant</Text>
        </TouchableOpacity>
      </View>

      {/* 2x2 KPI Grid */}
      <View style={styles.kpiGrid}>
        <View
          style={[
            styles.kpiCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.kpiTop}>
            <Text style={[styles.kpiLabel, { color: palette.textMuted }]}>
              {t(language, 'totalProducts')}
            </Text>
            <Box size={16} color={palette.accent} />
          </View>
          <Text style={[styles.kpiVal, { color: palette.text }]}>
            {products.length}
          </Text>
          <Text style={{ fontSize: 11, color: palette.success }}>
            {healthSummary.counts.healthy} healthy
          </Text>
        </View>

        <View
          style={[
            styles.kpiCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.kpiTop}>
            <Text style={[styles.kpiLabel, { color: palette.textMuted }]}>
              {t(language, 'inventoryValue')}
            </Text>
            <DollarSign size={16} color={palette.success} />
          </View>
          <Text style={[styles.kpiVal, { color: palette.text }]}>
            {currencySymbol}
            {totalCostValue.toLocaleString()}
          </Text>
          <Text style={{ fontSize: 11, color: palette.textMuted }}>
            Cost valuation
          </Text>
        </View>

        <View
          style={[
            styles.kpiCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.kpiTop}>
            <Text style={[styles.kpiLabel, { color: palette.textMuted }]}>
              {t(language, 'lowAndCritical')}
            </Text>
            <AlertTriangle size={16} color={palette.warning} />
          </View>
          <Text style={[styles.kpiVal, { color: palette.text }]}>
            {healthSummary.counts.low + healthSummary.counts.critical}
          </Text>
          <Text style={{ fontSize: 11, color: palette.danger }}>
            {healthSummary.counts.out_of_stock} out of stock
          </Text>
        </View>

        <View
          style={[
            styles.kpiCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.kpiTop}>
            <Text style={[styles.kpiLabel, { color: palette.textMuted }]}>
              {t(language, 'healthScore')}
            </Text>
            <HeartPulse size={16} color={palette.indigo} />
          </View>
          <Text style={[styles.kpiVal, { color: palette.text }]}>
            {healthSummary.score}/100
          </Text>
          <Text style={{ fontSize: 11, color: palette.indigo, fontWeight: '700' }}>
            Grade {healthSummary.grade}
          </Text>
        </View>
      </View>

      {/* 14-Day Chart */}
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: palette.text }]}>
          14-Day Stock Movements
        </Text>
        <Text style={[styles.sectionSub, { color: palette.textMuted }]}>
          Incoming vs Outgoing units across all products
        </Text>
        <BarChartSvg data={movementSeries} />
      </View>

      {/* Intelligent Recommendations */}
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: palette.text }]}>
          {t(language, 'intelligentRecommendations')}
        </Text>
        <View style={{ gap: 10, marginTop: 10 }}>
          {urgentRecs.map((rec) => (
            <View
              key={rec.product.id}
              style={[
                styles.recItem,
                { backgroundColor: palette.cardAlt, borderColor: palette.border },
              ]}
            >
              <View style={styles.recHeader}>
                <Text
                  style={[styles.recName, { color: palette.text }]}
                  numberOfLines={1}
                >
                  {rec.product.name}
                </Text>
                <StockStatusBadge status={rec.status} />
              </View>
              <Text style={[styles.recMsg, { color: palette.textMuted }]}>
                {rec.message}
              </Text>
              {rec.suggestedRestockQty > 0 && (
                <Text style={[styles.recAction, { color: palette.accent }]}>
                  Suggested Restock: +{rec.suggestedRestockQty} {rec.product.unit}
                </Text>
              )}
            </View>
          ))}
        </View>
      </View>

      {/* Recent Transactions */}
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: palette.text }]}>
          {t(language, 'recentTransactions')}
        </Text>
        <View style={{ gap: 8, marginTop: 10 }}>
          {recentTx.map((tx) => (
            <View
              key={tx.id}
              style={[
                styles.txRow,
                { backgroundColor: palette.cardAlt, borderColor: palette.border },
              ]}
            >
              <View style={styles.txLeft}>
                {tx.type === 'in' ? (
                  <ArrowDownRight size={18} color={palette.success} />
                ) : (
                  <ArrowUpRight size={18} color={palette.danger} />
                )}
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.txName, { color: palette.text }]}
                    numberOfLines={1}
                  >
                    {tx.productName}
                  </Text>
                  <Text
                    style={[styles.txReason, { color: palette.textMuted }]}
                    numberOfLines={1}
                  >
                    {tx.reason}
                  </Text>
                </View>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text
                  style={{
                    fontWeight: '700',
                    fontSize: 13,
                    color: tx.type === 'in' ? palette.success : palette.danger,
                  }}
                >
                  {tx.type === 'in' ? '+' : '-'}
                  {tx.quantity}
                </Text>
                <Text style={{ fontSize: 11, color: palette.textMuted }}>
                  Bal: {tx.newQuantity}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      <AIAssistantModal visible={aiOpen} onClose={() => setAiOpen(false)} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 14, gap: 14, paddingBottom: 28 },
  demoBanner: {
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  demoBannerText: { fontSize: 11.5, fontWeight: '600', textAlign: 'center' },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: { fontSize: 22, fontWeight: '800' },
  subtitle: { fontSize: 12.5 },
  aiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
  },
  aiBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 12 },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    width: '48.3%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
  },
  kpiTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kpiLabel: { fontSize: 11.5, fontWeight: '600' },
  kpiVal: { fontSize: 20, fontWeight: '800', marginTop: 6, marginBottom: 2 },
  sectionCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700' },
  sectionSub: { fontSize: 11.5, marginTop: 2, marginBottom: 10 },
  recItem: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 11,
  },
  recHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  recName: { fontSize: 13.5, fontWeight: '700', flex: 1 },
  recMsg: { fontSize: 12, lineHeight: 16 },
  recAction: { fontSize: 11.5, fontWeight: '700', marginTop: 5 },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  txLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  txName: { fontSize: 13, fontWeight: '600' },
  txReason: { fontSize: 11 },
});
