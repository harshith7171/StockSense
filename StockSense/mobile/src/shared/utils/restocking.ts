import {
  Product,
  PurchaseOrder,
  RestockRecommendation,
  StockHealthStatus,
  StockTransaction,
} from '../types';

export interface RestockOptions {
  observationDays?: number;
  targetDaysOfStock?: number;
  excessMultiplier?: number;
  now?: Date;
}

/**
 * Classifies a product's stock health based on quantity, reorder point, days until stockout, and thresholds.
 */
export function classifyStockHealth(
  product: Product,
  reorderPoint: number,
  daysUntilStockout: number | null,
  excessMultiplier = 2.0
): StockHealthStatus {
  if (product.quantity <= 0) {
    return 'out_of_stock';
  }

  const criticalThreshold = Math.max(product.safetyStock, product.minThreshold * 0.5);
  if (
    product.quantity <= criticalThreshold ||
    (daysUntilStockout !== null && daysUntilStockout <= Math.max(3, product.leadTimeDays * 0.5))
  ) {
    return 'critical';
  }

  const effectiveReorderPoint = Math.max(reorderPoint, product.minThreshold);
  if (
    product.quantity <= effectiveReorderPoint ||
    (daysUntilStockout !== null && daysUntilStockout <= product.leadTimeDays + 2)
  ) {
    return 'low';
  }

  const excessThreshold =
    product.maxThreshold > 0
      ? product.maxThreshold
      : Math.max(effectiveReorderPoint * excessMultiplier, 50);

  if (product.quantity > excessThreshold) {
    return 'excess';
  }

  return 'healthy';
}

/**
 * Computes intelligent restocking recommendations for all products using:
 * - Average Daily Demand = Total Sales / Observation Days
 * - Reorder Point = Average Daily Demand * Supplier Lead Time + Safety Stock
 * - Days Until Stockout = Current Stock / Average Daily Demand
 * - Inventory Position = Current Stock + Pending Purchase Orders
 * - Suggested Restock = Max(0, Target Stock - Inventory Position)
 */
