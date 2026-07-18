import React, { useEffect, useState } from 'react';
import { 
  AlertTriangle, 
  Calendar, 
  Layers, 
  Search, 
  AlertCircle, 
  CheckCircle,
  MapPin,
  Pill,
  ShoppingBag,
  Clock,
  ArrowRight
} from 'lucide-react';
import { AlertData, ExpirationAlert, LowStockAlert } from '../types';

interface AlertsProps {
  token: string;
  setActiveTab: (tab: string) => void;
}

export default function Alerts({ token, setActiveTab }: AlertsProps) {
  const [alerts, setAlerts] = useState<AlertData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeSubTab, setActiveSubTab] = useState<'all' | 'expiry' | 'low_stock'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchAlerts();
  }, [token]);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/alerts', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setAlerts(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const getDaysStyle = (days: number) => {
    if (days <= 0) return 'bg-red-50 text-red-700 border border-red-200';
    if (days <= 30) return 'bg-orange-50 text-orange-700 border border-orange-200';
    return 'bg-amber-50 text-amber-700 border border-amber-200';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-100px)]">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400 text-xs">Đang tìm quét thông số tồn kho...</p>
        </div>
      </div>
    );
  }

  const expirations = alerts?.expirations || [];
  const lowStocks = alerts?.lowStocks || [];

  // Filter lists based on search query
  const filteredExpirations = expirations.filter(exp => 
    exp.medicineName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    exp.batchNumber.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredLowStocks = lowStocks.filter(ls => 
    ls.medicineName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    ls.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalAlertsCount = filteredExpirations.length + filteredLowStocks.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Cảnh Báo Tự Động</h2>
          <p className="text-sm text-slate-500">Hệ thống quét tự động toàn bộ lô hàng hết hạn và đầu thuốc dưới mức tồn kho tối thiểu.</p>
        </div>
        <div className="flex items-center space-x-1">
          <span className="text-xs font-semibold text-slate-400">Trạng thái quét kho:</span>
          <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wide flex items-center space-x-1">
            <CheckCircle className="w-3 h-3 text-emerald-600" />
            <span>Liên tục (Realtime)</span>
          </span>
        </div>
      </div>

      {/* Grid quick totals indicator */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div 
          onClick={() => setActiveSubTab('expiry')}
          className={`p-4 rounded-2xl border cursor-pointer transition-all ${
            activeSubTab === 'expiry' 
              ? 'bg-red-50/40 border-red-200 ring-2 ring-red-500/10' 
              : 'bg-white border-slate-100 hover:border-slate-200'
          }`}
        >
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-red-100 text-red-600 rounded-xl">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-bold uppercase">Hết hạn & Sắp hết hạn</p>
              <h4 className="text-2xl font-extrabold text-red-600 mt-0.5">{expirations.length} lô</h4>
            </div>
          </div>
        </div>

        <div 
          onClick={() => setActiveSubTab('low_stock')}
          className={`p-4 rounded-2xl border cursor-pointer transition-all ${
            activeSubTab === 'low_stock' 
              ? 'bg-amber-50/40 border-amber-200 ring-2 ring-amber-500/10' 
              : 'bg-white border-slate-100 hover:border-slate-200'
          }`}
        >
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-amber-100 text-amber-600 rounded-xl">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-bold uppercase">Tồn kho dưới mức tối thiểu</p>
              <h4 className="text-2xl font-extrabold text-amber-600 mt-0.5">{lowStocks.length} đầu thuốc</h4>
            </div>
          </div>
        </div>
      </div>

      {/* Search Bar & Nav tabs */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden p-4 flex flex-col md:flex-row justify-between gap-4">
        {/* Subtabs controls */}
        <div className="flex bg-slate-100 p-1 rounded-xl self-start">
          <button
            onClick={() => setActiveSubTab('all')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
              activeSubTab === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Tất cả cảnh báo ({totalAlertsCount})
          </button>
          <button
            onClick={() => setActiveSubTab('expiry')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
              activeSubTab === 'expiry' ? 'bg-white text-red-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Hạn dùng ({filteredExpirations.length})
          </button>
          <button
            onClick={() => setActiveSubTab('low_stock')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
              activeSubTab === 'low_stock' ? 'bg-white text-amber-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Tồn kho thấp ({filteredLowStocks.length})
          </button>
        </div>

        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4.5 h-4.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Lọc nhanh kết quả cảnh báo..."
            className="w-full pl-9 pr-4 py-2 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-xs outline-none transition-all font-sans"
          />
        </div>
      </div>

      {/* Main lists results */}
      <div className="space-y-6">
        {/* EXPIRATION WARNINGS SECTION */}
        {(activeSubTab === 'all' || activeSubTab === 'expiry') && (
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="font-sans font-bold text-slate-800 flex items-center space-x-2">
              <Calendar className="w-4.5 h-4.5 text-red-500" />
              <span>Cảnh báo hạn dùng của Lô hàng (Hạn dùng dược phẩm)</span>
            </h3>

            {filteredExpirations.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs">
                Không phát hiện lô thuốc nào hết hạn hoặc cận ngày hết hạn.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredExpirations.map((exp, index) => {
                  const isExpired = exp.daysRemaining <= 0;
                  return (
                    <div 
                      key={index} 
                      className={`p-4 rounded-xl border flex items-start justify-between gap-3 ${
                        isExpired 
                          ? 'bg-red-50/15 border-red-100 text-red-900' 
                          : 'bg-amber-50/10 border-amber-100 text-amber-900'
                      }`}
                    >
                      <div className="space-y-1">
                        <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                          isExpired ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                          {isExpired ? 'Đã Hết Hạn' : 'Sắp Hết Hạn (90 ngày)'}
                        </span>
                        <h4 className="font-bold text-slate-800 text-sm mt-1">{exp.medicineName}</h4>
                        <p className="text-xs text-slate-500 font-medium">Số lô: <strong className="font-mono text-slate-700">{exp.batchNumber}</strong> | Số lượng còn: <strong className="text-slate-800">{exp.quantity}</strong></p>
                        <p className="text-xs text-slate-500 font-medium inline-flex items-center">
                          <Clock className="w-3.5 h-3.5 text-slate-400 mr-1" />
                          Hạn sử dụng: <strong className="ml-1 text-slate-700 font-mono">{new Date(exp.expiryDate).toLocaleDateString('vi-VN')}</strong>
                        </p>
                      </div>

                      <div className={`px-2.5 py-2 rounded-xl text-center shrink-0 flex flex-col justify-center min-w-[70px] ${getDaysStyle(exp.daysRemaining)}`}>
                        <span className="text-lg font-black font-mono leading-none">
                          {isExpired ? 'Hết' : exp.daysRemaining}
                        </span>
                        <span className="text-[9px] font-bold uppercase tracking-wider mt-0.5">
                          {isExpired ? 'Hạn' : 'Ngày nữa'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            
            {filteredExpirations.some(e => e.daysRemaining <= 0) && (
              <div className="bg-red-50 border border-red-100 p-3.5 rounded-xl text-xs text-red-700 font-medium">
                🚨 <strong>Quy định an toàn kho dược:</strong> Các lô hàng đã ghi nhận <strong>"Đã Hết Hạn"</strong> tuyệt đối KHÔNG được xuất kho bán lẻ. Dược sĩ cần lập tức liên hệ Admin để lập phiếu xuất tiêu huỷ hoặc trả về nhà cung cấp.
              </div>
            )}
          </div>
        )}

        {/* LOW STOCK WARNINGS SECTION */}
        {(activeSubTab === 'all' || activeSubTab === 'low_stock') && (
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="font-sans font-bold text-slate-800 flex items-center space-x-2">
              <AlertTriangle className="w-4.5 h-4.5 text-amber-500" />
              <span>Cảnh báo tồn dưới mức tối thiểu (Min Stock)</span>
            </h3>

            {filteredLowStocks.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs">
                Mức tồn kho tất cả các đầu thuốc trong kho hiện tại đều ở ngưỡng an toàn.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider">
                      <th className="py-2.5">Mã thuốc</th>
                      <th className="py-2.5">Tên thuốc dược phẩm</th>
                      <th className="py-2.5">Định mức tối thiểu</th>
                      <th className="py-2.5 text-right">Tồn hiện tại</th>
                      <th className="py-2.5">Vị trí kệ tủ</th>
                      <th className="py-2.5 text-right no-print">Bổ sung</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {filteredLowStocks.map((ls) => (
                      <tr key={ls.medicineId} className="hover:bg-slate-50/50">
                        <td className="py-3 font-mono font-bold text-slate-500">{ls.code}</td>
                        <td className="py-3 font-semibold text-slate-800">{ls.medicineName}</td>
                        <td className="py-3 font-mono font-bold text-slate-400">{ls.minStock} {ls.unit}</td>
                        <td className="py-3 text-right font-mono font-extrabold text-amber-600">
                          {ls.stock} {ls.unit}
                        </td>
                        <td className="py-3 text-slate-500 text-[11px]">
                          {ls.location ? (
                            <span className="inline-flex items-center space-x-1">
                              <MapPin className="w-3 h-3 text-slate-400" />
                              <span>{ls.location}</span>
                            </span>
                          ) : (
                            <span className="italic text-slate-300">Chưa xếp kệ</span>
                          )}
                        </td>
                        <td className="py-3 text-right no-print">
                          <button
                            onClick={() => setActiveTab('imports')}
                            className="bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-lg font-bold text-[10px] uppercase tracking-wide inline-flex items-center space-x-1"
                          >
                            <span>Lập phiếu nhập</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
