import React, { useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertCircle,
  ChevronDown,
  Minus,
  Plus,
  TrendingDown,
  TrendingUp,
} from 'lucide-react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { getPalette } from '../theme/colors';
import {
  generateProductForecast,
  simulateWhatIfDemand,
} from '../shared/utils/forecasting';
import { ForecastLineChartSvg } from '../components/ForecastLineChartSvg';

export const ForecastingScreen: React.FC = () => {
  const { theme, products, transactions, recommendations, settings } =
    useMobileApp();
  const palette = getPalette(theme);

  const [selectedId, setSelectedId] = useState(products[0]?.id ?? '');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [obsDays, setObsDays] = useState(settings.observationDays || 30);
  const [demandMult, setDemandMult] = useState(1.0);
  const [leadOverride, setLeadOverride] = useState<number | null>(null);

  const product = products.find((p) => p.id === selectedId) ?? products[0];
  const rec = recommendations.find((r) => r.product.id === product?.id);

  const forecast = useMemo(() => {
    if (!product) return null;
    return generateProductForecast(product, transactions, obsDays, 30);
  }, [product, transactions, obsDays]);

  const whatIf = useMemo(() => {
    if (!product || !forecast) return null;
    return simulateWhatIfDemand(
      product,
      forecast.averageDailyDemand,
      rec?.pendingOrderQty ?? 0,
      demandMult,
      leadOverride ?? product.leadTimeDays,
      settings.targetDaysOfStock
    );
  }, [
    product,
    forecast,
    rec,
    demandMult,
    leadOverride,
    settings.targetDaysOfStock,
  ]);

  if (!product || !forecast) {
    return (
      <View style={[styles.empty, { backgroundColor: palette.bg }]}>
        <Text style={{ color: palette.textMuted }}>
          Add products to generate demand forecasts.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.bg }]}
      contentContainerStyle={styles.content}
    >
      {/* Product Picker + Window */}
      <TouchableOpacity
        onPress={() => setPickerOpen(true)}
        style={[
          styles.pickerBtn,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 11, color: palette.textMuted }}>
            Selected Product
          </Text>
          <Text style={{ fontSize: 15, fontWeight: '700', color: palette.text }}>
            {product.name} ({product.sku})
          </Text>
        </View>
        <ChevronDown size={18} color={palette.textMuted} />
      </TouchableOpacity>

      <View style={styles.winRow}>
        {[14, 30, 60].map((d) => {
          const active = obsDays === d;
          return (
            <TouchableOpacity
              key={d}
              onPress={() => setObsDays(d)}
              style={[
                styles.winBtn,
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
                  color: active ? '#ffffff' : palette.textMuted,
                }}
              >
                {d}-Day Window
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {forecast.insufficientData && (
        <View
          style={[
            styles.warnBox,
            {
              backgroundColor: palette.warningBg,
              borderColor: palette.warning + '44',
            },
          ]}
        >
          <AlertCircle size={16} color={palette.warning} />
          <Text style={{ flex: 1, fontSize: 12, color: palette.warning }}>
            Insufficient historical data ({forecast.dataPointsCount} active days).
            Values shown are statistical estimates.
          </Text>
        </View>
      )}

      {/* Prediction Cards */}
      <View style={styles.predGrid}>
        {[
          { label: '7-Day Est.', val: `${forecast.predicted7Days} ${product.unit}` },
          { label: '14-Day Est.', val: `${forecast.predicted14Days} ${product.unit}` },
          { label: '30-Day Est.', val: `${forecast.predicted30Days} ${product.unit}` },
          {
            label: 'Trend',
            val: `${forecast.trend.toUpperCase()} (${forecast.trendPercent > 0 ? '+' : ''}${forecast.trendPercent}%)`,
          },
        ].map((c) => (
          <View
            key={c.label}
            style={[
              styles.predCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <Text style={{ fontSize: 11, color: palette.textMuted }}>{c.label}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
              {c.label === 'Trend' && forecast.trend === 'increasing' && (
                <TrendingUp size={15} color={palette.success} />
              )}
              {c.label === 'Trend' && forecast.trend === 'decreasing' && (
                <TrendingDown size={15} color={palette.danger} />
              )}
              <Text style={{ fontSize: 15, fontWeight: '800', color: palette.text }}>
                {c.val}
              </Text>
            </View>
          </View>
        ))}
      </View>

      {/* Chart */}
      <View
        style={[
          styles.card,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: palette.text }]}>
          Historical vs Predicted Demand
        </Text>
        <Text style={{ fontSize: 11.5, color: palette.textMuted, marginBottom: 8 }}>
          50% OLS Linear Regression + 50% 7-day Moving Average
        </Text>
        <ForecastLineChartSvg series={forecast.series} />
      </View>

      {/* What-If Simulator */}
      {whatIf && (
        <View
          style={[
            styles.card,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: palette.text }]}>
            What-If Demand Simulator
          </Text>

          <View style={styles.simRow}>
            <Text style={{ fontSize: 13, color: palette.text }}>
              Demand Multiplier: <Text style={{ fontWeight: '800' }}>{demandMult.toFixed(1)}x</Text>
            </Text>
            <View style={styles.stepper}>
              <TouchableOpacity
                onPress={() => setDemandMult((v) => Math.max(0.5, Number((v - 0.1).toFixed(1))))}
                style={[styles.stepBtn, { backgroundColor: palette.cardAlt }]}
              >
                <Minus size={15} color={palette.text} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setDemandMult((v) => Math.min(2.5, Number((v + 0.1).toFixed(1))))}
                style={[styles.stepBtn, { backgroundColor: palette.cardAlt }]}
              >
                <Plus size={15} color={palette.text} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.simRow}>
            <Text style={{ fontSize: 13, color: palette.text }}>
              Lead Time:{' '}
              <Text style={{ fontWeight: '800' }}>
                {leadOverride ?? product.leadTimeDays} days
              </Text>
            </Text>
            <View style={styles.stepper}>
              <TouchableOpacity
                onPress={() =>
                  setLeadOverride((v) => Math.max(1, (v ?? product.leadTimeDays) - 1))
                }
                style={[styles.stepBtn, { backgroundColor: palette.cardAlt }]}
              >
                <Minus size={15} color={palette.text} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  setLeadOverride((v) => Math.min(14, (v ?? product.leadTimeDays) + 1))
                }
                style={[styles.stepBtn, { backgroundColor: palette.cardAlt }]}
              >
                <Plus size={15} color={palette.text} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.simGrid}>
            <View style={[styles.simCell, { backgroundColor: palette.cardAlt }]}>
              <Text style={{ fontSize: 11, color: palette.textMuted }}>Sim. Daily</Text>
              <Text style={{ fontSize: 14, fontWeight: '800', color: palette.text }}>
                {whatIf.simulatedDailyDemand}/d
              </Text>
            </View>
            <View style={[styles.simCell, { backgroundColor: palette.cardAlt }]}>
              <Text style={{ fontSize: 11, color: palette.textMuted }}>New ROP</Text>
              <Text style={{ fontSize: 14, fontWeight: '800', color: palette.text }}>
                {whatIf.simulatedReorderPoint}
              </Text>
            </View>
            <View style={[styles.simCell, { backgroundColor: palette.cardAlt }]}>
              <Text style={{ fontSize: 11, color: palette.textMuted }}>Stockout ETA</Text>
              <Text style={{ fontSize: 14, fontWeight: '800', color: palette.danger }}>
                {whatIf.simulatedDaysUntilStockout !== null
                  ? `${whatIf.simulatedDaysUntilStockout}d`
                  : 'N/A'}
              </Text>
            </View>
            <View style={[styles.simCell, { backgroundColor: palette.cardAlt }]}>
              <Text style={{ fontSize: 11, color: palette.textMuted }}>Restock Qty</Text>
              <Text style={{ fontSize: 14, fontWeight: '800', color: palette.success }}>
                +{whatIf.simulatedSuggestedRestock}
              </Text>
            </View>
          </View>
        </View>
      )}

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
                    setSelectedId(p.id);
                    setLeadOverride(null);
                    setPickerOpen(false);
                  }}
                  style={[styles.pickItem, { borderBottomColor: palette.border }]}
                >
                  <Text style={{ fontWeight: '600', color: palette.text }}>
                    {p.name}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: palette.textMuted }}>
                    {p.sku} • {p.quantity} {p.unit}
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
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 14, gap: 12, paddingBottom: 28 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  winRow: { flexDirection: 'row', gap: 8 },
  winBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
  },
  warnBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  predGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  predCard: {
    width: '48.5%',
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 8 },
  cardTitle: { fontSize: 15.5, fontWeight: '700' },
  simRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  stepper: { flexDirection: 'row', gap: 8 },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  simGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  simCell: { width: '48.5%', borderRadius: 11, padding: 10 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.7)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 10 },
  pickItem: { paddingVertical: 10, borderBottomWidth: 1 },
  closePicker: { paddingVertical: 11, borderRadius: 12, alignItems: 'center' },
});
