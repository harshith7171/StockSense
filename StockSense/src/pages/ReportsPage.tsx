import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { exportToCsv, exportToExcel, exportToPdf } from '../services/exportService';

export const ReportsPage: React.FC = () => {
  const { products, transactions, recommendations, settings } = useApp();

  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date(Date.now() - 30 * 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10));

  const currencySymbol = settings.currency === 'USD' ? '$' : '₹';

  const filteredTx = useMemo(() => {
    return transactions.filter((tx) => {
      const day = tx.timestamp.slice(0, 10);
      return day >= startDate && day <= endDate;
    });
  }, [transactions, startDate, endDate]);

  const movementSummary = useMemo(() => {
    const buckets = new Map<string, { label: string; incoming: number; outgoing: number }>();

    for (const tx of filteredTx) {
      const d = new Date(tx.timestamp);
      let key = tx.timestamp.slice(0, 10);
      if (period === 'weekly') {
        const weekStart = new Date(d);
        weekStart.setUTCDate(d.getUTCDate() - d.getUTCDay());
        key = `Wk ${weekStart.toISOString().slice(5, 10)}`;
      } else if (period === 'monthly') {
        key = tx.timestamp.slice(0, 7);
      }

      const entry = buckets.get(key) ?? { label: key, incoming: 0, outgoing: 0 };
      if (tx.type === 'in') entry.incoming += tx.quantity;
      if (tx.type === 'out') entry.outgoing += tx.quantity;
      buckets.set(key, entry);
    }

    return Array.from(buckets.values()).reverse().slice(-14);
  }, [filteredTx, period]);

  const valuation = useMemo(() => {
    let cost = 0;
    let retail = 0;
    for (const p of products) {
      cost += p.quantity * p.purchasePrice;
      retail += p.quantity * p.sellingPrice;
    }
    return { cost, retail, margin: retail - cost };
  }, [products]);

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

  const exportColumns = [
    { header: 'SKU', key: 'sku' },
    { header: 'Product', key: 'name' },
    { header: 'Category', key: 'category' },
    { header: 'Stock', key: 'quantity' },
    { header: 'Status', key: 'status' },
    { header: 'Avg Daily Demand', key: 'avgDemand' },
    { header: 'Cost Value', key: 'costValue' },
    { header: 'Retail Value', key: 'retailValue' },
  ];

  const exportRows = recommendations.map((r) => ({
    sku: r.product.sku,
    name: r.product.name,
    category: r.product.category,
    quantity: r.product.quantity,
    status: r.status,
    avgDemand: r.averageDailyDemand,
    costValue: r.product.quantity * r.product.purchasePrice,
    retailValue: r.product.quantity * r.product.sellingPrice,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Reports & Analytics
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Valuation, fast/slow movers, incoming vs outgoing trends, and PDF/Excel/CSV exports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() =>
              exportToCsv('stocksense-inventory-report.csv', exportColumns, exportRows)
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            onClick={() =>
              exportToExcel(
                'stocksense-inventory-report.xlsx',
                'Inventory Valuation',
                exportColumns,
                exportRows
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
          </button>
          <button
            onClick={() =>
              exportToPdf(
                'stocksense-inventory-report.pdf',
                'Inventory & Valuation Report',
                `Period: ${startDate} to ${endDate} | Total Cost: ${currencySymbol}${valuation.cost.toLocaleString()}`,
                exportColumns,
                exportRows
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-navy-900 dark:bg-blue-600 text-white"
          >
            <FileText className="w-3.5 h-3.5" /> PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-3">
        <div className="flex rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
          {(['daily', 'weekly', 'monthly'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 text-xs font-semibold capitalize ${
                period === p
                  ? 'bg-navy-900 text-white dark:bg-blue-600'
                  : 'bg-slate-50 dark:bg-navy-950 text-slate-600 dark:text-slate-300'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-xs ml-auto">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
          />
          <span>to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
          />
        </div>
      </div>

      {/* Valuation Summary */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">Inventory Cost Valuation</div>
          <div className="text-2xl font-bold mt-1">
            {currencySymbol}
            {valuation.cost.toLocaleString()}
          </div>
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">Projected Retail Value</div>
          <div className="text-2xl font-bold mt-1">
            {currencySymbol}
            {valuation.retail.toLocaleString()}
          </div>
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">Potential Gross Margin</div>
          <div className="text-2xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">
            {currencySymbol}
            {valuation.margin.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800">
        <h2 className="font-semibold mb-4">
          Incoming vs Outgoing Stock ({period.toUpperCase()})
        </h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={movementSummary}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="incoming" name="Incoming" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="outgoing" name="Outgoing" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Fast vs Slow Moving */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800">
          <h3 className="font-semibold mb-3 text-emerald-600 dark:text-emerald-400">
            Fast-Moving Products (Top 5)
          </h3>
          <div className="space-y-2">
            {fastMoving.map((r) => (
              <div
                key={r.product.id}
                className="flex justify-between text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-navy-950"
              >
                <span className="font-medium">{r.product.name}</span>
                <span className="font-bold">
                  {r.averageDailyDemand} {r.product.unit}/day
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800">
          <h3 className="font-semibold mb-3 text-amber-600 dark:text-amber-400">
            Slow-Moving Products (Bottom 5)
          </h3>
          <div className="space-y-2">
            {slowMoving.map((r) => (
              <div
                key={r.product.id}
                className="flex justify-between text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-navy-950"
              >
                <span className="font-medium">{r.product.name}</span>
                <span className="font-bold">
                  {r.averageDailyDemand} {r.product.unit}/day
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
