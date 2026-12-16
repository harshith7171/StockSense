import React from 'react';
import { PurchaseOrderStatus, StockHealthStatus } from '../types';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';

export const StockStatusBadge: React.FC<{ status: StockHealthStatus }> = ({ status }) => {
  const { language } = useApp();

  const styles: Record<StockHealthStatus, string> = {
    healthy:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
    low: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
    critical:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
    out_of_stock:
      'bg-red-100 text-red-800 border-red-300 dark:bg-red-950/70 dark:text-red-300 dark:border-red-800',
    excess:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800',
  };

  const dotColors: Record<StockHealthStatus, string> = {
    healthy: 'bg-emerald-500',
    low: 'bg-amber-500',
    critical: 'bg-rose-500',
    out_of_stock: 'bg-red-600',
    excess: 'bg-indigo-500',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${styles[status]}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dotColors[status]}`} />
      {t(language, `status_${status}`)}
    </span>
  );
};

export const PoStatusBadge: React.FC<{ status: PurchaseOrderStatus }> = ({ status }) => {
  const styles: Record<PurchaseOrderStatus, string> = {
    draft: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    pending_approval:
      'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    ordered: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
    received:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    cancelled: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
  };

  const labels: Record<PurchaseOrderStatus, string> = {
    draft: 'Draft',
    pending_approval: 'Pending Approval',
    ordered: 'Ordered',
    received: 'Received',
    cancelled: 'Cancelled',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
};
