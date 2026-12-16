import React from 'react';
import { Bell, CheckCheck, AlertTriangle, PackageX, Layers } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const NotificationsPage: React.FC = () => {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useApp();

  const iconForType = (type: string) => {
    if (type === 'out_of_stock') return <PackageX className="w-5 h-5 text-red-500" />;
    if (type === 'critical_stock' || type === 'low_stock')
      return <AlertTriangle className="w-5 h-5 text-amber-500" />;
    if (type === 'excess_stock') return <Layers className="w-5 h-5 text-indigo-500" />;
    return <Bell className="w-5 h-5 text-blue-500" />;
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Notification Centre
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time stockout, low-stock, excess inventory, and PO alerts.
          </p>
        </div>
        <button
          onClick={markAllNotificationsRead}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50"
        >
          <CheckCheck className="w-4 h-4 text-emerald-500" /> Mark all read
        </button>
      </div>

      <div className="space-y-3">
        {notifications.map((n) => (
          <div
            key={n.id}
            onClick={() => !n.read && markNotificationRead(n.id)}
            className={`p-4 rounded-2xl border transition cursor-pointer flex items-start gap-3.5 ${
              n.read
                ? 'bg-white/70 dark:bg-navy-900/60 border-slate-200 dark:border-slate-800 opacity-75'
                : 'bg-white dark:bg-navy-900 border-blue-200 dark:border-blue-800 shadow-sm'
            }`}
          >
            <div className="p-2 rounded-xl bg-slate-100 dark:bg-navy-800 shrink-0">
              {iconForType(n.type)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
                  {n.title}
                </h3>
                {!n.read && (
                  <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                )}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                {n.message}
              </p>
              <div className="text-[11px] text-slate-400 mt-1.5">
                {new Date(n.createdAt).toLocaleString()}
              </div>
            </div>
          </div>
        ))}
        {notifications.length === 0 && (
          <div className="p-10 text-center text-sm text-slate-500">
            No notifications yet.
          </div>
        )}
      </div>
    </div>
  );
};
