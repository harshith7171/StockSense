import { RestockRecommendation } from '../types';

export interface AiQueryContext {
  businessName: string;
  currency: string;
  totalProducts: number;
  totalValue: number;
  healthScore: number;
  recommendations: RestockRecommendation[];
}

/**
 * Answers inventory questions using ONLY authorized live inventory context.
 * Uses Gemini API if a key is provided; otherwise uses a deterministic grounded analyzer.
 * Never invents quantities or automatically approves purchase orders.
 */
export async function askInventoryAssistant(
  question: string,
  ctx: AiQueryContext,
  apiKey?: string
): Promise<string> {
  const critical = ctx.recommendations.filter(
    (r) => r.status === 'critical' || r.status === 'out_of_stock'
  );
  const low = ctx.recommendations.filter((r) => r.status === 'low');
  const excess = ctx.recommendations.filter((r) => r.status === 'excess');

  const compactSnapshot = ctx.recommendations.slice(0, 20).map((r) => ({
    name: r.product.name,
    sku: r.product.sku,
    qty: r.product.quantity,
    unit: r.product.unit,
    status: r.status,
    avgDailyDemand: r.averageDailyDemand,
    daysUntilStockout: r.daysUntilStockout,
    suggestedRestock: r.suggestedRestockQty,
    pendingPO: r.pendingOrderQty,
  }));

  const effectiveKey = apiKey?.trim() || import.meta.env.VITE_GEMINI_API_KEY?.trim();

  if (effectiveKey) {
    try {
      const systemPrompt = `You are StockSense AI Assistant for "${ctx.businessName}".
STRICT RULES:
1. Only use the authorized inventory snapshot below. Never invent or guess product quantities, prices, or demand numbers.
2. You CANNOT approve, submit, or modify purchase orders automatically—only recommend actions for human confirmation.
3. Keep answers concise, actionable, and grounded in exact numbers from the snapshot.

AUTHORIZED SNAPSHOT:
- Total Products: ${ctx.totalProducts}
- Inventory Cost Value: ${ctx.currency} ${ctx.totalValue.toFixed(0)}
- Health Score: ${ctx.healthScore}/100
- Out of stock / Critical count: ${critical.length}
- Low stock count: ${low.length}
- Excess stock count: ${excess.length}
- Top items: ${JSON.stringify(compactSnapshot)}`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
          effectiveKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [{ text: `${systemPrompt}\n\nUser Question: ${question}` }],
              },
            ],
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return text;
      }
    } catch {
      // Fall through to deterministic grounded analyzer
    }
  }

  // Deterministic grounded local assistant (works offline with zero API keys)
  const q = question.toLowerCase();

  if (q.includes('approve') || q.includes('place order') || q.includes('auto')) {
    return `I cannot automatically approve or place purchase orders. Please review the suggested quantities on the Restocking Engine or Purchase Orders page and confirm approval manually.`;
  }

  if (q.includes('excess') || q.includes('overstock') || q.includes('slow')) {
    if (excess.length === 0) {
      return `There are currently 0 products in excess inventory.`;
    }
    const list = excess
      .slice(0, 5)
      .map(
        (r) =>
          `• ${r.product.name}: ${r.product.quantity} ${r.product.unit} (max ${r.product.maxThreshold})`
      )
      .join('\n');
    return `Found ${excess.length} excess-stock items:\n${list}\n\nRecommendation: Pause reorders and consider promotional bundles.`;
  }

  if (q.includes('restock') || q.includes('critical') || q.includes('shortage') || q.includes('out')) {
    const urgent = [...critical, ...low].slice(0, 5);
    if (urgent.length === 0) {
      return `All ${ctx.totalProducts} products are currently healthy with no urgent restocking needed.`;
    }
    const list = urgent
      .map(
        (r) =>
          `• ${r.product.name}: ${r.product.quantity} ${r.product.unit} left (${
            r.daysUntilStockout !== null ? `${r.daysUntilStockout}d cover` : '0 demand'
          }) → Suggest +${r.suggestedRestockQty} ${r.product.unit}`
      )
      .join('\n');
    return `Priority restocking items (${critical.length} critical/out-of-stock, ${low.length} low):\n${list}\n\nYou can create draft Purchase Orders from the Restocking Engine page for human approval.`;
  }

  // Check if user mentioned a specific product name or SKU
  const matched = ctx.recommendations.find(
    (r) =>
      q.includes(r.product.name.toLowerCase()) ||
      q.includes(r.product.sku.toLowerCase()) ||
      r.product.name
        .toLowerCase()
        .split(' ')
        .some((word) => word.length > 3 && q.includes(word))
  );

  if (matched) {
    return `${matched.product.name} (${matched.product.sku}):\n• Current Stock: ${matched.product.quantity} ${matched.product.unit}\n• Status: ${matched.status.replace('_', ' ').toUpperCase()}\n• Avg Daily Demand: ${matched.averageDailyDemand} ${matched.product.unit}/day\n• Reorder Point: ${matched.reorderPoint} ${matched.product.unit}\n• Pending PO Qty: ${matched.pendingOrderQty} ${matched.product.unit}\n• Recommendation: ${matched.message}`;
  }

  return `Inventory Summary for ${ctx.businessName}:\n• Total Products: ${ctx.totalProducts} (Health Score: ${ctx.healthScore}/100)\n• Total Cost Value: ${ctx.currency} ${ctx.totalValue.toLocaleString()}\n• Out of Stock / Critical: ${critical.length} items\n• Low Stock: ${low.length} items\n• Excess Stock: ${excess.length} items\n\nAsk me about "critical items", "excess stock", or a specific product like "Basmati Rice".`;
}
