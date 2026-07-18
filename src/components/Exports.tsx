import React, { useEffect, useState } from 'react';
import { 
  Plus, 
  Search, 
  TrendingDown, 
  Calendar, 
  User, 
  FileText, 
  Printer, 
  MinusCircle, 
  AlertCircle,
  Clock,
  Layers,
  PlusCircle,
  HelpCircle
} from 'lucide-react';
import { ExportInvoice, Medicine, MedicineBatch } from '../types';

interface ExportsProps {
  token: string;
  currentUser: any;
}

export default function Exports({ token, currentUser }: ExportsProps) {
  const [exports, setExports] = useState<ExportInvoice[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [batches, setBatches] = useState<MedicineBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<ExportInvoice | null>(null);

  // New Export Invoice Fields
  const [customer, setCustomer] = useState('');
  const [note, setNote] = useState('');
  const [exportDate, setExportDate] = useState(new Date().toISOString().split('T')[0]);
  const [invoiceItems, setInvoiceItems] = useState<Array<{
    medicineId: string;
    batchNumber: string;
    quantity: number;
    price: number;
    maxQuantity: number; // Stored locally to prevent client-side over-drafting
    expiryDate: string;
  }>>([
    { medicineId: '', batchNumber: '', quantity: 1, price: 0, maxQuantity: 0, expiryDate: '' }
  ]);

  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  useEffect(() => {
    fetchExports();
    fetchMedicines();
    fetchBatches();
  }, [token]);

  const fetchExports = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/exports', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setExports(data.sort((a: any, b: any) => new Date(b.exportDate).getTime() - new Date(a.exportDate).getTime()));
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

  const fetchBatches = async () => {
    try {
      const res = await fetch('/api/batches', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setBatches(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddItem = () => {
    setInvoiceItems([...invoiceItems, { medicineId: '', batchNumber: '', quantity: 1, price: 0, maxQuantity: 0, expiryDate: '' }]);
  };

  const handleRemoveItem = (index: number) => {
    if (invoiceItems.length === 1) return;
    setInvoiceItems(invoiceItems.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const updated = [...invoiceItems];
    
    if (field === 'medicineId') {
      updated[index].medicineId = value;
      updated[index].batchNumber = '';
      updated[index].maxQuantity = 0;
      updated[index].expiryDate = '';
      
      const selectedMed = medicines.find(m => m.id === value);
      if (selectedMed) {
        updated[index].price = selectedMed.price || 0;
      }
    } else if (field === 'batchNumber') {
      updated[index].batchNumber = value;
      // Find quantity of the selected batch
      const matchedBatch = batches.find(
        b => b.medicineId === updated[index].medicineId && b.batchNumber === value
      );
      if (matchedBatch) {
        updated[index].maxQuantity = matchedBatch.quantity;
        updated[index].expiryDate = matchedBatch.expiryDate;
      } else {
        updated[index].maxQuantity = 0;
        updated[index].expiryDate = '';
      }
    } else if (field === 'quantity') {
      updated[index].quantity = Number(value) || 0;
    } else if (field === 'price') {
      updated[index].price = Number(value) || 0;
    }

    setInvoiceItems(updated);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!customer.trim()) {
      setFormError('Vui lòng nhập tên khách hàng / bệnh viện nhận.');
      return;
    }

    // Validate rows
    for (let i = 0; i < invoiceItems.length; i++) {
      const item = invoiceItems[i];
      if (!item.medicineId) {
        setFormError(`Dòng ${i + 1}: Vui lòng chọn thuốc.`);
        return;
      }
      if (!item.batchNumber) {
        setFormError(`Dòng ${i + 1}: Vui lòng chọn số lô để xuất.`);
        return;
      }
      if (item.quantity <= 0) {
        setFormError(`Dòng ${i + 1}: Số lượng xuất phải lớn hơn 0.`);
        return;
      }
      if (item.quantity > item.maxQuantity) {
        const med = medicines.find(m => m.id === item.medicineId);
        setFormError(`Dòng ${i + 1}: Thuốc "${med?.name}" chỉ còn ${item.maxQuantity} trong lô ${item.batchNumber}.`);
        return;
      }
      if (item.price <= 0) {
        setFormError(`Dòng ${i + 1}: Đơn giá bán phải lớn hơn 0.`);
        return;
      }
    }

    // Map items to payload with medicineNames
    const payloadItems = invoiceItems.map(item => {
      const med = medicines.find(m => m.id === item.medicineId);
      return {
        medicineId: item.medicineId,
        medicineName: med ? med.name : 'Thuốc không rõ',
        quantity: item.quantity,
        price: item.price,
        batchNumber: item.batchNumber
      };
    });

    const payload = {
      customer,
      exportDate: new Date(exportDate).toISOString(),
      note,
      items: payloadItems
    };

    try {
      const res = await fetch('/api/exports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        setFormSuccess('Lập phiếu xuất kho thành công!');
        fetchExports();
        fetchBatches(); // Refresh batch quantities!
        setTimeout(() => {
          setIsCreateOpen(false);
          // Reset
          setCustomer('');
          setNote('');
          setInvoiceItems([{ medicineId: '', batchNumber: '', quantity: 1, price: 0, maxQuantity: 0, expiryDate: '' }]);
        }, 1000);
      } else {
        setFormError(data.message || 'Thất bại khi lập phiếu xuất.');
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

  const filteredExports = exports.filter(exp => 
    exp.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    exp.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
    exp.createdByName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Quản Lý Xuất Kho</h2>
          <p className="text-sm text-slate-500">Ghi nhận chứng từ xuất kho dược phẩm, quản lý thông tin khách hàng, lựa chọn chính xác lô xuất.</p>
        </div>
        <button
          id="btn-open-create-export"
          onClick={() => {
            setFormError('');
            setFormSuccess('');
            fetchBatches(); // Refresh latest batches!
            setIsCreateOpen(true);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center space-x-2 shadow-xs transition-all active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tạo Phiếu Xuất Kho</span>
        </button>
      </div>

      {/* Filter panel */}
      <div className="bg-white p-4 border border-slate-100 rounded-2xl shadow-xs flex flex-col md:flex-row gap-3 no-print">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="search-exports"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo số phiếu xuất, tên đối tượng nhận, người lập..."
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
              <p className="text-slate-400 text-xs">Đang tải danh sách phiếu xuất...</p>
            </div>
          </div>
        ) : filteredExports.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <TrendingDown className="w-10 h-10 mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-medium">Chưa có chứng từ xuất kho nào được ghi nhận.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm text-slate-600">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider text-xs">
                  <th className="py-4 px-5">Mã phiếu</th>
                  <th className="py-4 px-4">Đối tượng nhận</th>
                  <th className="py-4 px-4">Ngày xuất</th>
                  <th className="py-4 px-4 text-right">Tổng tiền hàng</th>
                  <th className="py-4 px-4">Người lập phiếu</th>
                  <th className="py-4 px-4">Ghi chú</th>
                  <th className="py-4 px-5 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredExports.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/30 transition-colors">
                    <td className="py-4 px-5 font-bold text-slate-900 font-mono">{exp.code}</td>
                    <td className="py-4 px-4 font-semibold text-slate-800">{exp.customer}</td>
                    <td className="py-4 px-4 font-mono text-slate-500">
                      {new Date(exp.exportDate).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="py-4 px-4 text-right font-mono font-bold text-blue-600">
                      {formatCurrency(exp.totalAmount)}
                    </td>
                    <td className="py-4 px-4 text-slate-700 font-medium">{exp.createdByName}</td>
                    <td className="py-4 px-4 text-slate-400 truncate max-w-[150px]">{exp.note || '-'}</td>
                    <td className="py-4 px-5 text-right">
                      <button
                        onClick={() => {
                          setSelectedInvoice(exp);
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

      {/* CREATE EXPORT RECEIPT MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 no-print">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] shadow-lg border border-slate-100 flex flex-col overflow-hidden">
            <div className="bg-white border-b border-slate-100 px-6 py-5 text-slate-900 flex justify-between items-center shrink-0">
              <h3 className="font-sans font-extrabold text-slate-900 text-sm inline-flex items-center space-x-2">
                <TrendingDown className="w-5 h-5 text-blue-600" />
                <span>Lập Phiếu Xuất Kho Dược Phẩm</span>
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
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Khách hàng / Đối tượng nhận *</label>
                  <input
                    type="text"
                    value={customer}
                    onChange={(e) => setCustomer(e.target.value)}
                    placeholder="Ví dụ: Đại lý nhà thuốc số 2 / Bệnh nhân"
                    className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Ngày xuất kho *</label>
                  <input
                    type="date"
                    value={exportDate}
                    onChange={(e) => setExportDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Dược sĩ phụ trách</label>
                  <input
                    type="text"
                    value={currentUser?.fullName || ''}
                    disabled
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 text-slate-500 rounded-xl text-sm font-semibold cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Ghi chú xuất kho</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Lý do xuất bán lẻ, thanh lý lô hàng, xuất viện trợ..."
                  className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none"
                />
              </div>

              {/* Items Section */}
              <div className="space-y-3">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                  <h4 className="font-sans font-bold text-slate-800 text-sm">Danh sách thuốc xuất ra khỏi kho</h4>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="text-blue-600 hover:text-blue-700 text-xs font-bold inline-flex items-center space-x-1 cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Thêm dòng thuốc xuất</span>
                  </button>
                </div>

                {/* Items Grid Rows */}
                <div className="space-y-3">
                  {invoiceItems.map((item, index) => {
                    // Filter batches specific to this medicine
                    const medicineBatches = batches.filter(b => b.medicineId === item.medicineId);

                    return (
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
                            <option value="">-- Chọn thuốc xuất --</option>
                            {medicines.map(m => (
                              <option key={m.id} value={m.id}>{m.name} ({m.code}) | Tồn: {m.stock}</option>
                            ))}
                          </select>
                        </div>

                        {/* Batch Selector */}
                        <div className="md:col-span-3">
                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Chọn Lô hàng dược phẩm *</label>
                          <select
                            value={item.batchNumber}
                            onChange={(e) => handleItemChange(index, 'batchNumber', e.target.value)}
                            className="w-full px-2 py-2 border border-slate-200 rounded-lg text-xs bg-white focus:border-blue-500 outline-none font-mono font-medium text-slate-600"
                            required
                            disabled={!item.medicineId}
                          >
                            <option value="">-- Chọn lô (Hạn dùng) --</option>
                            {medicineBatches.map(b => (
                              <option key={b.id} value={b.batchNumber}>
                                Lô: {b.batchNumber} (HSD: {new Date(b.expiryDate).toLocaleDateString('vi-VN')} | Còn: {b.quantity})
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Quantity */}
                        <div className="md:col-span-2">
                          <div className="flex justify-between items-center mb-1">
                            <label className="block text-[10px] font-bold text-slate-400 uppercase">S.Lượng *</label>
                            {item.batchNumber && (
                              <span className="text-[10px] font-semibold text-slate-500">Max: {item.maxQuantity}</span>
                            )}
                          </div>
                          <input
                            type="number"
                            value={item.quantity}
                            onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                            className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:border-blue-500 outline-none font-semibold text-slate-800"
                            min="1"
                            max={item.maxQuantity || undefined}
                            required
                            disabled={!item.batchNumber}
                          />
                        </div>

                        {/* Retail Price */}
                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Giá xuất bán *</label>
                          <input
                            type="number"
                            value={item.price}
                            onChange={(e) => handleItemChange(index, 'price', e.target.value)}
                            className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:border-blue-500 outline-none text-blue-600 font-bold"
                            min="0"
                            required
                            disabled={!item.medicineId}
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
                    );
                  })}
                </div>
              </div>

              {/* Total Summary calculation */}
              <div className="bg-slate-50 border border-slate-100 text-slate-800 p-4 rounded-xl flex justify-between items-center">
                <span className="text-sm font-bold uppercase tracking-wide">Tổng tiền xuất dự kiến:</span>
                <span className="text-xl font-bold font-mono text-blue-600">
                  {formatCurrency(
                    invoiceItems.reduce((sum, it) => sum + (it.quantity * it.price), 0)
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
                  Xác nhận Xuất Kho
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
              <h3 className="font-sans font-extrabold text-slate-900 text-sm">Chi Tiết Phiếu Xuất Kho</h3>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handlePrint}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center space-x-1 shadow-xs transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>In hoá đơn xuất</span>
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
                
                <h2 className="text-xl font-black text-slate-900 pt-4 uppercase">HOÁ ĐƠN XUẤT KHO THUỐC</h2>
                <p className="text-xs font-mono text-slate-500 font-bold">Mã chứng từ: {selectedInvoice.code}</p>
              </div>

              {/* Invoice Meta */}
              <div className="grid grid-cols-2 gap-4 py-6 text-xs text-slate-600 border-b border-dashed border-slate-200">
                <div className="space-y-1.5">
                  <p><span className="font-bold text-slate-400 uppercase tracking-wider block text-[10px]">Đơn vị nhận / Khách hàng:</span> <strong className="text-slate-800">{selectedInvoice.customer}</strong></p>
                  <p><span className="font-bold text-slate-400 uppercase tracking-wider block text-[10px]">Ngày lập hoá đơn:</span> <strong className="text-slate-800">{new Date(selectedInvoice.exportDate).toLocaleString('vi-VN')}</strong></p>
                </div>
                <div className="space-y-1.5">
                  <p><span className="font-bold text-slate-400 uppercase tracking-wider block text-[10px]">Dược sĩ lập phiếu:</span> <strong className="text-slate-800">{selectedInvoice.createdByName}</strong></p>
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
                      <th className="py-2">Mã lô xuất</th>
                      <th className="py-2 text-right">S.Lượng</th>
                      <th className="py-2 text-right">Đơn giá bán</th>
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
                        <td className="py-3 font-mono font-medium text-slate-700">{item.batchNumber}</td>
                        <td className="py-3 text-right font-bold">{item.quantity}</td>
                        <td className="py-3 text-right font-mono text-slate-500">{formatCurrency(item.price)}</td>
                        <td className="py-3 text-right font-mono font-bold text-slate-900">
                          {formatCurrency(item.quantity * item.price)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Bottom Summary */}
              <div className="border-t border-dashed border-slate-300 pt-4 flex flex-col items-end text-xs space-y-1">
                <p className="text-slate-500 font-semibold">Cộng tiền thuốc xuất kho: <span className="text-slate-800 font-mono font-bold ml-2">{formatCurrency(selectedInvoice.totalAmount)}</span></p>
                <p className="text-slate-900 font-bold text-sm">TỔNG CỘNG THANH TOÁN: <span className="text-blue-600 font-mono text-base font-extrabold ml-2">{formatCurrency(selectedInvoice.totalAmount)}</span></p>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-2 gap-4 pt-10 text-center text-xs mt-6">
                <div>
                  <p className="font-bold text-slate-700">Dược sĩ phụ trách</p>
                  <p className="text-[10px] text-slate-400 italic">(Ký, đóng dấu hoặc ghi tên)</p>
                  <div className="h-16"></div>
                  <p className="font-semibold text-slate-800">{selectedInvoice.createdByName}</p>
                </div>
                <div>
                  <p className="font-bold text-slate-700">Khách hàng / Người nhận</p>
                  <p className="text-[10px] text-slate-400 italic">(Ký, ghi rõ họ tên)</p>
                  <div className="h-16"></div>
                  <p className="font-semibold text-slate-800 truncate">{selectedInvoice.customer}</p>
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
