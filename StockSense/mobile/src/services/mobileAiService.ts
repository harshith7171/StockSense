import { RestockRecommendation } from '../shared/types';

export interface MobileAiContext {
  businessName: string;
  currency: string;
  totalProducts: number;
  totalValue: number;
  healthScore: number;
  recommendations: RestockRecommendation[];
}

export async function askMobileInventoryAssistant(
  question: string,
  ctx: MobileAiContext,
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

  const effectiveKey =
    apiKey?.trim() || process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim();

  if (effectiveKey) {
    try {
      const systemPrompt = `You are StockSense AI Assistant for "${ctx.businessName}".
STRICT RULES:
1. Only use the authorized inventory snapshot below. Never invent quantities or demand numbers.
2. You CANNOT approve, submit, or modify purchase orders automatically.
3. Keep answers concise and grounded in exact numbers.

SNAPSHOT:
- Total Products: ${ctx.totalProducts}
- Inventory Cost Value: ${ctx.currency} ${ctx.totalValue.toFixed(0)}
- Health Score: ${ctx.healthScore}/100
- Critical/Out: ${critical.length}, Low: ${low.length}, Excess: ${excess.length}
- Items: ${JSON.stringify(compactSnapshot)}`;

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
      // Fallback to local deterministic analyzer
    }
  }

  const q = question.toLowerCase();

  if (q.includes('approve') || q.includes('place order') || q.includes('auto')) {
    return 'I cannot automatically approve or place purchase orders. Please confirm approval manually in the Purchase Orders screen.';
  }

  if (q.includes('excess') || q.includes('overstock') || q.includes('slow')) {
    if (excess.length === 0) return 'There are currently 0 products in excess inventory.';
    const list = excess
      .slice(0, 5)
      .map(
        (r) =>
          `• ${r.product.name}: ${r.product.quantity} ${r.product.unit} (max ${r.product.maxThreshold})`
      )
      .join('\n');
    return `Excess-stock items (${excess.length}):\n${list}`;
  }

  if (
    q.includes('restock') ||
    q.includes('critical') ||
    q.includes('shortage') ||
    q.includes('out')
  ) {
    const urgent = [...critical, ...low].slice(0, 5);
    if (urgent.length === 0) {
      return `All ${ctx.totalProducts} products are healthy with no urgent restocking needed.`;
    }
    const list = urgent
      .map(
        (r) =>
          `• ${r.product.name}: ${r.product.quantity} ${r.product.unit} left (${
            r.daysUntilStockout !== null ? `${r.daysUntilStockout}d cover` : '0 demand'
          }) → +${r.suggestedRestockQty} ${r.product.unit}`
      )
      .join('\n');
    return `Priority restocking (${critical.length} critical/out, ${low.length} low):\n${list}`;
  }

  const matched = ctx.recommendations.find(
    (r) =>
      q.includes(r.product.name.toLowerCase()) ||
      q.includes(r.product.sku.toLowerCase()) ||
      r.product.name
        .toLowerCase()
        .split(' ')
        .some((w) => w.length > 3 && q.includes(w))
  );

  if (matched) {
    return `${matched.product.name} (${matched.product.sku}):\n• Stock: ${matched.product.quantity} ${matched.product.unit}\n• Status: ${matched.status.replace('_', ' ').toUpperCase()}\n• Daily Demand: ${matched.averageDailyDemand}/day\n• Reorder Point: ${matched.reorderPoint}\n• ${matched.message}`;
  }

  return `${ctx.businessName} Summary:\n• Products: ${ctx.totalProducts} (Health: ${ctx.healthScore}/100)\n• Cost Value: ${ctx.currency} ${ctx.totalValue.toLocaleString()}\n• Critical/Out: ${critical.length} | Low: ${low.length} | Excess: ${excess.length}\n\nAsk about "critical items", "excess stock", or a product name.`;
}
