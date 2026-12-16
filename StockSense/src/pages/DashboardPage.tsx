import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Box,
  DollarSign,
  HeartPulse,
  PackageX,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { StockStatusBadge } from '../components/StatusBadge';

export const DashboardPage: React.FC = () => {
  const {
    products,
    transactions,
    recommendations,
    healthSummary,
    settings,
    language,
  } = useApp();

  const totalCostValue = useMemo(
    () => products.reduce((sum, p) => sum + p.quantity * p.purchasePrice, 0),
    [products]
  );

  const totalRetailValue = useMemo(
    () => products.reduce((sum, p) => sum + p.quantity * p.sellingPrice, 0),
    [products]
  );

  // 14-day Incoming vs Outgoing chart data
  const movementSeries = useMemo(() => {
    const days: Record<string, { date: string; incoming: number; outgoing: number }> = {};
    const now = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now);
      d.setUTCDate(d.getUTCDate() - i);
      const key = d.toISOString().slice(0, 10);
      days[key] = { date: key.slice(5), incoming: 0, outgoing: 0 };
    }
    for (const tx of transactions) {
      const key = tx.timestamp.slice(0, 10);
      if (!days[key]) continue;
      if (tx.type === 'in') days[key].incoming += tx.quantity;
      if (tx.type === 'out') days[key].outgoing += tx.quantity;
    }
    return Object.values(days);
  }, [transactions]);

  const distributionData = [
    { name: 'Healthy', value: healthSummary.counts.healthy, color: '#10b981' },
    { name: 'Low', value: healthSummary.counts.low, color: '#f59e0b' },
    { name: 'Critical', value: healthSummary.counts.critical, color: '#f43f5e' },
    { name: 'Out of Stock', value: healthSummary.counts.out_of_stock, color: '#dc2626' },
    { name: 'Excess', value: healthSummary.counts.excess, color: '#6366f1' },
  ].filter((d) => d.value > 0);

  const urgentRecommendations = recommendations
    .filter((r) => r.status === 'out_of_stock' || r.status === 'critical' || r.status === 'low')
    .slice(0, 5);

  const recentTx = transactions.slice(0, 6);

  const currencySymbol = settings.currency === 'USD' ? '$' : '₹';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {t(language, 'nav_dashboard')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time inventory health, valuation, and intelligent restocking alerts.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/stock"
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-navy-800 transition whitespace-nowrap"
          >
            {t(language, 'recordStock')}
          </Link>
          <Link
            to="/restocking"
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-navy-900 hover:bg-navy-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white transition whitespace-nowrap"
          >
            View Restocking Plan
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t(language, 'totalProducts')}
            </span>
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <Box className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {products.length}
          </div>
          <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
            {healthSummary.counts.healthy} healthy • {healthSummary.counts.excess} excess
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t(language, 'inventoryValue')}
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {currencySymbol}
            {totalCostValue.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Retail value: {currencySymbol}
            {totalRetailValue.toLocaleString()}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t(language, 'lowAndCritical')}
            </span>
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {healthSummary.counts.low + healthSummary.counts.critical}
          </div>
          <div className="mt-1 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1">
            <PackageX className="w-3.5 h-3.5" />
            {healthSummary.counts.out_of_stock} out of stock
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t(language, 'healthScore')}
            </span>
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <HeartPulse className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {healthSummary.score}/100
            </span>
            <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              Grade {healthSummary.grade}
            </span>
          </div>
          <div className="mt-2 w-full h-1.5 rounded-full bg-slate-100 dark:bg-navy-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-500"
              style={{ width: `${healthSummary.score}%` }}
            />
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-blue-500" />
                14-Day Stock Movements (Incoming vs Outgoing)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily unit volume across all products
              </p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={movementSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid rgba(148,163,184,0.2)',
                  }}
                />
                <Bar dataKey="incoming" name="Incoming" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="outgoing" name="Outgoing" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <h2 className="font-semibold text-slate-900 dark:text-white mb-1">
            Stock Health Breakdown
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            Classification across {products.length} SKUs
          </p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distributionData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={3}
                >
                  {distributionData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-2 justify-center mt-2">
            {distributionData.map((d) => (
              <span
                key={d.name}
                className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: d.color }}
                />
                {d.name}: <strong>{d.value}</strong>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Recommendations + Recent Transactions */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Urgent Recommendations */}
        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-rose-500" />
              {t(language, 'intelligentRecommendations')}
            </h2>
            <Link
              to="/restocking"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              See all
            </Link>
          </div>
          <div className="space-y-3">
            {urgentRecommendations.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                All inventory levels are currently healthy!
              </p>
            ) : (
              urgentRecommendations.map((rec) => (
                <div
                  key={rec.product.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-semibold text-sm text-slate-900 dark:text-white">
                      {rec.product.name}
                    </span>
                    <StockStatusBadge status={rec.status} />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {rec.message}
                  </p>
                  {rec.suggestedRestockQty > 0 && (
                    <div className="mt-2 text-xs font-medium text-blue-600 dark:text-blue-400">
                      Suggested Restock: +{rec.suggestedRestockQty} {rec.product.unit} (ROP:{' '}
                      {rec.reorderPoint})
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900 dark:text-white">
              {t(language, 'recentTransactions')}
            </h2>
            <Link
              to="/stock"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              View ledger
            </Link>
          </div>
          <div className="space-y-2.5">
            {recentTx.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`p-2 rounded-lg shrink-0 ${
                      tx.type === 'in'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-400'
                    }`}
                  >
                    {tx.type === 'in' ? (
                      <ArrowDownRight className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {tx.productName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {tx.reason} • {new Date(tx.timestamp).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0 ml-2">
                  <div
                    className={`text-sm font-bold ${
                      tx.type === 'in'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {tx.type === 'in' ? '+' : '-'}
                    {tx.quantity}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Bal: {tx.newQuantity}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
