import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import jwt from 'jsonwebtoken';
import { createServer as createViteServer } from 'vite';
import { JsonDB, User, Medicine, ImportItem, ExportItem, StocktakeItem } from './src/server/db.js';

// Setup Express
const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'MED_WAREHOUSE_SUPER_SECRET_KEY_2026';

app.use(express.json());

// Initialize DB
const db = JsonDB.getInstance();

// Extend Express Request type to support user property
interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    username: string;
    fullName: string;
    role: 'admin' | 'staff';
  };
}

// Authentication Middleware
function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({ message: 'Không có quyền truy cập. Vui lòng đăng nhập.' });
    return;
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      res.status(403).json({ message: 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ.' });
      return;
    }
    
    req.user = decoded as AuthenticatedRequest['user'];
    next();
  });
}

// Admin Authorization Middleware
function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ message: 'Yêu cầu quyền Quản Trị Viên (Admin) để thực hiện hành động này.' });
    return;
  }
  next();
}

// ==========================================
// 1. AUTHENTICATION ENDPOINTS (REQ-08)
// ==========================================

// POST /api/auth/login
app.post('/api/auth/login', (req: Request, res: Response) => {
  const { username, password } = req.body;

  if (!username || !password) {
    res.status(400).json({ message: 'Vui lòng cung cấp đầy đủ tên đăng nhập và mật khẩu.' });
    return;
  }

  const verifiedUser = db.verifyUser(username, password);

  if (!verifiedUser) {
    res.status(400).json({ message: 'Tên đăng nhập hoặc mật khẩu không chính xác.' });
    return;
  }

  // Create JWT Token
  const tokenPayload = {
    id: verifiedUser.id,
    username: verifiedUser.username,
    fullName: verifiedUser.fullName,
    role: verifiedUser.role
  };

  const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '7d' });

  res.json({
    token,
    user: {
      id: verifiedUser.id,
      username: verifiedUser.username,
      fullName: verifiedUser.fullName,
      role: verifiedUser.role
    }
  });
});

// GET /api/auth/me
app.get('/api/auth/me', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    res.status(401).json({ message: 'Không tìm thấy thông tin người dùng.' });
    return;
  }
  res.json({ user: req.user });
});


// ==========================================
// 2. USER MANAGEMENT ENDPOINTS (REQ-07)
// ==========================================

// GET /api/users (Admin only)
app.get('/api/users', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const users = db.getRawData().users.map(u => ({
    id: u.id,
    username: u.username,
    fullName: u.fullName,
    role: u.role,
    active: u.active,
    createdAt: u.createdAt
  }));
  res.json(users);
});

// POST /api/users (Admin only)
app.post('/api/users', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const { username, password, fullName, role } = req.body;

  if (!username || !password || !fullName || !role) {
    res.status(400).json({ message: 'Vui lòng cung cấp đầy đủ thông tin: tên đăng nhập, mật khẩu, họ tên và vai trò.' });
    return;
  }

  const newUser = db.registerUser(username, password, fullName, role);
  if (!newUser) {
    res.status(400).json({ message: 'Tên đăng nhập này đã tồn tại trên hệ thống.' });
    return;
  }

  res.status(201).json({
    id: newUser.id,
    username: newUser.username,
    fullName: newUser.fullName,
    role: newUser.role,
    active: newUser.active,
    createdAt: newUser.createdAt
  });
});

// PUT /api/users/:id (Admin only)
app.put('/api/users/:id', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.params.id;
  const { fullName, role, active, password } = req.body;

  const updatedUser = db.updateUser(userId, { fullName, role, active, password });
  if (!updatedUser) {
    res.status(404).json({ message: 'Không tìm thấy tài khoản người dùng.' });
    return;
  }

  res.json({
    id: updatedUser.id,
    username: updatedUser.username,
    fullName: updatedUser.fullName,
    role: updatedUser.role,
    active: updatedUser.active,
    createdAt: updatedUser.createdAt
  });
});


