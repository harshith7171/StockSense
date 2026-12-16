import React, { useState } from 'react';
import { RotateCcw, Save, Shield } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ConfirmDialog } from '../components/ConfirmDialog';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, isDemoMode, resetDemoData, user, addToast } = useApp();

  const [form, setForm] = useState({
    businessName: settings.businessName,
    currency: settings.currency,
    observationDays: settings.observationDays,
    targetDaysOfStock: settings.targetDaysOfStock,
    excessMultiplier: settings.excessMultiplier,
    enableBrowserPush: settings.enableBrowserPush,
    telegramBotToken: settings.telegramBotToken ?? '',
    telegramChatId: settings.telegramChatId ?? '',
    geminiApiKey: settings.geminiApiKey ?? '',
  });

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.enableBrowserPush && 'Notification' in window) {
      await Notification.requestPermission();
    }
    await updateSettings(form);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Workspace Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Configure restocking parameters, optional AI/Telegram integrations, and demo controls.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="p-6 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 space-y-5 shadow-sm"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Business Name</label>
            <input
              required
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Currency</label>
            <select
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Demand Observation Window (Days)
            </label>
            <input
              type="number"
              min={7}
              max={90}
              value={form.observationDays}
              onChange={(e) =>
                setForm({ ...form, observationDays: Number(e.target.value) })
              }
              className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Target Days of Stock Cover
            </label>
            <input
              type="number"
              min={7}
              max={90}
              value={form.targetDaysOfStock}
              onChange={(e) =>
                setForm({ ...form, targetDaysOfStock: Number(e.target.value) })
              }
              className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
            />
          </div>
        </div>

        <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
          <h3 className="text-sm font-semibold">Optional Integrations (Free Tier / BYO Key)</h3>
          <div>
            <label className="block text-xs font-medium mb-1">
              Gemini API Key (Optional — AI Assistant falls back to local engine if blank)
            </label>
            <input
              type="password"
              value={form.geminiApiKey}
              onChange={(e) => setForm({ ...form, geminiApiKey: e.target.value })}
              placeholder="AIza..."
              className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">
                Telegram Bot Token (Optional)
              </label>
              <input
                type="password"
                value={form.telegramBotToken}
                onChange={(e) => setForm({ ...form, telegramBotToken: e.target.value })}
                placeholder="123456:ABC..."
                className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Telegram Chat ID (Optional)
              </label>
              <input
                value={form.telegramChatId}
                onChange={(e) => setForm({ ...form, telegramChatId: e.target.value })}
                placeholder="-100..."
                className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={form.enableBrowserPush}
              onChange={(e) =>
                setForm({ ...form, enableBrowserPush: e.target.checked })
              }
              className="rounded accent-blue-600"
            />
            Enable Browser Push Notifications for critical stockout alerts
          </label>
        </div>

        <div className="flex items-center justify-between pt-2">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-emerald-500" />
            Signed in as <strong>{user?.role.toUpperCase()}</strong>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold bg-navy-900 hover:bg-navy-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white"
          >
            <Save className="w-4 h-4" /> Save Settings
          </button>
        </div>
      </form>

      {isDemoMode && (
        <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-sm text-amber-900 dark:text-amber-200">
              Reset Demo Dataset
            </h3>
            <p className="text-xs text-amber-800 dark:text-amber-300/80">
              Restore the original 34 products, 90-day transaction history, and sample POs.
            </p>
          </div>
          <button
            onClick={() => setResetConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
          </button>
        </div>
      )}

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset Demo Dataset"
        description="This will erase any changes made in Demo Mode and restore the 34 sample products and 90-day synthetic history."
        confirmLabel="Reset Data"
        variant="danger"
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          resetDemoData();
          setResetConfirmOpen(false);
          addToast({ type: 'info', title: 'Demo data restored' });
        }}
      />
    </div>
  );
};
