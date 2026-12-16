import React, { useState } from 'react';
import { Bot, Send, Sparkles, X, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { askInventoryAssistant } from '../services/geminiService';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

export const AIAssistantDrawer: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const {
    business,
    products,
    recommendations,
    healthSummary,
    settings,
  } = useApp();

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hello! I'm StockSense AI Assistant. I can answer questions using your live authorized inventory data (never inventing quantities or auto-approving orders). Try asking: "Which items are critical?" or "Tell me about Basmati Rice".`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const totalValue = products.reduce(
    (sum, p) => sum + p.quantity * p.purchasePrice,
    0
  );

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || loading) return;

    const userMsg: Message = { id: `u-${Date.now()}`, role: 'user', text: q };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const answer = await askInventoryAssistant(
        q,
        {
          businessName: business?.name ?? settings.businessName,
          currency: settings.currency,
          totalProducts: products.length,
          totalValue,
          healthScore: healthSummary.score,
          recommendations,
        },
        settings.geminiApiKey
      );
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: answer },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white dark:bg-navy-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-navy-900 text-white">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-blue-500/20 text-blue-300">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-sm">StockSense AI Assistant</h3>
            <p className="text-[11px] text-slate-300 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-400" />
              Grounded in live inventory data
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-line ${
                m.role === 'user'
                  ? 'bg-navy-800 text-white dark:bg-blue-600'
                  : 'bg-slate-100 dark:bg-navy-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {m.role === 'assistant' && (
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400 mb-1">
                  <Bot className="w-3.5 h-3.5" /> StockSense AI
                </div>
              )}
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="text-xs text-slate-500 dark:text-slate-400 animate-pulse">
            Analyzing live inventory...
          </div>
        )}
      </div>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-navy-950">
        <div className="flex gap-1.5 mb-2 flex-wrap">
          {['Critical items?', 'Excess stock?', 'Basmati Rice'].map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => setInput(chip)}
              className="text-[11px] px-2.5 py-1 rounded-full bg-white dark:bg-navy-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400"
            >
              {chip}
            </button>
          ))}
        </div>
        <form onSubmit={handleSend} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about stock, demand, or restocking..."
            className="flex-1 px-3 py-2 rounded-xl text-sm bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="p-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
