import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardPlus, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { StockHealthStatus } from '../types';
import { StockStatusBadge } from '../components/StatusBadge';

export const RestockingPage: React.FC = () => {
  const { recommendations, createPurchaseOrder } = useApp();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<'all' | StockHealthStatus>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return recommendations;
    return recommendations.filter((r) => r.status === filter);
  }, [recommendations, filter]);

  const handleCreateDraftPo = async (productId: string) => {
    const rec = recommendations.find((r) => r.product.id === productId);
    if (!rec || rec.suggestedRestockQty <= 0) return;

    const expectedDate = new Date(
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
      expectedDeliveryDate: expectedDate,
      notes: `Generated from Restocking Engine: ${rec.message}`,
      status: 'draft',
    });
    navigate('/purchase-orders');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <RefreshCw className="w-6 h-6 text-blue-500" />
            Intelligent Restocking Engine
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Reorder Point = Avg Daily Demand × Lead Time + Safety Stock • Accounts for pending POs.
          </p>
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as 'all' | StockHealthStatus)}
          className="px-3 py-2 rounded-xl text-sm bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700"
        >
          <option value="all">All Products ({recommendations.length})</option>
          <option value="out_of_stock">Out of Stock</option>
          <option value="critical">Critical</option>
          <option value="low">Low Stock</option>
          <option value="excess">Excess Stock</option>
          <option value="healthy">Healthy</option>
        </select>
      </div>

      <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-navy-950 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-3">Product</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Stock / PO</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Demand</th>
                <th className="py-2.5 px-3 whitespace-nowrap">ROP</th>
                <th className="py-2.5 px-3 whitespace-nowrap">ETA</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Restock</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filtered.map((rec) => (
                <tr key={rec.product.id} className="hover:bg-slate-50/70 dark:hover:bg-navy-800/40">
                  <td className="py-2.5 px-3 max-w-[240px]">
                    <div className="font-semibold text-sm text-slate-900 dark:text-white">
                      {rec.product.name}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{rec.message}</div>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <StockStatusBadge status={rec.status} />
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <div className="font-bold text-sm">
                      {rec.product.quantity} {rec.product.unit}
                    </div>
                    {rec.pendingOrderQty > 0 && (
                      <div className="text-[11px] text-blue-600 dark:text-blue-400">
                        +{rec.pendingOrderQty} PO (Pos: {rec.inventoryPosition})
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-3 font-medium whitespace-nowrap">
                    {rec.averageDailyDemand}/d
                    {rec.insufficientData && (
                      <div className="text-[10px] text-amber-600">Low history</div>
                    )}
                  </td>
                  <td className="py-2.5 px-3 font-medium whitespace-nowrap">
                    {rec.reorderPoint} {rec.product.unit}
                  </td>
                  <td className="py-2.5 px-3 font-semibold whitespace-nowrap">
                    {rec.daysUntilStockout !== null ? (
                      <span
                        className={
                          rec.daysUntilStockout <= 5
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-700 dark:text-slate-300'
                        }
                      >
                        {rec.daysUntilStockout}d
                      </span>
                    ) : (
                      <span className="text-slate-400">0 dem</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    {rec.suggestedRestockQty > 0 ? (
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                        +{rec.suggestedRestockQty}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    {rec.suggestedRestockQty > 0 && (
                      <button
                        onClick={() => handleCreateDraftPo(rec.product.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-navy-900 hover:bg-navy-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-semibold transition whitespace-nowrap"
                      >
                        <ClipboardPlus className="w-3.5 h-3.5" /> Draft PO
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
