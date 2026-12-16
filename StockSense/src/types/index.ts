export type UserRole = 'admin' | 'employee';
export type Language = 'en' | 'te' | 'hi';
export type ThemeMode = 'light' | 'dark';

export type StockHealthStatus =
  | 'out_of_stock'
  | 'critical'
  | 'low'
  | 'healthy'
  | 'excess';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  businessId: string;
  createdAt: string;
}

export interface Business {
  id: string;
  name: string;
  industry: string;
  currency: string;
  ownerId: string;
  createdAt: string;
}

export interface BusinessMember {
  id: string;
  businessId: string;
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  joinedAt: string;
}

export interface Category {
  id: string;
  businessId: string;
  name: string;
  description?: string;
}

export interface Product {
  id: string;
  businessId: string;
  name: string;
  sku: string;
  barcode: string;
  category: string;
  quantity: number;
  purchasePrice: number;
  sellingPrice: number;
  minThreshold: number;
  maxThreshold: number;
  safetyStock: number;
  supplierId: string;
  supplierName: string;
  leadTimeDays: number;
  unit: string;
  createdAt: string;
  updatedAt: string;
}

export type TransactionType = 'in' | 'out' | 'adjustment';

export interface StockTransaction {
  id: string;
  businessId: string;
  productId: string;
  productName: string;
  sku: string;
  type: TransactionType;
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  unitPrice: number;
  reason: string;
  performedBy: string;
  idempotencyKey?: string;
  timestamp: string;
}

export interface Supplier {
  id: string;
  businessId: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  leadTimeDays: number;
  categories: string[];
  rating: number;
  createdAt: string;
}

export type PurchaseOrderStatus =
  | 'draft'
  | 'pending_approval'
  | 'ordered'
  | 'received'
  | 'cancelled';

export interface PurchaseOrderItem {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
}

export interface PurchaseOrder {
  id: string;
  businessId: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  status: PurchaseOrderStatus;
  items: PurchaseOrderItem[];
  totalAmount: number;
  expectedDeliveryDate: string;
  notes?: string;
  createdBy: string;
  approvedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export type NotificationType =
  | 'out_of_stock'
  | 'critical_stock'
  | 'low_stock'
  | 'excess_stock'
  | 'restock_reminder'
  | 'po_update';

export interface AppNotification {
  id: string;
  businessId: string;
  type: NotificationType;
  title: string;
  message: string;
  productId?: string;
  read: boolean;
  createdAt: string;
}

export interface BusinessSettings {
  id: string;
  businessId: string;
  businessName: string;
  currency: string;
  observationDays: number;
  targetDaysOfStock: number;
  excessMultiplier: number;
  enableBrowserPush: boolean;
  telegramBotToken?: string;
  telegramChatId?: string;
  geminiApiKey?: string;
  updatedAt: string;
}

export interface RestockRecommendation {
  product: Product;
  status: StockHealthStatus;
  averageDailyDemand: number;
  totalSalesInWindow: number;
  observationDays: number;
  reorderPoint: number;
  targetStock: number;
  pendingOrderQty: number;
  inventoryPosition: number;
  daysUntilStockout: number | null; // null if demand == 0
  suggestedRestockQty: number;
  insufficientData: boolean;
  zeroDemand: boolean;
  urgencyScore: number; // 0-100
  message: string;
}

export interface DailyDemandPoint {
  date: string; // YYYY-MM-DD
  actual: number | null;
  movingAverage: number | null;
  predicted: number | null;
}

export interface ForecastResult {
  productId: string;
  productName: string;
  observationDays: number;
  dataPointsCount: number;
  insufficientData: boolean;
  averageDailyDemand: number;
  sma7: number;
  sma14: number;
  regressionSlope: number;
  trend: 'increasing' | 'decreasing' | 'stable';
  trendPercent: number;
  predicted7Days: number;
  predicted14Days: number;
  predicted30Days: number;
  series: DailyDemandPoint[];
}

export interface ForecastRecord {
  id: string;
  businessId: string;
  productId: string;
  generatedAt: string;
  predicted7Days: number;
  predicted14Days: number;
  predicted30Days: number;
  trend: 'increasing' | 'decreasing' | 'stable';
}
