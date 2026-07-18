import React, { useEffect, useState } from 'react';
import { 
  FileBarChart, 
  Calendar, 
  Search, 
  Printer, 
  TrendingUp, 
  TrendingDown, 
  Database,
  ArrowRight,
  Info
} from 'lucide-react';
import { InventoryReportItem } from '../types';

interface ReportsProps {
  token: string;
}

export default function Reports({ token }: ReportsProps) {
  // Default date ranges: start of current month, and today
  const getStartOfMonth = () => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0];
  };

  const getTodayStr = () => {
    return new Date().toISOString().split('T')[0];
  };

  const [startDate, setStartDate] = useState(getStartOfMonth());
  const [endDate, setEndDate] = useState(getTodayStr());
  const [reportData, setReportData] = useState<InventoryReportItem[]>([]);
  const [filteredData, setFilteredData] = useState<InventoryReportItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);

  useEffect(() => {
    fetchReport();
  }, [token]);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredData(reportData);
    } else {
      const q = searchQuery.toLowerCase();
      setFilteredData(
        reportData.filter(item => 
          item.name.toLowerCase().includes(q) || 
          item.code.toLowerCase().includes(q) || 
          item.category.toLowerCase().includes(q)
        )
      );
    }
  }, [searchQuery, reportData]);

  const fetchReport = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/reports/inventory?startDate=${startDate}&endDate=${endDate}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setReportData(data);
        setHasLoaded(true);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  const handlePrint = () => {
    window.print();
  };

  // Cumulative totals computations
  const totalBeginStock = filteredData.reduce((sum, item) => sum + item.beginStock, 0);
  const totalImportQty = filteredData.reduce((sum, item) => sum + item.importQty, 0);
  const totalImportValue = filteredData.reduce((sum, item) => sum + item.importValue, 0);
  const totalExportQty = filteredData.reduce((sum, item) => sum + item.exportQty, 0);
  const totalExportValue = filteredData.reduce((sum, item) => sum + item.exportValue, 0);
  const totalEndStock = filteredData.reduce((sum, item) => sum + item.endStock, 0);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Báo Cáo Nhập Xuất Tồn</h2>
          <p className="text-sm text-slate-500">Báo cáo cân đối chi tiết lượng hàng hoá dược phẩm luân chuyển trong khoảng thời gian.</p>
        </div>
        
        {hasLoaded && (
          <button
            onClick={handlePrint}
            className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center space-x-2 shadow-sm transition-all active:scale-95"
          >
            <Printer className="w-4 h-4" />
            <span>In Báo Cáo Thống Kê</span>
          </button>
        )}
      </div>

      {/* Query Selector Panel */}
      <div className="bg-white p-5 border border-slate-100 rounded-2xl shadow-xs space-y-4 no-print">
        <h3 className="font-sans font-bold text-slate-700 text-sm flex items-center space-x-2">
          <Calendar className="w-4 h-4 text-blue-600" />
          <span>Lọc khoảng thời gian tổng hợp báo cáo</span>
        </h3>

        <div className="flex flex-col md:flex-row items-end gap-4">
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">Từ ngày *</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">Đến ngày *</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none font-mono"
                required
              />
            </div>
          </div>

          <button
            onClick={fetchReport}
            disabled={loading}
            className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-xs shrink-0 cursor-pointer"
          >
            {loading ? 'Đang truy vấn...' : 'Xem báo cáo'}
          </button>
        </div>
      </div>

      {/* Searching bar */}
      {hasLoaded && (
        <div className="bg-white p-4 border border-slate-100 rounded-2xl shadow-xs flex flex-col md:flex-row gap-3 no-print">
          <div className="relative flex-1">
            <Search className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Lọc nhanh kết quả báo cáo..."
              className="w-full pl-10 pr-4 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-xs outline-none font-sans"
            />
          </div>
        </div>
      )}

      {/* PRINT AREA CONTAINER */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-xs overflow-hidden p-6 print:border-none print:shadow-none print:p-0">
        {/* Printable Title Header */}
        <div className="text-center space-y-1.5 pb-6 border-b border-dashed border-slate-200 mb-6 print-only">
          <h4 className="font-bold text-slate-500 uppercase text-[10px]">CƠ SỞ Y TẾ THUỘC SỞ Y TẾ HÀ NỘI</h4>
          <h3 className="font-black text-slate-900 text-base uppercase">NHÀ THUỐC PHARMA-CARE</h3>
          <h1 className="text-xl font-black text-slate-900 pt-3 uppercase">BÁO CÁO CÂN ĐỐI NHẬP - XUẤT - TỒN KHO THUỐC</h1>
          <p className="text-xs font-mono text-slate-500">
            Từ ngày {new Date(startDate).toLocaleDateString('vi-VN')} đến ngày {new Date(endDate).toLocaleDateString('vi-VN')}
          </p>
          <p className="text-[10px] text-slate-400">Thời gian lập báo cáo: {new Date().toLocaleString('vi-VN')}</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 no-print">
            <div className="flex flex-col items-center space-y-3">
              <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-400 text-xs">Đang tổng hợp dữ liệu giao dịch...</p>
            </div>
          </div>
        ) : !hasLoaded ? (
          <div className="text-center py-16 text-slate-400 no-print">
            <FileBarChart className="w-10 h-10 mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-semibold">Chọn khoảng thời gian và click "Xem báo cáo" để tạo tài liệu.</p>
          </div>
        ) : filteredData.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <Info className="w-10 h-10 mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-medium">Không tìm thấy dữ liệu thuốc khớp với truy vấn.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Spreadsheet Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs text-slate-600">
                <thead>
                  {/* Category main columns */}
                  <tr className="bg-slate-100 text-slate-800 border-b border-slate-200 uppercase font-extrabold text-[10px] tracking-wide text-center">
                    <th colSpan={3} className="py-2.5 px-3 border-r border-slate-200 text-left">Thông tin chung</th>
                    <th colSpan={1} className="py-2.5 px-2 border-r border-slate-200">Tồn đầu kỳ</th>
                    <th colSpan={2} className="py-2.5 px-2 border-r border-slate-200 bg-slate-50 text-blue-600">Nhập kho trong kỳ</th>
                    <th colSpan={2} className="py-2.5 px-2 border-r border-slate-200 bg-slate-50 text-blue-600">Xuất kho trong kỳ</th>
                    <th colSpan={1} className="py-2.5 px-3">Tồn cuối kỳ</th>
                  </tr>
                  {/* Detailed headers */}
                  <tr className="bg-slate-50/50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[9px] text-center">
                    <th className="py-3 px-3 text-left">Mã thuốc</th>
                    <th className="py-3 px-2 text-left">Tên thuốc dược phẩm</th>
                    <th className="py-3 px-2 text-left border-r border-slate-200">ĐVT</th>
                    
                    <th className="py-3 px-2 border-r border-slate-200 text-right">S.Lượng</th>
                    
                    <th className="py-3 px-2 text-right bg-slate-50/30">S.Lượng</th>
                    <th className="py-3 px-2 text-right border-r border-slate-200 bg-slate-50/30">Thành tiền (N)</th>
                    
                    <th className="py-3 px-2 text-right bg-slate-50/30">S.Lượng</th>
                    <th className="py-3 px-2 text-right border-r border-slate-200 bg-slate-50/30">Thành tiền (X)</th>
                    
                    <th className="py-3 px-3 text-right">S.Lượng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {filteredData.map((item) => (
                    <tr key={item.medicineId} className="hover:bg-slate-50/40 transition-colors align-middle text-center">
                      <td className="py-3 px-3 text-left font-mono font-bold text-slate-500">{item.code}</td>
                      <td className="py-3 px-2 text-left font-bold text-slate-800">{item.name}</td>
                      <td className="py-3 px-2 text-left border-r border-slate-100 text-slate-400 font-medium">{item.unit}</td>
                      
                      {/* Beginning Stock */}
                      <td className="py-3 px-2 border-r border-slate-100 text-right font-mono text-slate-700 font-semibold">{item.beginStock}</td>
                      
                      {/* Period Imports */}
                      <td className="py-3 px-2 text-right font-mono font-semibold text-blue-600 bg-blue-50/5">{item.importQty || '-'}</td>
                      <td className="py-3 px-2 text-right border-r border-slate-100 font-mono text-slate-500 bg-blue-50/5">
                        {item.importValue ? formatCurrency(item.importValue) : '-'}
                      </td>
                      
                      {/* Period Exports */}
                      <td className="py-3 px-2 text-right font-mono font-semibold text-blue-600 bg-blue-50/5">{item.exportQty || '-'}</td>
                      <td className="py-3 px-2 text-right border-r border-slate-100 font-mono font-bold text-blue-600 bg-blue-50/5">
                        {item.exportValue ? formatCurrency(item.exportValue) : '-'}
                      </td>
                      
                      {/* Ending Stock */}
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-950">{item.endStock}</td>
                    </tr>
                  ))}

                  {/* Cumulative Sum Row */}
                  <tr className="bg-slate-50 text-blue-600 font-sans font-bold border-t border-slate-200 text-center text-[10px] uppercase">
                    <td colSpan={3} className="py-3 px-3 text-left border-r border-slate-200 text-slate-800 font-bold">Tổng cộng:</td>
                    <td className="py-3 px-2 text-right border-r border-slate-200 font-mono text-slate-800">{totalBeginStock}</td>
                    
                    <td className="py-3 px-2 text-right font-mono">{totalImportQty}</td>
                    <td className="py-3 px-2 text-right border-r border-slate-200 font-mono text-blue-600">{formatCurrency(totalImportValue)}</td>
                    
                    <td className="py-3 px-2 text-right font-mono text-blue-600">{totalExportQty}</td>
                    <td className="py-3 px-2 text-right border-r border-slate-200 font-mono text-blue-600">{formatCurrency(totalExportValue)}</td>
                    
                    <td className="py-3 px-3 text-right font-mono text-slate-900">{totalEndStock}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Explanatory footer */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-[11px] text-slate-500 space-y-1 no-print">
              <p className="font-bold text-slate-700">💡 Nguyên tắc tính toán báo cáo Nhập-Xuất-Tồn:</p>
              <p>1. <strong>Tồn cuối kỳ</strong>: Số lượng thuốc thực tế hiện đang lưu trữ tại thời điểm hiện tại, được tính bằng tổng các lô hàng dược phẩm có hạn dùng.</p>
              <p>2. <strong>Tồn đầu kỳ</strong>: Số lượng thuốc đầu kỳ được truy vết ngược theo công thức khoa học: <code>Tồn đầu kỳ = Tồn cuối kỳ - Nhập trong kỳ + Xuất trong kỳ</code> dựa trên hệ thống hoá đơn chứng từ đã lưu vết.</p>
            </div>

            {/* Print Signature section */}
            <div className="grid grid-cols-2 gap-4 pt-12 text-center text-xs mt-10 print-only">
              <div>
                <p className="font-bold text-slate-700">Thủ kho dược lập báo cáo</p>
                <p className="text-[10px] text-slate-400 italic">(Ký, ghi rõ họ tên)</p>
                <div className="h-20"></div>
                <p className="font-semibold text-slate-800">.....................................................</p>
              </div>
              <div>
                <p className="font-bold text-slate-700">Người phụ trách chuyên môn</p>
                <p className="text-[10px] text-slate-400 italic">(Ký, đóng dấu hoặc duyệt)</p>
                <div className="h-20"></div>
                <p className="font-semibold text-slate-800">.....................................................</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
