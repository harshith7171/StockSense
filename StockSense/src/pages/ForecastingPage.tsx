import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Sliders,
  TrendingDown,
  TrendingUp,
  Minus,
  Info,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { generateProductForecast, simulateWhatIfDemand } from '../utils/forecasting';

export const ForecastingPage: React.FC = () => {
  const { products, transactions, recommendations, settings } = useApp();

  const [selectedId, setSelectedId] = useState(products[0]?.id ?? '');
  const [obsDays, setObsDays] = useState<number>(settings.observationDays || 30);
  const [demandMultiplier, setDemandMultiplier] = useState<number>(1.0);
  const [leadTimeOverride, setLeadTimeOverride] = useState<number | null>(null);

  const selectedProduct = products.find((p) => p.id === selectedId) ?? products[0];
  const selectedRec = recommendations.find((r) => r.product.id === selectedProduct?.id);

  const forecast = useMemo(() => {
    if (!selectedProduct) return null;
    return generateProductForecast(selectedProduct, transactions, obsDays, 30);
  }, [selectedProduct, transactions, obsDays]);

  const whatIf = useMemo(() => {
    if (!selectedProduct || !forecast) return null;
    return simulateWhatIfDemand(
      selectedProduct,
      forecast.averageDailyDemand,
      selectedRec?.pendingOrderQty ?? 0,
      demandMultiplier,
      leadTimeOverride ?? selectedProduct.leadTimeDays,
      settings.targetDaysOfStock
    );
  }, [
    selectedProduct,
    forecast,
    selectedRec,
    demandMultiplier,
    leadTimeOverride,
    settings.targetDaysOfStock,
  ]);

  if (!selectedProduct || !forecast) {
    return (
      <div className="p-8 text-center text-slate-500">
        Add products to generate demand forecasts.
      </div>
    );
  }

  const TrendIcon =
    forecast.trend === 'increasing'
      ? TrendingUp
      : forecast.trend === 'decreasing'
        ? TrendingDown
        : Minus;

  const trendColor =
    forecast.trend === 'increasing'
      ? 'text-emerald-600 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
      : forecast.trend === 'decreasing'
        ? 'text-rose-600 bg-rose-50 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
        : 'text-slate-600 bg-slate-100 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Demand Forecasting & Simulation
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Moving Average + Linear Regression projections with What-If demand stress testing.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={selectedProduct.id}
            onChange={(e) => {
              setSelectedId(e.target.value);
              setLeadTimeOverride(null);
            }}
            className="px-3 py-2 rounded-xl text-sm bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.sku})
              </option>
            ))}
          </select>

          <select
            value={obsDays}
            onChange={(e) => setObsDays(Number(e.target.value))}
            className="px-3 py-2 rounded-xl text-sm bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700"
          >
            <option value={14}>14-Day Window</option>
            <option value={30}>30-Day Window</option>
            <option value={60}>60-Day Window</option>
          </select>
        </div>
      </div>

      {forecast.insufficientData && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-800 dark:text-amber-200">
            <strong>Insufficient Historical Data Warning:</strong> Only{' '}
            {forecast.dataPointsCount} active sales days found in the last {obsDays} days.
            Forecasts are statistical estimates and may have wider variance.
          </div>
        </div>
      )}

      {/* Forecast KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">7-Day Predicted Demand (Est.)</div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {forecast.predicted7Days} {selectedProduct.unit}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            7d SMA: {forecast.sma7}/day
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">14-Day Predicted Demand (Est.)</div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {forecast.predicted14Days} {selectedProduct.unit}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            14d SMA: {forecast.sma14}/day
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">30-Day Predicted Demand (Est.)</div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {forecast.predicted30Days} {selectedProduct.unit}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Avg Daily: {forecast.averageDailyDemand}/day
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">Demand Trend (OLS Slope)</div>
          <div className="mt-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${trendColor}`}
            >
              <TrendIcon className="w-3.5 h-3.5" />
              {forecast.trend.toUpperCase()} ({forecast.trendPercent > 0 ? '+' : ''}
              {forecast.trendPercent}%)
            </span>
          </div>
          <div className="text-xs text-slate-400 mt-2">
            Current stock: {selectedProduct.quantity} {selectedProduct.unit}
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Historical vs Predicted Demand — {selectedProduct.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Info className="w-3.5 h-3.5" /> Dashed line represents statistical estimate
              (50% OLS Regression + 50% 7-day SMA).
            </p>
          </div>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={forecast.series}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} minTickGap={18} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="actual"
                name="Actual Daily Sales"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={false}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="movingAverage"
                name="7-Day Moving Avg"
                stroke="#10b981"
                strokeWidth={2}
                dot={false}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="predicted"
                name="Predicted Demand (Est.)"
                stroke="#f59e0b"
                strokeWidth={2.5}
                strokeDasharray="5 5"
                dot={false}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* What-If Demand Simulation */}
      {whatIf && (
        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Sliders className="w-4 h-4 text-blue-500" />
            <h2 className="font-semibold text-slate-900 dark:text-white">
              What-If Demand & Lead-Time Simulator
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-6 mb-5">
            <div>
              <div className="flex justify-between text-xs font-medium mb-2">
                <span>Demand Surge / Drop Multiplier</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  {demandMultiplier.toFixed(1)}x ({Math.round((demandMultiplier - 1) * 100)}%)
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2.5}
                step={0.1}
                value={demandMultiplier}
                onChange={(e) => setDemandMultiplier(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium mb-2">
                <span>Supplier Lead Time Override</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  {leadTimeOverride ?? selectedProduct.leadTimeDays} days
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={14}
                step={1}
                value={leadTimeOverride ?? selectedProduct.leadTimeDays}
                onChange={(e) => setLeadTimeOverride(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Simulated Daily Demand</div>
              <div className="text-lg font-bold mt-0.5">
                {whatIf.simulatedDailyDemand} {selectedProduct.unit}/d
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">New Reorder Point</div>
              <div className="text-lg font-bold mt-0.5">
                {whatIf.simulatedReorderPoint} {selectedProduct.unit}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Days Until Stockout</div>
              <div className="text-lg font-bold mt-0.5 text-rose-600 dark:text-rose-400">
                {whatIf.simulatedDaysUntilStockout !== null
                  ? `${whatIf.simulatedDaysUntilStockout} days`
                  : 'N/A'}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Simulated Restock Qty</div>
              <div className="text-lg font-bold mt-0.5 text-emerald-600 dark:text-emerald-400">
                +{whatIf.simulatedSuggestedRestock} {selectedProduct.unit}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
