import fs from 'fs';
import path from 'path';

// Define DB file path
const DB_FILE = path.join(process.cwd(), 'db.json');

export interface User {
  id: string;
  username: string;
  passwordHash: string; // Plain md5 or simple hash for demo purposes
  fullName: string;
  role: 'admin' | 'staff';
  active: boolean;
  createdAt: string;
}

export interface Medicine {
  id: string;
  code: string;
  name: string;
  activeIngredient: string; // Hoạt chất
  unit: string; // Đơn vị tính (Hộp, Viên, Chai, ...)
  category: string; // Nhóm thuốc
  stock: number; // Tổng tồn kho
  minStock: number; // Tồn kho tối thiểu
  price: number; // Giá bán lẻ
  importPrice: number; // Giá nhập
  location: string; // Vị trí
}

export interface MedicineBatch {
  id: string;
  medicineId: string;
  medicineName: string;
  batchNumber: string;
  expiryDate: string; // YYYY-MM-DD
  quantity: number; // Số lượng tồn trong lô này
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
  batchNumber: string; // Lô xuất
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
  discrepancy: number; // Chênh lệch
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

export interface DatabaseSchema {
  users: User[];
  medicines: Medicine[];
  batches: MedicineBatch[];
  imports: ImportInvoice[];
  exports: ExportInvoice[];
  stocktakes: StocktakeRecord[];
}

// Simple hash helper to avoid heavy crypto libraries for password storage
function hashPassword(password: string): string {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  return 'hash_' + Math.abs(hash).toString(16);
}

const DEFAULT_DB: DatabaseSchema = {
  users: [
    {
      id: 'u1',
      username: 'admin',
      passwordHash: hashPassword('admin123'),
      fullName: 'Quản Trị Viên (Admin)',
      role: 'admin',
      active: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'u2',
      username: 'nhanvien',
      passwordHash: hashPassword('staff123'),
      fullName: 'Dược Sĩ Nguyễn Văn A',
      role: 'staff',
      active: true,
      createdAt: new Date().toISOString()
    }
  ],
  medicines: [
    {
      id: 'm1',
      code: 'THUOC001',
      name: 'Paracetamol 500mg',
      activeIngredient: 'Paracetamol',
      unit: 'Hộp',
      category: 'Giảm đau, hạ sốt',
      stock: 120,
      minStock: 50,
      price: 45000,
      importPrice: 35000,
      location: 'Kệ A1'
    },
    {
      id: 'm2',
      code: 'THUOC002',
      name: 'Amoxicillin 500mg',
      activeIngredient: 'Amoxicillin',
      unit: 'Hộp',
      category: 'Kháng sinh',
      stock: 15,
      minStock: 30, // Trigger low stock alert
      price: 110000,
      importPrice: 90000,
      location: 'Kệ B2 - Tủ Lạnh'
    },
    {
      id: 'm3',
      code: 'THUOC003',
      name: 'Ginko Biloba 120mg',
      activeIngredient: 'Bạch quả',
      unit: 'Hộp',
      category: 'Tuần hoàn não',
      stock: 80,
      minStock: 20,
      price: 150000,
      importPrice: 120000,
      location: 'Kệ C1'
    },
    {
      id: 'm4',
      code: 'THUOC004',
      name: 'Panadol Extra',
      activeIngredient: 'Paracetamol, Caffeine',
      unit: 'Vỉ',
      category: 'Giảm đau, hạ sốt',
      stock: 250,
      minStock: 100,
      price: 12000,
      importPrice: 8500,
      location: 'Kệ A2'
    }
  ],
  batches: [
    {
      id: 'b1',
      medicineId: 'm1',
      medicineName: 'Paracetamol 500mg',
      batchNumber: 'L0124',
      expiryDate: '2026-12-31', // Future (OK)
      quantity: 120,
      importPrice: 35000
    },
    {
      id: 'b2',
      medicineId: 'm2',
      medicineName: 'Amoxicillin 500mg',
      batchNumber: 'L0224',
      expiryDate: '2026-06-30', // Soon or Expired based on current time (July 2026)
      quantity: 15,
      importPrice: 90000
    },
    {
      id: 'b3',
      medicineId: 'm3',
      medicineName: 'Ginko Biloba 120mg',
      batchNumber: 'L0323',
      expiryDate: '2025-10-15', // Expired!
      quantity: 50,
      importPrice: 120000
    },
    {
      id: 'b4',
      medicineId: 'm3',
      medicineName: 'Ginko Biloba 120mg',
      batchNumber: 'L0424',
      expiryDate: '2027-04-18', // Future
      quantity: 30,
      importPrice: 120000
    }
  ],
  imports: [
    {
      id: 'i1',
      code: 'PNK001',
      importDate: '2026-05-10T09:00:00.000Z',
      supplier: 'Dược phẩm Trung Ương 1',
      createdById: 'u2',
      createdByName: 'Dược Sĩ Nguyễn Văn A',
      items: [
        {
          medicineId: 'm1',
          medicineName: 'Paracetamol 500mg',
          quantity: 120,
          importPrice: 35000,
          expiryDate: '2026-12-31',
          batchNumber: 'L0124'
        }
      ],
      totalAmount: 4200000,
      note: 'Nhập kho định kỳ đầu tháng'
    }
  ],
  exports: [
    {
      id: 'e1',
      code: 'PXK001',
      exportDate: '2026-06-15T14:30:00.000Z',
      customer: 'Nhà thuốc số 5 Hà Nội',
      createdById: 'u2',
      createdByName: 'Dược Sĩ Nguyễn Văn A',
      items: [
        {
          medicineId: 'm1',
          medicineName: 'Paracetamol 500mg',
          quantity: 20,
          price: 45000,
          batchNumber: 'L0124'
        }
      ],
      totalAmount: 90000,
      note: 'Xuất lẻ đại lý'
    }
  ],
  stocktakes: [
    {
      id: 's1',
      code: 'PKK001',
      stocktakeDate: '2026-07-01T16:00:00.000Z',
      createdById: 'u1',
      createdByName: 'Quản Trị Viên (Admin)',
      items: [
        {
          medicineId: 'm1',
          medicineName: 'Paracetamol 500mg',
          systemStock: 120,
          actualStock: 120,
          discrepancy: 0,
          reason: 'Trùng khớp hoàn toàn'
        }
      ],
      note: 'Kiểm kê định kỳ tháng 7',
      status: 'completed'
    }
  ]
};

// Database class
export class JsonDB {
  private static instance: JsonDB;
  private data: DatabaseSchema;