// ==========================================
// 3. MEDICINE CATALOG ENDPOINTS (REQ-01)
// ==========================================

// GET /api/medicines
app.get('/api/medicines', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const medicines = db.getRawData().medicines;
  res.json(medicines);
});

// POST /api/medicines
app.post('/api/medicines', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const { code, name, activeIngredient, unit, category, minStock, price, importPrice, location } = req.body;

  if (!code || !name || !unit || !category || price === undefined) {
    res.status(400).json({ message: 'Vui lòng điền đầy đủ: Mã thuốc, Tên thuốc, Đơn vị tính, Nhóm thuốc và Giá bán.' });
    return;
  }

  // Check unique code
  const codeExists = db.getRawData().medicines.some(m => m.code.toLowerCase() === code.toLowerCase());
  if (codeExists) {
    res.status(400).json({ message: `Mã thuốc "${code}" đã tồn tại trên hệ thống.` });
    return;
  }

  const newMedicine = db.addMedicine({
    code,
    name,
    activeIngredient: activeIngredient || '',
    unit,
    category,
    minStock: Number(minStock) || 0,
    price: Number(price) || 0,
    importPrice: Number(importPrice) || 0,
    location: location || ''
  });

  res.status(201).json(newMedicine);
});

// PUT /api/medicines/:id
app.put('/api/medicines/:id', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const medicineId = req.params.id;
  const { code, name, activeIngredient, unit, category, minStock, price, importPrice, location } = req.body;

  // Validate code uniqueness if code changed
  const currentMed = db.getRawData().medicines.find(m => m.id === medicineId);
  if (!currentMed) {
    res.status(404).json({ message: 'Không tìm thấy thông tin thuốc.' });
    return;
  }

  if (code && code !== currentMed.code) {
    const codeExists = db.getRawData().medicines.some(m => m.code.toLowerCase() === code.toLowerCase() && m.id !== medicineId);
    if (codeExists) {
      res.status(400).json({ message: `Mã thuốc "${code}" đã tồn tại.` });
      return;
    }
  }

  const updatedMedicine = db.updateMedicine(medicineId, {
    code,
    name,
    activeIngredient,
    unit,
    category,
    minStock: minStock !== undefined ? Number(minStock) : undefined,
    price: price !== undefined ? Number(price) : undefined,
    importPrice: importPrice !== undefined ? Number(importPrice) : undefined,
    location
  });

  res.json(updatedMedicine);
});

// DELETE /api/medicines/:id (Admin only)
app.delete('/api/medicines/:id', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const medicineId = req.params.id;
  
  // Verify if drug is in any active batches or transaction documents
  const hasHistory = db.getRawData().imports.some(i => i.items.some(it => it.medicineId === medicineId)) ||
                     db.getRawData().exports.some(e => e.items.some(it => it.medicineId === medicineId));

  if (hasHistory) {
    res.status(400).json({ message: 'Không thể xoá thuốc này vì đã có lịch sử nhập xuất kho. Hãy chuyển thành ngừng kinh doanh hoặc cập nhật thông tin thay thế.' });
    return;
  }

  const success = db.deleteMedicine(medicineId);
  if (!success) {
    res.status(404).json({ message: 'Không tìm thấy thuốc cần xóa.' });
    return;
  }

  res.json({ message: 'Đã xóa thuốc thành công khỏi danh mục.' });
});


// ==========================================
// 4. IMPORT INVOICES ENDPOINTS (REQ-02, REQ-09)
// ==========================================

// GET /api/imports
app.get('/api/imports', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  res.json(db.getRawData().imports);
});

