import { describe, expect, it } from 'vitest';
import { createDemoDataset } from '../src/data/demoData';
import {
  calculateInventoryHealthScore,
  calculateRestockRecommendations,
} from '../src/utils/restocking';
import {
  generateProductForecast,
  linearRegression,
  simulateWhatIfDemand,
} from '../src/utils/forecasting';
import { parseProductsCsv, SAMPLE_PRODUCT_CSV } from '../src/utils/csv';

describe('StockSense AI — Demo Dataset & Core Engines', () => {
  it('generates at least 30 products and 90 days of transaction history', () => {
    const demo = createDemoDataset(new Date('2026-12-16T10:00:00Z'));
    expect(demo.products.length).toBeGreaterThanOrEqual(30);
    expect(demo.suppliers.length).toBeGreaterThanOrEqual(5);
    expect(demo.purchaseOrders.length).toBeGreaterThanOrEqual(4);
    expect(demo.transactions.length).toBeGreaterThan(500);
  });

  it('computes accurate restocking metrics & pending PO inventory position', () => {
    const now = new Date('2026-12-16T10:00:00Z');
    const demo = createDemoDataset(now);
    const recs = calculateRestockRecommendations(
      demo.products,
      demo.transactions,
      demo.purchaseOrders,
      { observationDays: 30, targetDaysOfStock: 21, now }
    );

    const rice = recs.find((r) => r.product.id === 'prod-1');
    expect(rice).toBeDefined();
    expect(rice!.product.quantity).toBe(15);
    expect(rice!.averageDailyDemand).toBe(5);
    expect(rice!.daysUntilStockout).toBe(3);
    expect(rice!.status).toBe('critical');
    expect(rice!.pendingOrderQty).toBe(100); // PO-2026-002 has 100 bags pending_approval
    expect(rice!.inventoryPosition).toBe(115);

    const health = calculateInventoryHealthScore(recs);
    expect(health.score).toBeGreaterThan(0);
    expect(health.score).toBeLessThanOrEqual(100);
    expect(health.counts.out_of_stock).toBeGreaterThan(0);
    expect(health.counts.excess).toBeGreaterThan(0);
  });

  it('handles zero-demand products gracefully without NaN or Infinity', () => {
    const demo = createDemoDataset();
    const zeroProd = { ...demo.products[0], id: 'zero-1', quantity: 20 };
    const recs = calculateRestockRecommendations([zeroProd], [], []);
    expect(recs[0].zeroDemand).toBe(true);
    expect(recs[0].insufficientData).toBe(true);
    expect(recs[0].daysUntilStockout).toBeNull();
    expect(Number.isFinite(recs[0].reorderPoint)).toBe(true);
  });

  it('computes linear regression and 7/14/30-day demand forecasts', () => {
    const reg = linearRegression([2, 4, 6, 8]);
    expect(reg.slope).toBeCloseTo(2, 5);
    expect(reg.intercept).toBeCloseTo(2, 5);

    const now = new Date('2026-12-16T10:00:00Z');
    const demo = createDemoDataset(now);
    const forecast = generateProductForecast(
      demo.products[0],
      demo.transactions,
      30,
      30,
      now
    );

    expect(forecast.predicted7Days).toBeGreaterThan(0);
    expect(forecast.predicted14Days).toBeGreaterThanOrEqual(forecast.predicted7Days);
    expect(forecast.predicted30Days).toBeGreaterThanOrEqual(forecast.predicted14Days);
    expect(forecast.series.length).toBe(60); // 30 obs + 30 forecast
  });

  it('simulates what-if demand surges accurately', () => {
    const demo = createDemoDataset();
    const rice = demo.products[0];
    const sim = simulateWhatIfDemand(rice, 5, 0, 2.0, 4, 21);
    expect(sim.simulatedDailyDemand).toBe(10);
    expect(sim.simulatedDaysUntilStockout).toBe(1.5);
    expect(sim.simulatedReorderPoint).toBe(10 * 4 + rice.safetyStock);
  });

  it('parses CSV bulk product imports and rejects invalid rows', () => {
    const valid = parseProductsCsv(SAMPLE_PRODUCT_CSV);
    expect(valid.errors.length).toBe(0);
    expect(valid.products.length).toBe(2);
    expect(valid.products[0].sku).toBe('BEV-101');

    const invalid = parseProductsCsv('wrongheader\n123');
    expect(invalid.errors.length).toBeGreaterThan(0);
  });
});