  private constructor() {
    this.data = this.load();
  }

  public static getInstance(): JsonDB {
    if (!JsonDB.instance) {
      JsonDB.instance = new JsonDB();
    }
    return JsonDB.instance;
  }

  private load(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(fileContent);
        // Basic validation of fields to avoid corrupted JSON errors
        if (parsed && parsed.users && parsed.medicines && parsed.batches) {
          return parsed;
        }
      }
      // If not exists or corrupted, write default and return
      this.saveData(DEFAULT_DB);
      return JSON.parse(JSON.stringify(DEFAULT_DB));
    } catch (e) {
      console.error('Error loading DB file, fallback to defaults', e);
      return JSON.parse(JSON.stringify(DEFAULT_DB));
    }
  }

  private saveData(data: DatabaseSchema): void {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Error writing to DB file', e);
    }
  }

  public getRawData(): DatabaseSchema {
    return this.data;
  }

  public persist(): void {
    this.saveData(this.data);
  }

  // --- Auth & Users Helpers ---
  public verifyUser(username: string, passwordPlain: string): User | null {
    const hashed = hashPassword(passwordPlain);
    const user = this.data.users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.passwordHash === hashed);
    if (user && user.active) {
      return user;
    }
    return null;
  }

  public registerUser(username: string, passwordPlain: string, fullName: string, role: 'admin' | 'staff'): User | null {
    if (this.data.users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
      return null; // Username exists
    }
    const newUser: User = {
      id: 'u_' + Math.random().toString(36).substr(2, 9),
      username,
      passwordHash: hashPassword(passwordPlain),
      fullName,
      role,
      active: true,
      createdAt: new Date().toISOString()
    };
    this.data.users.push(newUser);
    this.persist();
    return newUser;
  }

  public updateUser(userId: string, updates: Partial<Omit<User, 'id' | 'passwordHash' | 'createdAt'>> & { password?: string }): User | null {
    const userIndex = this.data.users.findIndex(u => u.id === userId);
    if (userIndex === -1) return null;

    const user = this.data.users[userIndex];
    if (updates.password) {
      user.passwordHash = hashPassword(updates.password);
    }
    if (updates.fullName !== undefined) user.fullName = updates.fullName;
    if (updates.role !== undefined) user.role = updates.role;
    if (updates.active !== undefined) user.active = updates.active;

    this.persist();
    return user;
  }

  // --- Medicine Helpers ---
  public addMedicine(med: Omit<Medicine, 'id' | 'stock'>): Medicine {
    const id = 'm_' + Math.random().toString(36).substr(2, 9);
    const newMed: Medicine = {
      ...med,
      id,
      stock: 0 // Will be added via Import
    };
    this.data.medicines.push(newMed);
    this.persist();
    return newMed;
  }

  public updateMedicine(id: string, updates: Partial<Omit<Medicine, 'id' | 'stock'>>): Medicine | null {
    const med = this.data.medicines.find(m => m.id === id);
    if (!med) return null;

    Object.assign(med, updates);
    this.persist();
    return med;
  }

  public deleteMedicine(id: string): boolean {
    const initialLen = this.data.medicines.length;
    this.data.medicines = this.data.medicines.filter(m => m.id !== id);
    this.data.batches = this.data.batches.filter(b => b.medicineId !== id);
    this.persist();
    return this.data.medicines.length < initialLen;
  }

  // --- Import Helpers ---
  public addImport(inv: Omit<ImportInvoice, 'id' | 'code' | 'totalAmount'>): ImportInvoice {
    const id = 'i_' + Math.random().toString(36).substr(2, 9);
    const code = `PNK${String(this.data.imports.length + 1).padStart(4, '0')}`;
    
    let totalAmount = 0;
    const processedItems = inv.items.map(item => {
      totalAmount += item.quantity * item.importPrice;
      
      // Update Medicine Catalog total stock and latest import price
      const medicine = this.data.medicines.find(m => m.id === item.medicineId);
      if (medicine) {
        medicine.stock += item.quantity;
        medicine.importPrice = item.importPrice;
      }

      // Add or update batch
      const existingBatchIndex = this.data.batches.findIndex(
        b => b.medicineId === item.medicineId && b.batchNumber === item.batchNumber
      );

      if (existingBatchIndex !== -1) {
        this.data.batches[existingBatchIndex].quantity += item.quantity;
        this.data.batches[existingBatchIndex].expiryDate = item.expiryDate;
        this.data.batches[existingBatchIndex].importPrice = item.importPrice;
      } else {
        this.data.batches.push({
          id: 'b_' + Math.random().toString(36).substr(2, 9),
          medicineId: item.medicineId,
          medicineName: item.medicineName,
          batchNumber: item.batchNumber,
          expiryDate: item.expiryDate,
          quantity: item.quantity,
          importPrice: item.importPrice
        });
      }

      return item;
    });

    const newInvoice: ImportInvoice = {
      ...inv,
      id,
      code,
      items: processedItems,
      totalAmount
    };

    this.data.imports.push(newInvoice);
    this.persist();
    return newInvoice;
  }

  // --- Export Helpers ---
  public addExport(inv: Omit<ExportInvoice, 'id' | 'code' | 'totalAmount'>): { invoice: ExportInvoice | null; error?: string } {
    const id = 'e_' + Math.random().toString(36).substr(2, 9);
    const code = `PXK${String(this.data.exports.length + 1).padStart(4, '0')}`;
    
    // First, validate stock levels on selected batches
    for (const item of inv.items) {
      const batch = this.data.batches.find(
        b => b.medicineId === item.medicineId && b.batchNumber === item.batchNumber
      );
      if (!batch || batch.quantity < item.quantity) {
        return {
          invoice: null,
          error: `Thuốc "${item.medicineName}" thuộc lô "${item.batchNumber}" không đủ tồn kho (Yêu cầu: ${item.quantity}, Hiện có: ${batch ? batch.quantity : 0}).`
        };
      }
    }

    let totalAmount = 0;
    // Process export and deduct stock
    const processedItems = inv.items.map(item => {
      totalAmount += item.quantity * item.price;
      
      // Deduct medicine total stock
      const medicine = this.data.medicines.find(m => m.id === item.medicineId);
      if (medicine) {
        medicine.stock = Math.max(0, medicine.stock - item.quantity);
      }

      // Deduct batch quantity
      const batch = this.data.batches.find(
        b => b.medicineId === item.medicineId && b.batchNumber === item.batchNumber
      );
      if (batch) {
        batch.quantity = Math.max(0, batch.quantity - item.quantity);
      }

      return item;
    });

    // Clean up empty batches
    this.data.batches = this.data.batches.filter(b => b.quantity > 0);

    const newInvoice: ExportInvoice = {
      ...inv,
      id,
      code,
      items: processedItems,
      totalAmount
    };

    this.data.exports.push(newInvoice);
    this.persist();
    return { invoice: newInvoice };
  }

  // --- Stocktake Helpers ---
  public addStocktake(rec: Omit<StocktakeRecord, 'id' | 'code'>): StocktakeRecord {
    const id = 's_' + Math.random().toString(36).substr(2, 9);
    const code = `PKK${String(this.data.stocktakes.length + 1).padStart(4, '0')}`;

    if (rec.status === 'completed') {
      // Apply discrepancy adjustments to medicines stock
      rec.items.forEach(item => {
        const medicine = this.data.medicines.find(m => m.id === item.medicineId);
        if (medicine) {
          // Adjust stock to match actual stock
          medicine.stock = item.actualStock;
          
          // Also adjust batches proportionally or adjust the latest batch
          const batches = this.data.batches.filter(b => b.medicineId === item.medicineId);
          if (batches.length > 0) {
            // Simple proportional distribution of remaining stock, or adjusting the most recent batch
            const totalBatchStock = batches.reduce((sum, b) => sum + b.quantity, 0);
            if (totalBatchStock > 0 && item.actualStock > 0) {
              const ratio = item.actualStock / totalBatchStock;
              batches.forEach(b => {
                b.quantity = Math.round(b.quantity * ratio);
              });
            } else if (item.actualStock > 0) {
              // No current batches with stock, add an adjustment batch
              this.data.batches.push({
                id: 'b_' + Math.random().toString(36).substr(2, 9),
                medicineId: item.medicineId,
                medicineName: item.medicineName,
                batchNumber: 'LO_KK',
                expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 1 year out
                quantity: item.actualStock,
                importPrice: medicine.importPrice || 0
              });
            } else {
              // Actual stock is 0, clear all batches for this medicine
              this.data.batches = this.data.batches.filter(b => b.medicineId !== item.medicineId);
            }
          }
        }
      });
      this.data.batches = this.data.batches.filter(b => b.quantity > 0);
    }

    const newRecord: StocktakeRecord = {
      ...rec,
      id,
      code
    };

    this.data.stocktakes.push(newRecord);
    this.persist();
    return newRecord;
  }
}