// POST /api/imports
app.post('/api/imports', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const { supplier, items, note, importDate } = req.body;

  if (!supplier || !items || !Array.isArray(items) || items.length === 0) {
    res.status(400).json({ message: 'Phiếu nhập kho phải chứa nhà cung cấp và ít nhất một mặt hàng.' });
    return;
  }

  // Validate items
  for (const item of items) {
    if (!item.medicineId || !item.quantity || !item.importPrice || !item.expiryDate || !item.batchNumber) {
      res.status(400).json({ message: 'Tất cả các dòng mặt hàng nhập kho phải chứa: thuốc, số lượng, giá nhập, số lô và hạn sử dụng.' });
      return;
    }
  }

  if (!req.user) {
    res.status(401).json({ message: 'Xác thực người dùng thất bại.' });
    return;
  }

  const newImport = db.addImport({
    importDate: importDate || new Date().toISOString(),
    supplier,
    createdById: req.user.id,
    createdByName: req.user.fullName,
    items: items.map((it: ImportItem) => ({
      medicineId: it.medicineId,
      medicineName: it.medicineName,
      quantity: Number(it.quantity),
      importPrice: Number(it.importPrice),
      expiryDate: it.expiryDate,
      batchNumber: it.batchNumber
    })),
    note: note || ''
  });

  res.status(201).json(newImport);
});


// ==========================================
// 5. EXPORT INVOICES ENDPOINTS (REQ-03, REQ-09)
// ==========================================

// GET /api/exports
app.get('/api/exports', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  res.json(db.getRawData().exports);
});

// GET /api/batches
app.get('/api/batches', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  res.json(db.getRawData().batches);
});

// POST /api/exports
app.post('/api/exports', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const { customer, items, note, exportDate } = req.body;

  if (!customer || !items || !Array.isArray(items) || items.length === 0) {
    res.status(400).json({ message: 'Phiếu xuất kho phải có thông tin khách hàng/người nhận và ít nhất một mặt hàng.' });
    return;
  }

  for (const item of items) {
    if (!item.medicineId || !item.quantity || !item.price || !item.batchNumber) {
      res.status(400).json({ message: 'Tất cả dòng xuất kho phải chứa: thuốc, số lượng, giá bán, và chọn số lô.' });
      return;
    }
  }

  if (!req.user) {
    res.status(401).json({ message: 'Xác thực người dùng thất bại.' });
    return;
  }

  const result = db.addExport({
    exportDate: exportDate || new Date().toISOString(),
    customer,
    createdById: req.user.id,
    createdByName: req.user.fullName,
    items: items.map((it: ExportItem) => ({
      medicineId: it.medicineId,
      medicineName: it.medicineName,
      quantity: Number(it.quantity),
      price: Number(it.price),
      batchNumber: it.batchNumber
    })),
    note: note || ''
  });

  if (!result.invoice) {
    res.status(400).json({ message: result.error });
    return;
  }

  res.status(201).json(result.invoice);
});


// ==========================================
// 6. STOCKTAKE ENDPOINTS (REQ-04)
// ==========================================

// GET /api/stocktakes
app.get('/api/stocktakes', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  res.json(db.getRawData().stocktakes);
});

// POST /api/stocktakes
app.post('/api/stocktakes', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const { items, note, status, stocktakeDate } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    res.status(400).json({ message: 'Phiếu kiểm kê phải chứa ít nhất một loại thuốc.' });
    return;
  }

  if (!req.user) {
    res.status(401).json({ message: 'Xác thực người dùng thất bại.' });
    return;
  }

  const newStocktake = db.addStocktake({
    stocktakeDate: stocktakeDate || new Date().toISOString(),
    createdById: req.user.id,
    createdByName: req.user.fullName,
    items: items.map((it: StocktakeItem) => ({
      medicineId: it.medicineId,
      medicineName: it.medicineName,
      systemStock: Number(it.systemStock),
      actualStock: Number(it.actualStock),
      discrepancy: Number(it.actualStock) - Number(it.systemStock),
      reason: it.reason || ''
    })),
    note: note || '',
    status: status || 'draft'
  });

  res.status(201).json(newStocktake);
});


