export interface User {
  id: string;
  username: string;
  fullName: string;
  role: 'admin' | 'staff';
  active?: boolean;
  createdAt?: string;
}

export interface Medicine {
  id: string;
  code: string;
  name: string;
  activeIngredient: string;
  unit: string;
  category: string;
  stock: number;
  minStock: number;
  price: number;
  importPrice: number;
  location: string;
}

export interface MedicineBatch {
  id: string;
  medicineId: string;
  medicineName: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  importPrice: number;
}

export interface ImportItem {
  medicineId: string;
  medicineName: string;
  quantity: number;
  importPrice: number;
  expiryDate: string;
  batchNumber: string;
}

export interface ImportInvoice {
  id: string;
  code: string;
  importDate: string;
  supplier: string;
  createdById: string;
  createdByName: string;
  items: ImportItem[];
  totalAmount: number;
  note: string;
}

export interface ExportItem {
  medicineId: string;
  medicineName: string;
  quantity: number;
  price: number;
  batchNumber: string;
}

export interface ExportInvoice {
  id: string;
  code: string;
  exportDate: string;
  customer: string;
  createdById: string;
  createdByName: string;
  items: ExportItem[];
  totalAmount: number;
  note: string;
}

export interface StocktakeItem {
  medicineId: string;
  medicineName: string;
  systemStock: number;
  actualStock: number;
  discrepancy: number;
  reason: string;
}

export interface StocktakeRecord {
  id: string;
  code: string;
  stocktakeDate: string;
  createdById: string;
  createdByName: string;
  items: StocktakeItem[];
  note: string;
  status: 'draft' | 'completed';
}

export interface DashboardMetrics {
  totalMedicines: number;
  lowStockCount: number;
  expiredOrNearExpiredCount: number;
  totalInventoryCost: number;
  totalInventoryValue: number;
  potentialProfit: number;
}

export interface ChartItem {
  date: string;
  fullDate: string;
  importValue: number;
  exportValue: number;
  revenue: number;
}

export interface ExpirationAlert {
  type: 'expired' | 'near_expiry';
  medicineId: string;
  medicineName: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  daysRemaining: number;
}

export interface LowStockAlert {
  medicineId: string;
  medicineName: string;
  code: string;
  stock: number;
  minStock: number;
  unit: string;
  category: string;
  location: string;
}

export interface AlertData {
  expirations: ExpirationAlert[];
  lowStocks: LowStockAlert[];
}

export interface InventoryReportItem {
  medicineId: string;
  code: string;
  name: string;
  unit: string;
  category: string;
  beginStock: number;
  importQty: number;
  exportQty: number;
  endStock: number;
  importValue: number;
  exportValue: number;
}