export function calculateRestockRecommendations(
  products: Product[],
  transactions: StockTransaction[],
  purchaseOrders: PurchaseOrder[],
  options: RestockOptions = {}
): RestockRecommendation[] {
  const observationDays = Math.max(1, options.observationDays ?? 30);
  const targetDaysOfStock = Math.max(7, options.targetDaysOfStock ?? 21);
  const excessMultiplier = options.excessMultiplier ?? 2.0;
  const now = options.now ?? new Date();
  const cutoffMs = now.getTime() - observationDays * 24 * 60 * 60 * 1000;

  // Map pending PO quantities by productId
  const pendingQtyMap = new Map<string, number>();
  for (const po of purchaseOrders) {
    if (po.status === 'pending_approval' || po.status === 'ordered') {
      for (const item of po.items) {
        pendingQtyMap.set(
          item.productId,
          (pendingQtyMap.get(item.productId) ?? 0) + item.quantity
        );
      }
    }
  }

  // Group outgoing transactions within observation window by productId
  const salesMap = new Map<string, { totalSales: number; activeDays: Set<string> }>();
  for (const tx of transactions) {
    if (tx.type !== 'out') continue;
    const txTime = new Date(tx.timestamp).getTime();
    if (Number.isNaN(txTime) || txTime <= cutoffMs || txTime > now.getTime()) continue;

    const dayKey = tx.timestamp.slice(0, 10);
    const entry = salesMap.get(tx.productId) ?? { totalSales: 0, activeDays: new Set<string>() };
    entry.totalSales += Math.max(0, tx.quantity);
    entry.activeDays.add(dayKey);
    salesMap.set(tx.productId, entry);
  }

  const recommendations: RestockRecommendation[] = products.map((product) => {
    const salesEntry = salesMap.get(product.id);
    const totalSalesInWindow = salesEntry?.totalSales ?? 0;
    const activeDaysCount = salesEntry?.activeDays.size ?? 0;

    const averageDailyDemand = Number((totalSalesInWindow / observationDays).toFixed(2));
    const zeroDemand = averageDailyDemand === 0;
    const insufficientData = activeDaysCount < 3 || totalSalesInWindow === 0;

    const leadTime = Math.max(1, product.leadTimeDays || 3);
    const reorderPoint = Math.ceil(averageDailyDemand * leadTime + (product.safetyStock || 0));

    const daysUntilStockout =
      averageDailyDemand > 0
        ? Number((product.quantity / averageDailyDemand).toFixed(1))
        : null;

    const pendingOrderQty = pendingQtyMap.get(product.id) ?? 0;
    const inventoryPosition = product.quantity + pendingOrderQty;

    // Target stock covers targetDaysOfStock + safetyStock, or at least max(minThreshold * 2, reorderPoint + safetyStock)
    const demandBasedTarget = Math.ceil(
      averageDailyDemand * targetDaysOfStock + (product.safetyStock || 0)
    );
    const fallbackTarget = Math.max(product.minThreshold * 2, product.safetyStock * 2, 20);
    const targetStock = zeroDemand
      ? Math.min(product.maxThreshold || fallbackTarget, fallbackTarget)
      : Math.min(
          product.maxThreshold > 0 ? product.maxThreshold : Number.MAX_SAFE_INTEGER,
          Math.max(demandBasedTarget, reorderPoint)
        );

    const status = classifyStockHealth(
      product,
      reorderPoint,
      daysUntilStockout,
      excessMultiplier
    );

    let suggestedRestockQty = 0;
    if (status === 'out_of_stock' || status === 'critical' || status === 'low') {
      suggestedRestockQty = Math.max(0, targetStock - inventoryPosition);
    }

    // Build clear, human-readable recommendation message
    let message = '';
    if (status === 'out_of_stock') {
      message = `${product.name} is out of stock (0 ${product.unit} remaining).${
        pendingOrderQty > 0
          ? ` ${pendingOrderQty} ${product.unit} already on pending PO.`
          : ' Restock immediately.'
      }`;
    } else if (status === 'critical') {
      const daysText =
        daysUntilStockout !== null
          ? ` Stock may run out in ${daysUntilStockout} days.`
          : ' Below critical safety threshold.';
      message = `${product.name} has ${product.quantity} ${product.unit} remaining${
        averageDailyDemand > 0
          ? ` and an average daily demand of ${averageDailyDemand} ${product.unit}`
          : ''
      }.${daysText} Restock immediately.`;
    } else if (status === 'low') {
      const daysText =
        daysUntilStockout !== null
          ? ` Estimated ${daysUntilStockout} days of stock left.`
          : '';
      message = `${product.name} is approaching reorder point (${reorderPoint} ${product.unit}).${daysText} Plan replenishment soon.`;
    } else if (status === 'excess') {
      message = `${product.name} has excess inventory (${product.quantity} ${product.unit} vs max ${product.maxThreshold} ${product.unit}). Consider promotions or pausing reorders.`;
    } else if (insufficientData) {
      message = `${product.name} is healthy (${product.quantity} ${product.unit}), with limited recent sales history for demand modeling.`;
    } else {
      message = `${product.name} is healthy (${product.quantity} ${product.unit}, ~${daysUntilStockout} days of cover).`;
    }

    const urgencyScore =
      status === 'out_of_stock'
        ? 100
        : status === 'critical'
          ? 85
          : status === 'low'
            ? 60
            : status === 'excess'
              ? 30
              : 10;

    return {
      product,
      status,
      averageDailyDemand,
      totalSalesInWindow,
      observationDays,
      reorderPoint,
      targetStock,
      pendingOrderQty,
      inventoryPosition,
      daysUntilStockout,
      suggestedRestockQty,
      insufficientData,
      zeroDemand,
      urgencyScore,
      message,
    };
  });

  return recommendations.sort((a, b) => b.urgencyScore - a.urgencyScore);
}

export interface InventoryHealthSummary {
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  counts: {
    healthy: number;
    low: number;
    critical: number;
    out_of_stock: number;
    excess: number;
  };
}

/**
 * Computes an overall 0-100 Inventory Health Score for the business.
 */
export function calculateInventoryHealthScore(
  recommendations: RestockRecommendation[]
): InventoryHealthSummary {
  const counts = {
    healthy: 0,
    low: 0,
    critical: 0,
    out_of_stock: 0,
    excess: 0,
  };

  for (const rec of recommendations) {
    counts[rec.status] += 1;
  }

  const total = recommendations.length;
  if (total === 0) {
    return { score: 100, grade: 'A', counts };
  }

  const weightedSum =
    counts.healthy * 100 +
    counts.excess * 70 +
    counts.low * 55 +
    counts.critical * 25 +
    counts.out_of_stock * 0;

  const score = Math.round(weightedSum / total);
  const grade =
    score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'F';

  return { score, grade, counts };
}