// ==========================================
// 7. ALERT ENDPOINTS (REQ-05)
// ==========================================
app.get('/api/alerts', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const rawData = db.getRawData();
  const currentDate = new Date();
  
  // 3 months threshold
  const threeMonthsLater = new Date();
  threeMonthsLater.setMonth(threeMonthsLater.getMonth() + 3);

  const expirationAlerts: Array<{
    type: 'expired' | 'near_expiry';
    medicineId: string;
    medicineName: string;
    batchNumber: string;
    expiryDate: string;
    quantity: number;
    daysRemaining: number;
  }> = [];

  rawData.batches.forEach(b => {
    const expiry = new Date(b.expiryDate);
    const diffTime = expiry.getTime() - currentDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) {
      expirationAlerts.push({
        type: 'expired',
        medicineId: b.medicineId,
        medicineName: b.medicineName,
        batchNumber: b.batchNumber,
        expiryDate: b.expiryDate,
        quantity: b.quantity,
        daysRemaining: diffDays
      });
    } else if (diffDays <= 90) {
      expirationAlerts.push({
        type: 'near_expiry',
        medicineId: b.medicineId,
        medicineName: b.medicineName,
        batchNumber: b.batchNumber,
        expiryDate: b.expiryDate,
        quantity: b.quantity,
        daysRemaining: diffDays
      });
    }
  });

  // Low stock alerts
  const lowStockAlerts = rawData.medicines
    .filter(m => m.stock <= m.minStock)
    .map(m => ({
      medicineId: m.id,
      medicineName: m.name,
      code: m.code,
      stock: m.stock,
      minStock: m.minStock,
      unit: m.unit,
      category: m.category,
      location: m.location
    }));

  res.json({
    expirations: expirationAlerts.sort((a, b) => a.daysRemaining - b.daysRemaining),
    lowStocks: lowStockAlerts.sort((a, b) => a.stock - b.stock)
  });
});


// ==========================================
// 8. DASHBOARD OVERVIEW (REQ-10)
// ==========================================
app.get('/api/reports/dashboard', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const rawData = db.getRawData();
  const currentDate = new Date();

  // Low stock medicine count
  const lowStockCount = rawData.medicines.filter(m => m.stock <= m.minStock).length;

  // Near expired or expired batches count
  const expiredOrNearExpiredCount = rawData.batches.filter(b => {
    const expiry = new Date(b.expiryDate);
    const diffTime = expiry.getTime() - currentDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 90;
  }).length;

  // Inventory value calculations
  let totalInventoryCost = 0;
  let totalInventoryValue = 0;
  rawData.medicines.forEach(m => {
    totalInventoryCost += m.stock * (m.importPrice || 0);
    totalInventoryValue += m.stock * (m.price || 0);
  });

  // Calculate stats for the last 7 days
  const last7Days = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return d.toISOString().split('T')[0];
  }).reverse();

  const chartsData = last7Days.map(dateStr => {
    // Calculate import total on this day
    const dayImports = rawData.imports.filter(imp => imp.importDate.startsWith(dateStr));
    const importTotal = dayImports.reduce((sum, imp) => sum + imp.totalAmount, 0);

    // Calculate export total on this day
    const dayExports = rawData.exports.filter(exp => exp.exportDate.startsWith(dateStr));
    const exportTotal = dayExports.reduce((sum, exp) => sum + exp.totalAmount, 0);

    // Human-friendly date representation (e.g. DD/MM)
    const [_, month, day] = dateStr.split('-');
    const label = `${day}/${month}`;

    return {
      date: label,
      fullDate: dateStr,
      importValue: importTotal,
      exportValue: exportTotal,
      revenue: exportTotal
    };
  });

  // Recent imports & exports
  const recentImports = [...rawData.imports]
    .sort((a, b) => new Date(b.importDate).getTime() - new Date(a.importDate).getTime())
    .slice(0, 5);

  const recentExports = [...rawData.exports]
    .sort((a, b) => new Date(b.exportDate).getTime() - new Date(a.exportDate).getTime())
    .slice(0, 5);

  res.json({
    metrics: {
      totalMedicines: rawData.medicines.length,
      lowStockCount,
      expiredOrNearExpiredCount,
      totalInventoryCost,
      totalInventoryValue,
      potentialProfit: totalInventoryValue - totalInventoryCost
    },
    chartsData,
    recentImports,
    recentExports
  });
});


