import React, { useMemo, useState } from 'react';
import {
  Camera,
  Download,
  Edit2,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Product, StockHealthStatus } from '../types';
import { StockStatusBadge } from '../components/StatusBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { BarcodeScannerModal } from '../components/BarcodeScannerModal';
import { parseProductsCsv, SAMPLE_PRODUCT_CSV } from '../utils/csv';

export const ProductsPage: React.FC = () => {
  const {
    products,
    recommendations,
    suppliers,
    settings,
    addProduct,
    bulkImportProducts,
    updateProduct,
    deleteProduct,
    addToast,
  } = useApp();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | StockHealthStatus>('all');
  const [scannerOpen, setScannerOpen] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const [csvOpen, setCsvOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [csvErrors, setCsvErrors] = useState<string[]>([]);

  // Form state
  const [formState, setFormState] = useState({
    name: '',
    sku: '',
    barcode: '',
    category: 'Groceries & Staples',
    quantity: 0,
    purchasePrice: 0,
    sellingPrice: 0,
    minThreshold: 15,
    maxThreshold: 120,
    safetyStock: 8,
    supplierId: suppliers[0]?.id ?? 'sup-1',
    leadTimeDays: 3,
    unit: 'units',
  });

  const statusMap = useMemo(() => {
    const map = new Map<string, StockHealthStatus>();
    for (const r of recommendations) map.set(r.product.id, r.status);
    return map;
  }, [recommendations]);

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category))).sort(),
    [products]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q);
      const matchesCat = categoryFilter === 'all' || p.category === categoryFilter;
      const st = statusMap.get(p.id) ?? 'healthy';
      const matchesStatus = statusFilter === 'all' || st === statusFilter;
      return matchesSearch && matchesCat && matchesStatus;
    });
  }, [products, search, categoryFilter, statusFilter, statusMap]);

  const openAdd = () => {
    setEditing(null);
    setFormState({
      name: '',
      sku: '',
      barcode: `890${Date.now().toString().slice(-10)}`,
      category: categories[0] ?? 'Groceries & Staples',
      quantity: 20,
      purchasePrice: 50,
      sellingPrice: 75,
      minThreshold: 15,
      maxThreshold: 120,
      safetyStock: 8,
      supplierId: suppliers[0]?.id ?? 'sup-1',
      leadTimeDays: suppliers[0]?.leadTimeDays ?? 3,
      unit: 'units',
    });
    setFormOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setFormState({
      name: p.name,
      sku: p.sku,
      barcode: p.barcode,
      category: p.category,
      quantity: p.quantity,
      purchasePrice: p.purchasePrice,
      sellingPrice: p.sellingPrice,
      minThreshold: p.minThreshold,
      maxThreshold: p.maxThreshold,
      safetyStock: p.safetyStock,
      supplierId: p.supplierId,
      leadTimeDays: p.leadTimeDays,
      unit: p.unit,
    });
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const sup = suppliers.find((s) => s.id === formState.supplierId);
    const payload = {
      ...formState,
      supplierName: sup?.name ?? 'General Supplier',
    };
    if (editing) {
      await updateProduct(editing.id, payload);
    } else {
      await addProduct(payload);
    }
    setFormOpen(false);
  };

  const handleCsvFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCsvText(String(reader.result ?? ''));
    reader.readAsText(file);
  };

  const handleCsvImport = async () => {
    const res = parseProductsCsv(
      csvText,
      suppliers[0]?.id ?? 'sup-1',
      suppliers[0]?.name ?? 'General Wholesale'
    );
    setCsvErrors(res.errors);
    if (res.products.length > 0) {
      await bulkImportProducts(res.products);
      if (res.errors.length === 0) {
        setCsvOpen(false);
        setCsvText('');
      }
    }
  };

  const downloadSampleCsv = () => {
    const blob = new Blob([SAMPLE_PRODUCT_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'stocksense-sample-products.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const currencySymbol = settings.currency === 'USD' ? '$' : '₹';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Products ({filtered.length})
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage SKUs, barcodes, stock thresholds, lead times, and bulk CSV imports.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setScannerOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-navy-800 transition"
          >
            <Camera className="w-4 h-4 text-blue-500" /> Scan Barcode
          </button>
          <button
            onClick={() => setCsvOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-navy-800 transition"
          >
            <Upload className="w-4 h-4 text-emerald-500" /> CSV Import
          </button>
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-navy-900 hover:bg-navy-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white transition"
          >
            <Plus className="w-4 h-4" /> Add Product
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid sm:grid-cols-3 gap-3 bg-white dark:bg-navy-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, SKU, or barcode..."
            className="w-full pl-9 pr-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | StockHealthStatus)}
          className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Stock Statuses</option>
          <option value="out_of_stock">Out of Stock</option>
          <option value="critical">Critical</option>
          <option value="low">Low Stock</option>
          <option value="healthy">Healthy</option>
          <option value="excess">Excess</option>
        </select>
      </div>

      {/* Products Table */}
      <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-navy-950 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-3">Product / SKU</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Stock</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Cost / Sell</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Thresholds</th>
                <th className="py-2.5 px-3">Supplier</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filtered.map((p) => {
                const status = statusMap.get(p.id) ?? 'healthy';
                return (
                  <tr
                    key={p.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-navy-800/40 transition-colors"
                  >
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-sm text-slate-900 dark:text-white">
                        {p.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {p.sku} • {p.barcode}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                      {p.category}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-sm text-slate-900 dark:text-white whitespace-nowrap">
                      {p.quantity}{' '}
                      <span className="text-xs font-normal text-slate-500">{p.unit}</span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <StockStatusBadge status={status} />
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div>
                        Cost: {currencySymbol}
                        {p.purchasePrice}
                      </div>
                      <div className="text-slate-500">
                        Sell: {currencySymbol}
                        {p.sellingPrice}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      Min {p.minThreshold} / Max {p.maxThreshold}
                      <div className="text-[11px] text-slate-400">
                        Safety: {p.safetyStock} • {p.leadTimeDays}d
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                      {p.supplierName}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => openEdit(p)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-navy-800"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(p)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-navy-800"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="py-10 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    No products match your search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Product Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {editing ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button
                onClick={() => setFormOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium mb-1">Product Name</label>
                <input
                  required
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">SKU</label>
                <input
                  required
                  value={formState.sku}
                  onChange={(e) => setFormState({ ...formState, sku: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Barcode</label>
                <input
                  value={formState.barcode}
                  onChange={(e) => setFormState({ ...formState, barcode: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Category</label>
                <input
                  required
                  value={formState.category}
                  onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Current Quantity</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={formState.quantity}
                  onChange={(e) =>
                    setFormState({ ...formState, quantity: Math.max(0, Number(e.target.value)) })
                  }
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Unit (e.g. bags, strips)</label>
                <input
                  required
                  value={formState.unit}
                  onChange={(e) => setFormState({ ...formState, unit: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Purchase Price</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={formState.purchasePrice}
                  onChange={(e) =>
                    setFormState({ ...formState, purchasePrice: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Selling Price</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={formState.sellingPrice}
                  onChange={(e) =>
                    setFormState({ ...formState, sellingPrice: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Min Threshold</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={formState.minThreshold}
                  onChange={(e) =>
                    setFormState({ ...formState, minThreshold: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Max Threshold</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={formState.maxThreshold}
                  onChange={(e) =>
                    setFormState({ ...formState, maxThreshold: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Safety Stock</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={formState.safetyStock}
                  onChange={(e) =>
                    setFormState({ ...formState, safetyStock: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Supplier</label>
                <select
                  value={formState.supplierId}
                  onChange={(e) => {
                    const sup = suppliers.find((s) => s.id === e.target.value);
                    setFormState({
                      ...formState,
                      supplierId: e.target.value,
                      leadTimeDays: sup?.leadTimeDays ?? formState.leadTimeDays,
                    });
                  }}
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
                <label className="block text-xs font-medium mb-1">Lead Time (Days)</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={formState.leadTimeDays}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      leadTimeDays: Math.max(1, Number(e.target.value)),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-sm font-semibold bg-navy-900 dark:bg-blue-600 text-white"
                >
                  {editing ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV Import Modal */}
      {csvOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold">Bulk CSV Product Import</h3>
              <button onClick={() => setCsvOpen(false)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              Upload a CSV file or paste CSV rows below. Required columns: <code>name</code>,{' '}
              <code>sku</code>.
            </p>
            <div className="flex items-center gap-3 mb-3">
              <input type="file" accept=".csv" onChange={handleCsvFile} className="text-xs" />
              <button
                type="button"
                onClick={downloadSampleCsv}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline ml-auto"
              >
                <Download className="w-3.5 h-3.5" /> Sample CSV
              </button>
            </div>
            <textarea
              rows={6}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={SAMPLE_PRODUCT_CSV}
              className="w-full p-3 rounded-xl text-xs font-mono bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
            />
            {csvErrors.length > 0 && (
              <div className="mt-2 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-xs text-rose-600 dark:text-rose-300">
                {csvErrors.map((err) => (
                  <div key={err}>{err}</div>
                ))}
              </div>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setCsvOpen(false)}
                className="px-4 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleCsvImport}
                disabled={!csvText.trim()}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-navy-900 dark:bg-blue-600 text-white disabled:opacity-50"
              >
                Import Products
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product"
        description={`Are you sure you want to delete "${deleteTarget?.name}" (${deleteTarget?.sku})? This action cannot be undone.`}
        confirmLabel="Delete"
        variant="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) await deleteProduct(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />

      <BarcodeScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={(code) => {
          setSearch(code);
          const match = products.find((p) => p.barcode === code || p.sku === code);
          addToast({
            type: match ? 'success' : 'info',
            title: match ? `Found: ${match.name}` : `Searched barcode: ${code}`,
            description: match
              ? `Current stock: ${match.quantity} ${match.unit}`
              : 'No exact barcode match found.',
          });
        }}
      />
    </div>
  );
};
