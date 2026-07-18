import React, { useEffect, useState } from 'react';
import { 
  Plus, 
  Search, 
  ClipboardCheck, 
  Calendar, 
  User, 
  FileText, 
  CheckCircle2, 
  AlertCircle,
  PlusCircle,
  MinusCircle,
  HelpCircle,
  TrendingUp,
  TrendingDown
} from 'lucide-react';
import { StocktakeRecord, Medicine } from '../types';

interface StocktakeProps {
  token: string;
  currentUser: any;
}

export default function Stocktake({ token, currentUser }: StocktakeProps) {
  const [stocktakes, setStocktakes] = useState<StocktakeRecord[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<StocktakeRecord | null>(null);

  // New Audit Session fields
  const [note, setNote] = useState('');
  const [stocktakeDate, setStocktakeDate] = useState(new Date().toISOString().split('T')[0]);
  const [status, setStatus] = useState<'draft' | 'completed'>('completed'); // Default to immediate adjustment
  const [auditItems, setAuditItems] = useState<Array<{
    medicineId: string;
    systemStock: number;
    actualStock: number;
    reason: string;
  }>>([
    { medicineId: '', systemStock: 0, actualStock: 0, reason: 'Khớp hoàn toàn' }
  ]);

  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  useEffect(() => {
    fetchStocktakes();
    fetchMedicines();
  }, [token]);

  const fetchStocktakes = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/stocktakes', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setStocktakes(data.sort((a: any, b: any) => new Date(b.stocktakeDate).getTime() - new Date(a.stocktakeDate).getTime()));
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
    setAuditItems([...auditItems, { medicineId: '', systemStock: 0, actualStock: 0, reason: 'Khớp hoàn toàn' }]);
  };

  const handleRemoveItem = (index: number) => {
    if (auditItems.length === 1) return;
    setAuditItems(auditItems.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const updated = [...auditItems];
    
    if (field === 'medicineId') {
      updated[index].medicineId = value;
      // Auto-fill system stock from catalog
      const matchedMed = medicines.find(m => m.id === value);
      if (matchedMed) {
        updated[index].systemStock = matchedMed.stock;
        updated[index].actualStock = matchedMed.stock; // Default actual stock to system stock
      } else {
        updated[index].systemStock = 0;
        updated[index].actualStock = 0;
      }
    } else if (field === 'actualStock') {
      updated[index].actualStock = Number(value) || 0;
      // Suggest reason if discrepancy is found
      const discrepancy = updated[index].actualStock - updated[index].systemStock;
      if (discrepancy === 0) {
        updated[index].reason = 'Khớp hoàn toàn';
      } else if (discrepancy < 0) {
        updated[index].reason = 'Hao hụt tự nhiên / Nhầm lẫn';
      } else {
        updated[index].reason = 'Thừa chưa rõ nguyên nhân';
      }
    } else if (field === 'reason') {
      updated[index].reason = value;
    }

    setAuditItems(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    // Validations
    for (let i = 0; i < auditItems.length; i++) {
      const item = auditItems[i];
      if (!item.medicineId) {
        setFormError(`Dòng ${i + 1}: Vui lòng chọn thuốc để kiểm kê.`);
        return;
      }
      if (item.actualStock < 0) {
        setFormError(`Dòng ${i + 1}: Số lượng thực tế không được âm.`);
        return;
      }
    }

    const payloadItems = auditItems.map(item => {
      const med = medicines.find(m => m.id === item.medicineId);
      return {
        medicineId: item.medicineId,
        medicineName: med ? med.name : 'Thuốc không rõ',
        systemStock: item.systemStock,
        actualStock: item.actualStock,
        reason: item.reason
      };
    });

    const payload = {
      stocktakeDate: new Date(stocktakeDate).toISOString(),
      note,
      status,
      items: payloadItems
    };

    try {
      const res = await fetch('/api/stocktakes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        setFormSuccess('Ghi biên bản kiểm kê kho thành công!');
        fetchStocktakes();
        fetchMedicines(); // Refresh stock in frontend catalog!
        setTimeout(() => {
          setIsCreateOpen(false);
          // Reset
          setNote('');
          setStatus('completed');
          setAuditItems([{ medicineId: '', systemStock: 0, actualStock: 0, reason: 'Khớp hoàn toàn' }]);
        }, 1000);
      } else {
        setFormError(data.message || 'Thất bại khi lưu biên bản.');
      }
    } catch (err) {
      setFormError('Lỗi kết nối tới máy chủ.');
    }
  };

  const filteredStocktakes = stocktakes.filter(st => 
    st.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    st.createdByName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Kiểm Kê Tồn Kho</h2>
          <p className="text-sm text-slate-500">Đối chiếu số lượng thuốc trên hệ thống với thực tế tủ thuốc, ghi nhận chênh lệch hao hụt.</p>
        </div>
        <button
          id="btn-open-create-stocktake"
          onClick={() => {
            setFormError('');
            setFormSuccess('');
            setIsCreateOpen(true);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center space-x-2 shadow-xs transition-all active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tạo Phiếu Kiểm Kê</span>
        </button>
      </div>

      {/* Filter panel */}
      <div className="bg-white p-4 border border-slate-100 rounded-2xl shadow-xs flex flex-col md:flex-row gap-3 no-print">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="search-stocktakes"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm phiếu kiểm kê theo số phiếu, người thực hiện..."
            className="w-full pl-11 pr-4 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none transition-all font-sans"
          />
        </div>
      </div>

      {/* Audit Logs list */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-xs overflow-hidden no-print">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center space-y-3">
              <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-400 text-xs">Đang tải danh sách kiểm kê...</p>
            </div>
          </div>
        ) : filteredStocktakes.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <ClipboardCheck className="w-10 h-10 mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-medium">Chưa thực hiện kiểm kê kho dược nào.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm text-slate-600">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider text-xs">
                  <th className="py-4 px-5">Mã phiếu</th>
                  <th className="py-4 px-4">Ngày kiểm kê</th>
                  <th className="py-4 px-4">Trạng thái</th>
                  <th className="py-4 px-4">Số mặt hàng</th>
                  <th className="py-4 px-4">Người thực hiện</th>
                  <th className="py-4 px-4">Ghi chú</th>
                  <th className="py-4 px-5 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStocktakes.map((st) => (
                  <tr key={st.id} className="hover:bg-slate-50/30 transition-colors">
                    <td className="py-4 px-5 font-bold text-slate-900 font-mono">{st.code}</td>
                    <td className="py-4 px-4 font-mono text-slate-500">
                      {new Date(st.stocktakeDate).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="py-4 px-4">
                      <span className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        st.status === 'completed'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{st.status === 'completed' ? 'Đã cân bằng' : 'Bản nháp'}</span>
                      </span>
                    </td>
                    <td className="py-4 px-4 font-semibold text-slate-800">{st.items.length} mặt hàng</td>
                    <td className="py-4 px-4 text-slate-700 font-medium">{st.createdByName}</td>
                    <td className="py-4 px-4 text-slate-400 truncate max-w-[200px]">{st.note || '-'}</td>
                    <td className="py-4 px-5 text-right">
                      <button
                        onClick={() => {
                          setSelectedRecord(st);
                          setIsDetailOpen(true);
                        }}
                        className="bg-slate-100 hover:bg-blue-50 hover:text-blue-600 text-slate-600 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center space-x-1 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Xem kết quả</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE STOCKTAKE MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 no-print">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] shadow-lg border border-slate-100 flex flex-col overflow-hidden">
            <div className="bg-white border-b border-slate-100 px-6 py-5 text-slate-900 flex justify-between items-center shrink-0">
              <h3 className="font-sans font-extrabold text-slate-900 text-sm inline-flex items-center space-x-2">
                <ClipboardCheck className="w-5 h-5 text-blue-600" />
                <span>Lập Biên Bản Kiểm Kê Kho Dược</span>
              </h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold text-lg cursor-pointer">✕</button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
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
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Ngày giờ kiểm kê *</label>
                  <input
                    type="date"
                    value={stocktakeDate}
                    onChange={(e) => setStocktakeDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Kiểm kê viên</label>
                  <input
                    type="text"
                    value={currentUser?.fullName || ''}
                    disabled
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 text-slate-500 rounded-xl text-sm font-semibold cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Hành động xử lý *</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-500 rounded-xl text-sm bg-white outline-none"
                  >
                    <option value="completed">Đồng bộ & cập nhật tồn kho (Thực tế)</option>
                    <option value="draft">Lưu nháp (Không đổi tồn kho)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Mục đích kiểm kê</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Kiểm kê định kỳ cuối tháng, kiểm tra bàn giao ca trực..."
                  className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none"
                />
              </div>

              {/* Audit items section */}
              <div className="space-y-3">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                  <h4 className="font-sans font-bold text-slate-800 text-sm">Danh sách thuốc kiểm đếm</h4>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="text-blue-600 hover:text-blue-700 text-xs font-bold inline-flex items-center space-x-1 cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Thêm mặt hàng cần kiểm</span>
                  </button>
                </div>

                {/* Audit Grid Rows */}
                <div className="space-y-3">
                  {auditItems.map((item, index) => {
                    const discrepancy = item.actualStock - item.systemStock;

                    return (
                      <div key={index} className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 items-end">
                        {/* Medicine Selector */}
                        <div className="md:col-span-4">
                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Chọn thuốc dược phẩm ({index+1}) *</label>
                          <select
                            value={item.medicineId}
                            onChange={(e) => handleItemChange(index, 'medicineId', e.target.value)}
                            className="w-full px-2 py-2 border border-slate-200 rounded-lg text-xs bg-white focus:border-blue-500 outline-none"
                            required
                          >
                            <option value="">-- Chọn thuốc --</option>
                            {medicines.map(m => (
                              <option key={m.id} value={m.id}>{m.name} ({m.code})</option>
                            ))}
                          </select>
                        </div>

                        {/* System Stock (Readonly) */}
                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Tồn hệ thống</label>
                          <input
                            type="number"
                            value={item.systemStock}
                            disabled
                            className="w-full px-2 py-1.5 bg-slate-100 border border-slate-200 text-slate-500 rounded-lg text-xs font-mono font-bold"
                          />
                        </div>

                        {/* Actual Counted Stock */}
                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Tồn thực tế *</label>
                          <input
                            type="number"
                            value={item.actualStock}
                            onChange={(e) => handleItemChange(index, 'actualStock', e.target.value)}
                            className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs focus:border-blue-500 outline-none font-bold"
                            min="0"
                            required
                            disabled={!item.medicineId}
                          />
                        </div>

                        {/* Computed discrepancy display */}
                        <div className="md:col-span-1.5 text-center pb-2.5">
                          <span className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Chênh lệch</span>
                          {discrepancy === 0 ? (
                            <span className="text-xs font-bold text-slate-500">0</span>
                          ) : discrepancy < 0 ? (
                            <span className="text-xs font-bold text-red-600 font-mono">{discrepancy}</span>
                          ) : (
                            <span className="text-xs font-bold text-emerald-600 font-mono">+{discrepancy}</span>
                          )}
                        </div>

                        {/* Reason / Action */}
                        <div className="md:col-span-1.5">
                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Lý do xử lý</label>
                          <input
                            type="text"
                            value={item.reason}
                            onChange={(e) => handleItemChange(index, 'reason', e.target.value)}
                            placeholder="Khớp"
                            className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-[10px] focus:border-blue-500 outline-none text-slate-700"
                            disabled={!item.medicineId}
                          />
                        </div>

                        {/* Remove action */}
                        <div className="md:col-span-1 flex justify-center pb-1">
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(index)}
                            className="text-slate-400 hover:text-red-500 disabled:opacity-50 transition-colors cursor-pointer"
                            disabled={auditItems.length === 1}
                          >
                            <MinusCircle className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Warnings and alerts info */}
              <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-xl text-xs space-y-1">
                <p className="font-bold">⚠️ Lưu ý an toàn kiểm kê:</p>
                <p>Khi chọn <strong>"Đồng bộ & cập nhật tồn kho"</strong>, hệ thống sẽ tự động điều chỉnh tổng số lượng tồn của thuốc trong danh mục khớp hoàn toàn với cột <strong>Tồn thực tế</strong>. Chứng từ này sẽ được lưu cố định làm cơ sở truy vết chênh lệch.</p>
              </div>

              {/* Actions footer */}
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
                  Hoàn Thành Kiểm Kho
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DETAIL SESSION MODAL */}
      {isDetailOpen && selectedRecord && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[90vh] shadow-lg border border-slate-100 flex flex-col overflow-hidden">
            <div className="bg-white border-b border-slate-100 px-6 py-4 text-slate-900 flex justify-between items-center shrink-0 no-print">
              <h3 className="font-sans font-extrabold text-slate-900 text-sm">Kết Quả Kiểm Kê Kho</h3>
              <button onClick={() => setIsDetailOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold cursor-pointer">✕</button>
            </div>

            <div className="flex-1 overflow-y-auto p-8 bg-white font-sans text-slate-800">
              <div className="text-center pb-6 border-b border-dashed border-slate-200 space-y-1">
                <h3 className="font-extrabold text-slate-900 text-lg uppercase">NHÀ THUỐC PHARMA-CARE</h3>
                <h2 className="text-xl font-black text-slate-900 pt-2 uppercase">BIÊN BẢN KIỂM KÊ KHO DƯỢC PHẨM</h2>
                <p className="text-xs font-mono text-slate-500 font-bold">Mã biên bản: {selectedRecord.code}</p>
              </div>

              {/* Meta */}
              <div className="grid grid-cols-2 gap-4 py-6 text-xs text-slate-600 border-b border-dashed border-slate-200">
                <div className="space-y-1">
                  <p>Ngày thực hiện: <strong>{new Date(selectedRecord.stocktakeDate).toLocaleDateString('vi-VN')}</strong></p>
                  <p>Trạng thái điều chỉnh: <span className="font-bold text-emerald-600">Đã đồng bộ cân bằng</span></p>
                </div>
                <div className="space-y-1">
                  <p>Kiểm kê viên chính: <strong>{selectedRecord.createdByName}</strong></p>
                  <p>Ghi chú biên bản: <span className="italic text-slate-700">{selectedRecord.note || 'Không có ghi chú'}</span></p>
                </div>
              </div>

              {/* Items Audit Detail list */}
              <div className="py-6">
                <table className="w-full text-left text-xs text-slate-600 border-collapse">
                  <thead>
                    <tr className="border-b-2 border-slate-800 text-slate-900 font-bold uppercase text-[10px]">
                      <th className="py-2">#</th>
                      <th className="py-2">Tên thuốc dược phẩm</th>
                      <th className="py-2 text-right">Tồn hệ thống</th>
                      <th className="py-2 text-right">Tồn thực tế</th>
                      <th className="py-2 text-right">Chênh lệch</th>
                      <th className="py-2">Nguyên nhân chênh lệch</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedRecord.items.map((item, idx) => (
                      <tr key={idx} className="align-middle">
                        <td className="py-3 text-slate-400 font-mono font-bold">{idx + 1}</td>
                        <td className="py-3 font-bold text-slate-900">{item.medicineName}</td>
                        <td className="py-3 text-right font-mono text-slate-500">{item.systemStock}</td>
                        <td className="py-3 text-right font-mono font-bold text-slate-900">{item.actualStock}</td>
                        <td className="py-3 text-right font-mono font-bold">
                          {item.discrepancy === 0 ? (
                            <span className="text-slate-400">0</span>
                          ) : item.discrepancy < 0 ? (
                            <span className="text-red-600 inline-flex items-center space-x-0.5">
                              <TrendingDown className="w-3 h-3 mr-0.5" />
                              {item.discrepancy}
                            </span>
                          ) : (
                            <span className="text-emerald-600 inline-flex items-center space-x-0.5">
                              <TrendingUp className="w-3 h-3 mr-0.5" />
                              +{item.discrepancy}
                            </span>
                          )}
                        </td>
                        <td className="py-3 text-xs text-slate-600 italic font-medium">{item.reason || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Signature section */}
              <div className="grid grid-cols-2 gap-4 pt-10 text-center text-xs mt-6 border-t border-dashed border-slate-200">
                <div>
                  <p className="font-bold text-slate-700">Kiểm kê viên chính</p>
                  <p className="text-[10px] text-slate-400 italic">(Ký, ghi rõ họ tên)</p>
                  <div className="h-16"></div>
                  <p className="font-semibold text-slate-800">{selectedRecord.createdByName}</p>
                </div>
                <div>
                  <p className="font-bold text-slate-700">Đại diện ban quản lý kho</p>
                  <p className="text-[10px] text-slate-400 italic">(Ký, duyệt biên bản)</p>
                  <div className="h-16"></div>
                  <p className="font-semibold text-slate-400">........................................</p>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex justify-end shrink-0 no-print">
              <button
                onClick={() => setIsDetailOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 rounded-xl text-sm font-semibold cursor-pointer"
              >
                Đóng biên bản
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