// ==========================================
// 9. INVENTORY REPORTS (REQ-06)
// ==========================================
app.get('/api/reports/inventory', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const startDateStr = req.query.startDate as string;
  const endDateStr = req.query.endDate as string;

  if (!startDateStr || !endDateStr) {
    res.status(400).json({ message: 'Vui lòng cung cấp khoảng thời gian (startDate & endDate YYYY-MM-DD)' });
    return;
  }

  const start = new Date(startDateStr);
  start.setHours(0, 0, 0, 0);
  const end = new Date(endDateStr);
  end.setHours(23, 59, 59, 999);

  const rawData = db.getRawData();
  const report: Array<{
    medicineId: string;
    code: string;
    name: string;
    unit: string;
    category: string;
    beginStock: number; // Tồn đầu kỳ
    importQty: number;  // Nhập trong kỳ
    exportQty: number;  // Xuất trong kỳ
    endStock: number;    // Tồn cuối kỳ
    importValue: number;
    exportValue: number;
  }> = [];

  rawData.medicines.forEach(m => {
    // Simple math to trace back starting stocks:
    // Starting stock = currentStock - totalImportsInPeriod + totalExportsInPeriod
    // Wait, to calculate accurate beginning stock and period transactions:
    
    // 1. Calculate transactions in this period
    let periodImports = 0;
    let periodImportValue = 0;
    rawData.imports.forEach(imp => {
      const impDate = new Date(imp.importDate);
      if (impDate >= start && impDate <= end) {
        imp.items.forEach(it => {
          if (it.medicineId === m.id) {
            periodImports += it.quantity;
            periodImportValue += it.quantity * it.importPrice;
          }
        });
      }
    });

    let periodExports = 0;
    let periodExportValue = 0;
    rawData.exports.forEach(exp => {
      const expDate = new Date(exp.exportDate);
      if (expDate >= start && expDate <= end) {
        exp.items.forEach(it => {
          if (it.medicineId === m.id) {
            periodExports += it.quantity;
            periodExportValue += it.quantity * it.price;
          }
        });
      }
    });

    // 2. All transactions after the end of this period:
    let postPeriodImports = 0;
    rawData.imports.forEach(imp => {
      if (new Date(imp.importDate) > end) {
        imp.items.forEach(it => {
          if (it.medicineId === m.id) postPeriodImports += it.quantity;
        });
      }
    });

    let postPeriodExports = 0;
    rawData.exports.forEach(exp => {
      if (new Date(exp.exportDate) > end) {
        exp.items.forEach(it => {
          if (it.medicineId === m.id) postPeriodExports += it.quantity;
        });
      }
    });

    // Wait! Check completed stocktake records that happened after this period
    // If they exist, tracing back is a bit complex. Let's do a simplified calculation:
    // End stock = currentStock - postPeriodImports + postPeriodExports
    // Begin stock = End stock - periodImports + periodExports
    
    const calculatedEndStock = Math.max(0, m.stock - postPeriodImports + postPeriodExports);
    const calculatedBeginStock = Math.max(0, calculatedEndStock - periodImports + periodExports);

    report.push({
      medicineId: m.id,
      code: m.code,
      name: m.name,
      unit: m.unit,
      category: m.category,
      beginStock: calculatedBeginStock,
      importQty: periodImports,
      exportQty: periodExports,
      endStock: calculatedEndStock,
      importValue: periodImportValue,
      exportValue: periodExportValue
    });
  });

  res.json(report);
});


// ==========================================
// VITE AND STATIC ASSETS SERVING MIDDLEWARE
// ==========================================

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    // Integrate Vite development server middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production serving static files
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Medicine Warehouse backend listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start fullstack backend server:', err);
});
