import { DailyDemandPoint, ForecastResult, Product, StockTransaction } from '../types';

/**
 * Formats a Date as YYYY-MM-DD in local/ISO calendar order.
 */
function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Computes Ordinary Least Squares (OLS) linear regression on y[0..n-1].
 */
export function linearRegression(values: number[]): { slope: number; intercept: number } {
  const n = values.length;
  if (n === 0) return { slope: 0, intercept: 0 };
  if (n === 1) return { slope: 0, intercept: values[0] };

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;

  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumXX += i * i;
  }

  const denom = n * sumXX - sumX * sumX;
  if (denom === 0) {
    return { slope: 0, intercept: sumY / n };
  }

  const slope = (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;
  return { slope, intercept };
}

/**
 * Generates demand forecast for a product using Moving Average (7d & 14d) + Linear Regression.
 */
export function generateProductForecast(
  product: Product,
  transactions: StockTransaction[],
  observationDays = 30,
  forecastHorizonDays = 30,
  now: Date = new Date()
): ForecastResult {
  const obsDays = Math.max(7, observationDays);
  const horizon = Math.max(7, forecastHorizonDays);

  // Build daily buckets for [now - obsDays + 1 ... now]
  const dailyMap = new Map<string, number>();
  const startDate = new Date(now);
  startDate.setUTCHours(0, 0, 0, 0);
  startDate.setUTCDate(startDate.getUTCDate() - (obsDays - 1));

  for (let i = 0; i < obsDays; i++) {
    const d = new Date(startDate);
    d.setUTCDate(startDate.getUTCDate() + i);
    dailyMap.set(toDateKey(d), 0);
  }

  let activeSalesDays = 0;
  const activeDaySet = new Set<string>();

  for (const tx of transactions) {
    if (tx.productId !== product.id || tx.type !== 'out') continue;
    const key = tx.timestamp.slice(0, 10);
    if (dailyMap.has(key)) {
      dailyMap.set(key, (dailyMap.get(key) ?? 0) + Math.max(0, tx.quantity));
      activeDaySet.add(key);
    }
  }
  activeSalesDays = activeDaySet.size;

  const sortedDates = Array.from(dailyMap.keys()).sort();
  const actualValues = sortedDates.map((d) => dailyMap.get(d) ?? 0);

  const totalSales = actualValues.reduce((acc, v) => acc + v, 0);
  const averageDailyDemand = Number((totalSales / obsDays).toFixed(2));

  const last7 = actualValues.slice(-7);
  const last14 = actualValues.slice(-14);
  const sma7 = Number((last7.reduce((a, b) => a + b, 0) / Math.max(1, last7.length)).toFixed(2));
  const sma14 = Number((last14.reduce((a, b) => a + b, 0) / Math.max(1, last14.length)).toFixed(2));

  const { slope, intercept } = linearRegression(actualValues);

  // Determine trend direction relative to averageDailyDemand
  let trend: 'increasing' | 'decreasing' | 'stable' = 'stable';
  let trendPercent = 0;
  if (averageDailyDemand > 0) {
    // 14-day projected shift percentage
    trendPercent = Number((((slope * 14) / averageDailyDemand) * 100).toFixed(1));
    if (trendPercent > 5) trend = 'increasing';
    else if (trendPercent < -5) trend = 'decreasing';
  }

  const insufficientData = activeSalesDays < 5 || totalSales === 0;

  // Build combined historical + predicted chart series
  const series: DailyDemandPoint[] = [];

  for (let i = 0; i < sortedDates.length; i++) {
    const windowStart = Math.max(0, i - 6);
    const windowSlice = actualValues.slice(windowStart, i + 1);
    const ma = Number(
      (windowSlice.reduce((a, b) => a + b, 0) / windowSlice.length).toFixed(2)
    );
    series.push({
      date: sortedDates[i],
      actual: actualValues[i],
      movingAverage: ma,
      predicted: i === sortedDates.length - 1 ? ma : null,
    });
  }

  const predictForOffset = (dayOffset: number): number => {
    const regVal = intercept + slope * (obsDays - 1 + dayOffset);
    // Blend 50% linear regression and 50% 7-day SMA for stability against outliers
    const blended = 0.5 * regVal + 0.5 * sma7;
    return Number(Math.max(0, blended).toFixed(2));
  };

  let predicted7Days = 0;
  let predicted14Days = 0;
  let predicted30Days = 0;

  for (let step = 1; step <= horizon; step++) {
    const d = new Date(now);
    d.setUTCHours(0, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() + step);
    const pred = predictForOffset(step);

    if (step <= 7) predicted7Days += pred;
    if (step <= 14) predicted14Days += pred;
    if (step <= 30) predicted30Days += pred;

    series.push({
      date: toDateKey(d),
      actual: null,
      movingAverage: null,
      predicted: pred,
    });
  }

  return {
    productId: product.id,
    productName: product.name,
    observationDays: obsDays,
    dataPointsCount: activeSalesDays,
    insufficientData,
    averageDailyDemand,
    sma7,
    sma14,
    regressionSlope: Number(slope.toFixed(4)),
    trend,
    trendPercent,
    predicted7Days: Math.round(predicted7Days),
    predicted14Days: Math.round(predicted14Days),
    predicted30Days: Math.round(predicted30Days),
    series,
  };
}

export interface WhatIfSimulationResult {
  simulatedDailyDemand: number;
  simulatedLeadTime: number;
  simulatedReorderPoint: number;
  simulatedDaysUntilStockout: number | null;
  simulatedTargetStock: number;
  simulatedSuggestedRestock: number;
}

/**
 * Simulates what-if demand multiplier (e.g., 1.5x for festival season) and lead time changes.
 */
export function simulateWhatIfDemand(
  product: Product,
  baseDailyDemand: number,
  pendingOrderQty: number,
  demandMultiplier: number,
  leadTimeDaysOverride?: number,
  targetDaysOfStock = 21
): WhatIfSimulationResult {
  const simulatedDailyDemand = Number(Math.max(0, baseDailyDemand * demandMultiplier).toFixed(2));
  const simulatedLeadTime = Math.max(1, leadTimeDaysOverride ?? product.leadTimeDays);
  const simulatedReorderPoint = Math.ceil(
    simulatedDailyDemand * simulatedLeadTime + product.safetyStock
  );
  const simulatedDaysUntilStockout =
    simulatedDailyDemand > 0
      ? Number((product.quantity / simulatedDailyDemand).toFixed(1))
      : null;

  const simulatedTargetStock = Math.max(
    simulatedReorderPoint,
    Math.ceil(simulatedDailyDemand * targetDaysOfStock + product.safetyStock)
  );
  const inventoryPosition = product.quantity + pendingOrderQty;
  const simulatedSuggestedRestock = Math.max(0, simulatedTargetStock - inventoryPosition);

  return {
    simulatedDailyDemand,
    simulatedLeadTime,
    simulatedReorderPoint,
    simulatedDaysUntilStockout,
    simulatedTargetStock,
    simulatedSuggestedRestock,
  };
}
