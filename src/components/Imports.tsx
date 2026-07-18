import React, { useEffect, useState } from 'react';
import { 
  Plus, 
  Search, 
  TrendingUp, 
  Calendar, 
  User, 
  FileText, 
  Printer, 
  Trash2, 
  PlusCircle, 
  MinusCircle, 
  AlertCircle,
  Clock,
  Briefcase
} from 'lucide-react';
import { ImportInvoice, Medicine } from '../types';

interface ImportsProps {
  token: string;
  currentUser: any;
}

export default function Imports({ token, currentUser }: ImportsProps) {
  const [imports, setImports] = useState<ImportInvoice[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<ImportInvoice | null>(null);

  // New Invoice Fields
  const [supplier, setSupplier] = useState('');
  const [note, setNote] = useState('');
  const [importDate, setImportDate] = useState(new Date().toISOString().split('T')[0]);
  const [invoiceItems, setInvoiceItems] = useState<Array<{
    medicineId: string;
    quantity: number;
    importPrice: number;
    expiryDate: string;
    batchNumber: string;
  }>>([
    { medicineId: '', quantity: 1, importPrice: 0, expiryDate: '', batchNumber: '' }
  ]);

  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  useEffect(() => {
    fetchImports();
    fetchMedicines();
  }, [token]);

  const fetchImports = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/imports', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setImports(data.sort((a: any, b: any) => new Date(b.importDate).getTime() - new Date(a.importDate).getTime()));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchMedicines = async () => {
    try {
      const res = await fetch('/api/medicines', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setMedicines(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddItem = () => {
    setInvoiceItems([...invoiceItems, { medicineId: '', quantity: 1, importPrice: 0, expiryDate: '', batchNumber: '' }]);
  };

  const handleRemoveItem = (index: number) => {
    if (invoiceItems.length === 1) return;
    setInvoiceItems(invoiceItems.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const updated = [...invoiceItems];
    
    if (field === 'medicineId') {
      updated[index].medicineId = value;
      // Auto-fill latest importPrice from catalog if available
      const selectedMed = medicines.find(m => m.id === value);
      if (selectedMed) {
        updated[index].importPrice = selectedMed.importPrice || 0;
      }
    } else if (field === 'quantity') {
      updated[index].quantity = Number(value) || 0;
    } else if (field === 'importPrice') {
      updated[index].importPrice = Number(value) || 0;
    } else if (field === 'expiryDate') {
      updated[index].expiryDate = value;
    } else if (field === 'batchNumber') {
      updated[index].batchNumber = value.toUpperCase();
    }

    setInvoiceItems(updated);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!supplier.trim()) {
      setFormError('Vui lòng nhập tên nhà cung cấp.');
      return;
    }

    // Validate rows
    for (let i = 0; i < invoiceItems.length; i++) {
      const item = invoiceItems[i];
      if (!item.medicineId) {
        setFormError(`Dòng ${i + 1}: Vui lòng chọn thuốc.`);
        return;
      }
      if (item.quantity <= 0) {
        setFormError(`Dòng ${i + 1}: Số lượng nhập phải lớn hơn 0.`);
        return;
      }
      if (item.importPrice <= 0) {
        setFormError(`Dòng ${i + 1}: Đơn giá nhập phải lớn hơn 0.`);
        return;
      }
      if (!item.batchNumber.trim()) {
        setFormError(`Dòng ${i + 1}: Vui lòng điền số lô sản xuất.`);
        return;
      }
      if (!item.expiryDate) {
        setFormError(`Dòng ${i + 1}: Vui lòng điền ngày hết hạn.`);
        return;
      }
    }

    // Map items to payload with medicineNames
    const payloadItems = invoiceItems.map(item => {
      const med = medicines.find(m => m.id === item.medicineId);
      return {
        ...item,
        medicineName: med ? med.name : 'Thuốc không rõ'
      };
    });

    const payload = {
      supplier,
      importDate: new Date(importDate).toISOString(),
      note,
      items: payloadItems
    };

    try {
      const res = await fetch('/api/imports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        setFormSuccess('Lập phiếu nhập kho thành công!');
        fetchImports();
        setTimeout(() => {
          setIsCreateOpen(false);
          // Reset Form
          setSupplier('');
          setNote('');
          setInvoiceItems([{ medicineId: '', quantity: 1, importPrice: 0, expiryDate: '', batchNumber: '' }]);
        }, 1000);
      } else {
        setFormError(data.message || 'Thất bại khi lập phiếu.');
      }
    } catch (err) {
      setFormError('Lỗi kết nối tới máy chủ.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  const filteredImports = imports.filter(imp => 
    imp.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    imp.supplier.toLowerCase().includes(searchQuery.toLowerCase()) ||
    imp.createdByName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Quản Lý Nhập Kho</h2>
          <p className="text-sm text-slate-500">Ghi nhận chứng từ nhập kho, quản lý nhà cung cấp, kiểm soát số lô sản xuất và hạn dùng.</p>
        </div>
        <button
          id="btn-open-create-import"
          onClick={() => {
            setFormError('');
            setFormSuccess('');
            setIsCreateOpen(true);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center space-x-2 shadow-xs transition-all active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tạo Phiếu Nhập Kho</span>
        </button>
      </div>

      {/* Filter panel */}
      <div className="bg-white p-4 border border-slate-100 rounded-2xl shadow-xs flex flex-col md:flex-row gap-3 no-print">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="search-imports"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo số phiếu nhập, tên nhà cung cấp, người tạo..."
            className="w-full pl-11 pr-4 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none transition-all font-sans"
          />
        </div>
      </div>

      {/* Grid of Invoices */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-xs overflow-hidden no-print">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center space-y-3">
              <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-400 text-xs">Đang tải danh sách phiếu nhập...</p>
            </div>
          </div>
        ) : filteredImports.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <TrendingUp className="w-10 h-10 mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-medium">Chưa có chứng từ nhập kho nào được ghi nhận.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm text-slate-600">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider text-xs">
                  <th className="py-4 px-5">Mã phiếu</th>
                  <th className="py-4 px-4">Nhà cung cấp</th>
                  <th className="py-4 px-4">Ngày nhập</th>
                  <th className="py-4 px-4 text-right">Tổng tiền hàng</th>
                  <th className="py-4 px-4">Người lập phiếu</th>
                  <th className="py-4 px-4">Ghi chú</th>
                  <th className="py-4 px-5 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredImports.map((imp) => (
                  <tr key={imp.id} className="hover:bg-slate-50/30 transition-colors">
                    <td className="py-4 px-5 font-bold text-slate-900 font-mono">{imp.code}</td>
                    <td className="py-4 px-4 font-semibold text-slate-800">{imp.supplier}</td>
                    <td className="py-4 px-4 font-mono text-slate-500">
                      {new Date(imp.importDate).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="py-4 px-4 text-right font-mono font-bold text-blue-600">
                      {formatCurrency(imp.totalAmount)}
                    </td>
                    <td className="py-4 px-4 text-slate-700 font-medium">{imp.createdByName}</td>
                    <td className="py-4 px-4 text-slate-400 truncate max-w-[150px]">{imp.note || '-'}</td>
                    <td className="py-4 px-5 text-right">
                      <button
                        onClick={() => {
                          setSelectedInvoice(imp);
                          setIsDetailOpen(true);
                        }}
                        className="bg-slate-100 hover:bg-blue-50 hover:text-blue-600 text-slate-600 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center space-x-1 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Xem phiếu</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE IMPORT RECEIPT MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 no-print">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] shadow-lg border border-slate-100 flex flex-col overflow-hidden">
            <div className="bg-white border-b border-slate-100 px-6 py-5 text-slate-900 flex justify-between items-center shrink-0">
              <h3 className="font-sans font-extrabold text-slate-900 text-base inline-flex items-center space-x-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                <span>Lập Phiếu Nhập Kho Dược Phẩm</span>
              </h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold text-lg cursor-pointer">✕</button>
            </div>

            <form onSubmit={handleCreateSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
              {formError && (
                <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-xs font-bold flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}
              {formSuccess && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-600 px-4 py-3 rounded-xl text-xs font-bold">
                  {formSuccess}
                </div>
              )}

              {/* General Metadata */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Nhà cung cấp *</label>
                  <input
                    type="text"
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
                    placeholder="Ví dụ: Công ty dược phẩm TW1"
                    className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Ngày lập phiếu *</label>
                  <input
                    type="date"
                    value={importDate}
                    onChange={(e) => setImportDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Người thực hiện</label>
                  <input
                    type="text"
                    value={currentUser?.fullName || ''}
                    disabled
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 text-slate-500 rounded-xl text-sm font-semibold cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Ghi chú kèm theo</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Lý do nhập kho, số chứng từ hoá đơn đỏ..."
                  className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none"
                />
              </div>

              {/* Items Section */}
              <div className="space-y-3">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                  <h4 className="font-sans font-bold text-slate-800 text-sm">Danh sách thuốc bổ sung vào kho</h4>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="text-blue-600 hover:text-blue-700 text-xs font-bold inline-flex items-center space-x-1 cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Thêm dòng mặt hàng</span>
                  </button>
                </div>

                {/* Items Grid Rows */}
                <div className="space-y-3">
                  {invoiceItems.map((item, index) => (
                    <div key={index} className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 items-end">
                      {/* Medicine Selector */}
                      <div className="md:col-span-4">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Chọn thuốc ({index+1}) *</label>
                        <select
                          value={item.medicineId}
                          onChange={(e) => handleItemChange(index, 'medicineId', e.target.value)}
                          className="w-full px-2 py-2 border border-slate-200 rounded-lg text-xs bg-white focus:border-blue-500 outline-none"
                          required
                        >
                          <option value="">-- Chọn thuốc trong danh mục --</option>
                          {medicines.map(m => (
                            <option key={m.id} value={m.id}>{m.name} ({m.code})</option>
                          ))}
                        </select>
                      </div>

                      {/* Batch Number */}
                      <div className="md:col-span-2">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Số lô SX *</label>
                        <input
                          type="text"
                          value={item.batchNumber}
                          onChange={(e) => handleItemChange(index, 'batchNumber', e.target.value)}
                          placeholder="L2401"
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:border-blue-500 outline-none font-mono"
                          required
                        />
                      </div>

                      {/* Expiration Date */}
                      <div className="md:col-span-2">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Hạn dùng *</label>
                        <input
                          type="date"
                          value={item.expiryDate}
                          onChange={(e) => handleItemChange(index, 'expiryDate', e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:border-blue-500 outline-none font-mono"
                          required
                        />
                      </div>

                      {/* Quantity */}
                      <div className="md:col-span-1.5">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">S.Lượng *</label>
                        <input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:border-blue-500 outline-none"
                          min="1"
                          required
                        />
                      </div>

                      {/* Price */}
                      <div className="md:col-span-1.5">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Đơn giá nhập *</label>
                        <input
                          type="number"
                          value={item.importPrice}
                          onChange={(e) => handleItemChange(index, 'importPrice', e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:border-blue-500 outline-none text-blue-600 font-bold"
                          min="0"
                          required
                        />
                      </div>

                      {/* Remove action */}
                      <div className="md:col-span-1 flex justify-center pb-1">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(index)}
                          className="text-slate-400 hover:text-red-500 disabled:opacity-50 transition-colors cursor-pointer"
                          disabled={invoiceItems.length === 1}
                        >
                          <MinusCircle className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total Summary calculation */}
              <div className="bg-slate-50 border border-slate-100 text-slate-800 p-4 rounded-xl flex justify-between items-center">
                <span className="text-sm font-bold uppercase tracking-wide">Tổng tiền hàng ước tính:</span>
                <span className="text-xl font-bold font-mono text-blue-600">
                  {formatCurrency(
                    invoiceItems.reduce((sum, it) => sum + (it.quantity * it.importPrice), 0)
                  )}
                </span>
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-slate-100 flex justify-end space-x-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-sm font-semibold text-slate-600 transition-colors cursor-pointer"
                >
                  Huỷ bỏ
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors cursor-pointer"
                >
                  Xác nhận Nhập Kho
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DETAIL & PRINT INVOICE MODAL (REQ-09) */}
      {isDetailOpen && selectedInvoice && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[90vh] shadow-lg border border-slate-100 flex flex-col overflow-hidden">
            {/* Modal actions headers (Hidden during print) */}
            <div className="bg-white border-b border-slate-100 px-6 py-4 text-slate-900 flex justify-between items-center shrink-0 no-print">
              <h3 className="font-sans font-extrabold text-slate-900 text-sm">Chi Tiết Phiếu Nhập Kho</h3>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handlePrint}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center space-x-1 shadow-xs transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>In phiếu nhập</span>
                </button>
                <button onClick={() => setIsDetailOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold ml-2 cursor-pointer">✕</button>
              </div>
            </div>

            {/* Printable Frame */}
            <div className="flex-1 overflow-y-auto p-8 bg-white font-sans text-slate-800 print:p-0">
              {/* Receipt Header */}
              <div className="text-center space-y-1 pb-6 border-b border-dashed border-slate-200">
                <h4 className="font-bold text-slate-500 uppercase tracking-widest text-[10px]">SỞ Y TẾ TP. HÀ NỘI</h4>
                <h3 className="font-extrabold text-slate-900 text-lg uppercase tracking-tight">NHÀ THUỐC PHARMA-CARE</h3>
                <p className="text-[10px] text-slate-400">Địa chỉ: 12 Bách Khoa, Hai Bà Trưng, Hà Nội | ĐT: 024.1234567</p>
                
                <h2 className="text-xl font-black text-slate-900 pt-4 uppercase">PHIẾU NHẬP KHO DƯỢC PHẨM</h2>
                <p className="text-xs font-mono text-slate-500 font-bold">Mã chứng từ: {selectedInvoice.code}</p>
              </div>

              {/* Invoice Meta */}
              <div className="grid grid-cols-2 gap-4 py-6 text-xs text-slate-600 border-b border-dashed border-slate-200">
                <div className="space-y-1.5">
                  <p><span className="font-bold text-slate-400 uppercase tracking-wider block text-[10px]">Nhà cung cấp:</span> <strong className="text-slate-800">{selectedInvoice.supplier}</strong></p>
                  <p><span className="font-bold text-slate-400 uppercase tracking-wider block text-[10px]">Ngày nhập kho:</span> <strong className="text-slate-800">{new Date(selectedInvoice.importDate).toLocaleString('vi-VN')}</strong></p>
                </div>
                <div className="space-y-1.5">
                  <p><span className="font-bold text-slate-400 uppercase tracking-wider block text-[10px]">Người lập phiếu:</span> <strong className="text-slate-800">{selectedInvoice.createdByName}</strong></p>
                  <p><span className="font-bold text-slate-400 uppercase tracking-wider block text-[10px]">Ghi chú:</span> <span className="text-slate-700 italic">{selectedInvoice.note || 'Không có ghi chú'}</span></p>
                </div>
              </div>

              {/* Items Table */}
              <div className="py-6">
                <table className="w-full text-left text-xs text-slate-600 border-collapse">
                  <thead>
                    <tr className="border-b-2 border-slate-800 text-slate-900 font-bold uppercase text-[10px]">
                      <th className="py-2">#</th>
                      <th className="py-2">Tên thuốc dược phẩm</th>
                      <th className="py-2">Số lô</th>
                      <th className="py-2">Hạn sử dụng</th>
                      <th className="py-2 text-right">S.Lượng</th>
                      <th className="py-2 text-right">Đơn giá</th>
                      <th className="py-2 text-right">Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedInvoice.items.map((item, idx) => (
                      <tr key={idx} className="align-middle">
                        <td className="py-3 text-slate-400 font-mono font-bold">{idx + 1}</td>
                        <td className="py-3">
                          <span className="font-bold text-slate-900 block">{item.medicineName}</span>
                        </td>
                        <td className="py-3 font-mono font-medium">{item.batchNumber}</td>
                        <td className="py-3 font-mono text-slate-500">
                          {new Date(item.expiryDate).toLocaleDateString('vi-VN')}
                        </td>
                        <td className="py-3 text-right font-bold">{item.quantity}</td>
                        <td className="py-3 text-right font-mono text-slate-500">{formatCurrency(item.importPrice)}</td>
                        <td className="py-3 text-right font-mono font-bold text-slate-900">
                          {formatCurrency(item.quantity * item.importPrice)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Bottom Summary */}
              <div className="border-t border-dashed border-slate-300 pt-4 flex flex-col items-end text-xs space-y-1">
                <p className="text-slate-500 font-semibold">Cộng tiền hàng dược phẩm: <span className="text-slate-800 font-mono font-bold ml-2">{formatCurrency(selectedInvoice.totalAmount)}</span></p>
                <p className="text-slate-900 font-bold text-sm">TỔNG THANH TOÁN: <span className="text-blue-600 font-mono text-base font-extrabold ml-2">{formatCurrency(selectedInvoice.totalAmount)}</span></p>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-2 gap-4 pt-10 text-center text-xs mt-6">
                <div>
                  <p className="font-bold text-slate-700">Người lập phiếu</p>
                  <p className="text-[10px] text-slate-400 italic">(Ký, ghi rõ họ tên)</p>
                  <div className="h-16"></div>
                  <p className="font-semibold text-slate-800">{selectedInvoice.createdByName}</p>
                </div>
                <div>
                  <p className="font-bold text-slate-700">Nhà cung cấp / Giao hàng</p>
                  <p className="text-[10px] text-slate-400 italic">(Ký, đóng dấu nếu có)</p>
                  <div className="h-16"></div>
                  <p className="font-semibold text-slate-800 truncate">{selectedInvoice.supplier}</p>
                </div>
              </div>
            </div>

            {/* Modal footer (Hidden during print) */}
            <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex justify-end space-x-3 shrink-0 no-print">
              <button
                onClick={() => setIsDetailOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 rounded-xl text-sm font-semibold transition-colors cursor-pointer"
              >
                Đóng cửa sổ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
