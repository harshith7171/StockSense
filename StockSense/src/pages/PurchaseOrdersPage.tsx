import React, { useState } from 'react';
import { CheckCircle2, ClipboardList, PackageCheck, Plus, Send, X, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PoStatusBadge } from '../components/StatusBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PurchaseOrder, PurchaseOrderStatus } from '../types';

export const PurchaseOrdersPage: React.FC = () => {
  const {
    purchaseOrders,
    suppliers,
    products,
    settings,
    createPurchaseOrder,
    updatePurchaseOrderStatus,
  } = useApp();

  const [createOpen, setCreateOpen] = useState(false);
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? '');
  const [selectedProdId, setSelectedProdId] = useState(products[0]?.id ?? '');
  const [orderQty, setOrderQty] = useState(25);
  const [notes, setNotes] = useState('');

  const [confirmAction, setConfirmAction] = useState<{
    po: PurchaseOrder;
    nextStatus: PurchaseOrderStatus;
    title: string;
    description: string;
  } | null>(null);

  const currencySymbol = settings.currency === 'USD' ? '$' : '₹';

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === selectedProdId);
    const sup = suppliers.find((s) => s.id === supplierId);
    if (!prod || !sup) return;

    const expectedDeliveryDate = new Date(
      Date.now() + Math.max(1, sup.leadTimeDays) * 86400000
    )
      .toISOString()
      .slice(0, 10);

    await createPurchaseOrder({
      supplierId: sup.id,
      items: [
        {
          productId: prod.id,
          productName: prod.name,
          sku: prod.sku,
          quantity: orderQty,
          unitCost: prod.purchasePrice,
          totalCost: orderQty * prod.purchasePrice,
        },
      ],
      expectedDeliveryDate,
      notes,
      status: 'draft',
    });
    setCreateOpen(false);
    setNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-blue-500" />
            Purchase Orders ({purchaseOrders.length})
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Draft, approve (with confirmation), and receive supplier shipments into live inventory.
          </p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-navy-900 hover:bg-navy-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" /> Create Draft PO
        </button>
      </div>

      <div className="space-y-4">
        {purchaseOrders.map((po) => (
          <div
            key={po.id}
            className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {po.poNumber}
                  </span>
                  <PoStatusBadge status={po.status} />
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Supplier: <strong>{po.supplierName}</strong> • Expected:{' '}
                  {po.expectedDeliveryDate}
                </div>
              </div>

              <div className="text-right">
                <div className="text-lg font-bold text-slate-900 dark:text-white">
                  {currencySymbol}
                  {po.totalAmount.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-400">
                  Created by {po.createdBy}
                </div>
              </div>
            </div>

            <div className="mt-3 space-y-1.5">
              {po.items.map((item) => (
                <div
                  key={`${po.id}-${item.productId}`}
                  className="flex items-center justify-between text-xs py-1.5 px-3 rounded-lg bg-slate-50 dark:bg-navy-950"
                >
                  <span>
                    <strong>{item.productName}</strong> ({item.sku})
                  </span>
                  <span>
                    {item.quantity} × {currencySymbol}
                    {item.unitCost} ={' '}
                    <strong>
                      {currencySymbol}
                      {item.totalCost.toLocaleString()}
                    </strong>
                  </span>
                </div>
              ))}
            </div>

            {po.notes && (
              <p className="mt-2 text-xs text-slate-500 italic">{po.notes}</p>
            )}

            <div className="mt-4 flex flex-wrap justify-end gap-2">
              {po.status === 'draft' && (
                <button
                  onClick={() =>
                    setConfirmAction({
                      po,
                      nextStatus: 'pending_approval',
                      title: 'Submit PO for Approval',
                      description: `Submit ${po.poNumber} (${currencySymbol}${po.totalAmount.toLocaleString()}) for admin approval?`,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white"
                >
                  <Send className="w-3.5 h-3.5" /> Submit for Approval
                </button>
              )}

              {(po.status === 'draft' || po.status === 'pending_approval') && (
                <button
                  onClick={() =>
                    setConfirmAction({
                      po,
                      nextStatus: 'ordered',
                      title: 'Confirm & Approve Purchase Order',
                      description: `Are you sure you want to approve and place ${po.poNumber} with ${po.supplierName} for ${currencySymbol}${po.totalAmount.toLocaleString()}?`,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Place Order
                </button>
              )}

              {po.status === 'ordered' && (
                <button
                  onClick={() =>
                    setConfirmAction({
                      po,
                      nextStatus: 'received',
                      title: 'Receive Shipment into Inventory',
                      description: `Confirm receipt of ${po.poNumber}? This will atomically increment stock quantities and log incoming transactions.`,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white"
                >
                  <PackageCheck className="w-3.5 h-3.5" /> Mark Received & Update Stock
                </button>
              )}

              {(po.status === 'draft' || po.status === 'pending_approval') && (
                <button
                  onClick={() =>
                    setConfirmAction({
                      po,
                      nextStatus: 'cancelled',
                      title: 'Cancel Purchase Order',
                      description: `Cancel ${po.poNumber}?`,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  <XCircle className="w-3.5 h-3.5" /> Cancel
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">Create Draft Purchase Order</h3>
              <button onClick={() => setCreateOpen(false)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">Supplier</label>
                <select
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.leadTimeDays}d lead)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Product</label>
                <select
                  value={selectedProdId}
                  onChange={(e) => setSelectedProdId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({currencySymbol}
                      {p.purchasePrice}/unit)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Order Quantity</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={orderQty}
                  onChange={(e) => setOrderQty(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional delivery instructions..."
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-navy-900 dark:bg-blue-600 text-white"
                >
                  Create Draft PO
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.title ?? ''}
        description={confirmAction?.description ?? ''}
        variant={confirmAction?.nextStatus === 'cancelled' ? 'danger' : 'primary'}
        confirmLabel="Confirm"
        onCancel={() => setConfirmAction(null)}
        onConfirm={async () => {
          if (confirmAction) {
            await updatePurchaseOrderStatus(
              confirmAction.po.id,
              confirmAction.nextStatus
            );
          }
          setConfirmAction(null);
        }}
      />
    </div>
  );
};
