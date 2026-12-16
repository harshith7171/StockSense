import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  PackageCheck,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const LandingPage: React.FC = () => {
  const { loginDemo, user } = useApp();
  const navigate = useNavigate();

  const handleDemoStart = () => {
    loginDemo('admin');
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-white dark:bg-navy-950 text-slate-900 dark:text-slate-100">
      {/* Header */}
      <header className="border-b border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-navy-950/80 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-navy-800 to-blue-600 flex items-center justify-center text-white font-bold shadow">
              S
            </div>
            <span className="font-bold text-lg tracking-tight text-navy-900 dark:text-white">
              StockSense AI
            </span>
            <span className="hidden sm:inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              PS-L01
            </span>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-navy-900 dark:bg-blue-600 text-white hover:opacity-90 transition"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-900 transition"
                >
                  Sign In
                </Link>
                <button
                  onClick={handleDemoStart}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-navy-900 hover:bg-navy-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white shadow-sm transition"
                >
                  Launch Demo
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-navy-950 text-white py-20 sm:py-28">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(59,130,246,0.22),_transparent_55%)]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-blue-200 mb-6">
              <SparklesDot /> Logistics & Supply Chain Intelligence
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Predict Demand. Prevent Stockouts.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">
                Automate Restocking.
              </span>
            </h1>
            <p className="mt-5 text-lg text-slate-300 leading-relaxed max-w-xl">
              Built for small retailers, pharmacies, and growing businesses. Monitor real-time inventory health, detect excess stock, forecast 7/14/30-day demand, and generate supplier purchase orders in seconds.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <button
                onClick={handleDemoStart}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-lg shadow-blue-600/25 transition"
              >
                Try Interactive Demo (34 Products)
                <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold transition"
              >
                Sign In / Connect Firebase
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-6 text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Works Offline in Demo Mode
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Firebase Spark Free-Tier Ready
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> English • తెలుగు • हिन्दी
              </span>
            </div>
          </div>

          {/* Hero Preview Card */}
          <div className="rounded-2xl bg-navy-900/90 border border-white/10 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <div className="text-xs text-slate-400">Live Restocking Alert</div>
                <div className="text-sm font-semibold text-white">
                  Apex Retail & Pharmacy
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Health Score: 76/100
              </span>
            </div>

            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30">
              <div className="text-xs font-semibold text-rose-300 uppercase tracking-wider">
                Critical Stockout Warning
              </div>
              <p className="mt-1 text-sm text-white">
                Basmati Rice (5kg) has <span className="font-bold">15 bags</span> remaining and an average daily demand of <span className="font-bold">5 bags</span>. Stock may run out in <span className="font-bold text-rose-300">3 days</span>. Restock immediately.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="text-xs text-slate-400">7-Day Forecast</div>
                <div className="text-lg font-bold text-white mt-0.5">37 bags</div>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="text-xs text-slate-400">Reorder Point</div>
                <div className="text-lg font-bold text-amber-300 mt-0.5">25 bags</div>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="text-xs text-slate-400">Suggested PO</div>
                <div className="text-lg font-bold text-emerald-300 mt-0.5">+100 bags</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="text-3xl font-bold text-navy-900 dark:text-white">
            Everything Needed to Eliminate Stockouts & Overstock
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            Engineered with atomic stock transactions, statistical forecasting, and role-based business isolation.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: RefreshCw,
              title: 'Intelligent Restocking Engine',
              desc: 'Calculates Average Daily Demand, Reorder Point, Days Until Stockout, and Suggested Restock while accounting for pending POs.',
            },
            {
              icon: TrendingUp,
              title: 'Demand Forecasting & What-If',
              desc: 'Moving average + linear regression models predict 7, 14, and 30-day demand with festival/lead-time simulation.',
            },
            {
              icon: PackageCheck,
              title: 'Atomic Stock & Barcode Scan',
              desc: 'Prevent negative stock and duplicate entries with Firestore transactions, CSV bulk import, and camera barcode lookup.',
            },
            {
              icon: BarChart3,
              title: 'Valuation & Multi-Format Reports',
              desc: 'Daily, weekly, and monthly analytics with fast/slow-moving rankings and 1-click PDF, Excel, and CSV exports.',
            },
            {
              icon: ShieldCheck,
              title: 'Supplier & PO Workflow',
              desc: 'Generate draft purchase orders, require human confirmation before approval, and auto-update stock on receipt.',
            },
            {
              icon: Bot,
              title: 'Grounded AI Assistant',
              desc: 'Ask natural-language questions backed strictly by your authorized inventory data—never inventing numbers.',
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="p-6 rounded-2xl bg-slate-50 dark:bg-navy-900 border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600 transition-colors"
              >
                <div className="w-11 h-11 rounded-xl bg-navy-900 dark:bg-blue-600/20 text-white dark:text-blue-400 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-lg text-slate-900 dark:text-white">
                  {f.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {f.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

const SparklesDot = () => (
  <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
);
