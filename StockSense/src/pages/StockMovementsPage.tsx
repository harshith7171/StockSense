import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Camera,
  SlidersHorizontal,
  Search,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TransactionType } from '../types';
import { BarcodeScannerModal } from '../components/BarcodeScannerModal';

export const StockMovementsPage: React.FC = () => {
  const { products, transactions, recordStockMovement, addToast } = useApp();

  const [productId, setProductId] = useState(products[0]?.id ?? '');
  const [type, setType] = useState<TransactionType>('out');
  const [quantity, setQuantity] = useState<number>(1);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [scannerOpen, setScannerOpen] = useState(false);

  const selectedProduct = products.find((p) => p.id === productId);

  const filteredTx = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      const matchesType = typeFilter === 'all' || tx.type === typeFilter;
      const matchesQuery =
        !q ||
        tx.productName.toLowerCase().includes(q) ||
        tx.sku.toLowerCase().includes(q) ||
        tx.reason.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [transactions, search, typeFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!productId) return;
    setSubmitting(true);
    try {
      await recordStockMovement({
        productId,
        type,
        quantity,
        reason:
          reason.trim() ||
          (type === 'in'
            ? 'Manual stock receipt'
            : type === 'out'
              ? 'Manual sale / dispatch'
              : 'Cycle count adjustment'),
      });
      setReason('');
      setQuantity(1);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to record movement.';
      setError(msg);
      addToast({ type: 'error', title: 'Transaction Blocked', description: msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Stock Movements
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Atomic incoming, outgoing, and cycle-count adjustments with negative-stock & duplicate protection.
          </p>
        </div>
        <button
          onClick={() => setScannerOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-navy-800"
        >
          <Camera className="w-4 h-4 text-blue-500" /> Scan Barcode to Select
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Record Movement Form */}
        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm h-fit">
          <h2 className="font-semibold text-slate-900 dark:text-white mb-4">
            Record Stock Movement
          </h2>

          {error && (
            <div className="mb-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium mb-1">Product</label>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.quantity} {p.unit})
                  </option>
                ))}
              </select>
            </div>

            {selectedProduct && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 text-xs flex justify-between">
                <span className="text-slate-500">Current Stock:</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {selectedProduct.quantity} {selectedProduct.unit}
                </span>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium mb-1">Movement Type</label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'in', label: 'Incoming' },
                    { id: 'out', label: 'Outgoing' },
                    { id: 'adjustment', label: 'Set Exact' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setType(item.id)}
                    className={`py-2 rounded-xl text-xs font-semibold border transition ${
                      type === item.id
                        ? 'bg-navy-900 text-white border-navy-900 dark:bg-blue-600 dark:border-blue-600'
                        : 'bg-slate-50 dark:bg-navy-950 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                {type === 'adjustment' ? 'New Exact Quantity' : 'Quantity'}
              </label>
              <input
                type="number"
                min={1}
                required
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Reason / Reference</label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. POS Counter Sale, Supplier Delivery"
                className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !productId}
              className="w-full py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold transition disabled:opacity-50"
            >
              {submitting ? 'Recording...' : 'Commit Stock Transaction'}
            </button>
          </form>
        </div>

        {/* Transaction Ledger */}
        <div className="lg:col-span-2 bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search transaction history..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | TransactionType)}
              className="px-3 py-1.5 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
            >
              <option value="all">All Types</option>
              <option value="in">Incoming</option>
              <option value="out">Outgoing</option>
              <option value="adjustment">Adjustments</option>
            </select>
          </div>

          <div className="overflow-x-auto max-h-[600px]">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-slate-50 dark:bg-navy-950 border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Qty</th>
                  <th className="py-3 px-4">Balance</th>
                  <th className="py-3 px-4">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {filteredTx.slice(0, 100).map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70 dark:hover:bg-navy-800/40">
                    <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">
                      {new Date(tx.timestamp).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-white">
                      {tx.productName}
                    </td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold ${
                          tx.type === 'in'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : tx.type === 'out'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                        }`}
                      >
                        {tx.type === 'in' ? (
                          <ArrowDownRight className="w-3 h-3" />
                        ) : tx.type === 'out' ? (
                          <ArrowUpRight className="w-3 h-3" />
                        ) : (
                          <SlidersHorizontal className="w-3 h-3" />
                        )}
                        {tx.type.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-bold">{tx.quantity}</td>
                    <td className="py-2.5 px-4 text-slate-500">
                      {tx.previousQuantity} → <strong>{tx.newQuantity}</strong>
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                      {tx.reason}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <BarcodeScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={(code) => {
          const match = products.find((p) => p.barcode === code || p.sku === code);
          if (match) {
            setProductId(match.id);
            addToast({ type: 'success', title: `Selected ${match.name}` });
          } else {
            addToast({
              type: 'warning',
              title: 'Barcode not found',
              description: `No product matched ${code}`,
            });
          }
        }}
      />
    </div>
  );
};
