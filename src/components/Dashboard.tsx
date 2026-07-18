import React, { useEffect, useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { 
  Pill, 
  AlertTriangle, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  ArrowUpRight, 
  Calendar,
  Layers,
  ArrowRight
} from 'lucide-react';
import { DashboardMetrics, ChartItem, ImportInvoice, ExportInvoice } from '../types';

interface DashboardProps {
  token: string;
  setActiveTab: (tab: string) => void;
}

export default function Dashboard({ token, setActiveTab }: DashboardProps) {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [chartsData, setChartsData] = useState<ChartItem[]>([]);
  const [recentImports, setRecentImports] = useState<ImportInvoice[]>([]);
  const [recentExports, setRecentExports] = useState<ExportInvoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, [token]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/reports/dashboard', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setMetrics(data.metrics);
        setChartsData(data.chartsData);
        setRecentImports(data.recentImports);
        setRecentExports(data.recentExports);
      }
    } catch (e) {
      console.error('Error fetching dashboard data:', e);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-100px)]">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 font-medium">Đang tải dữ liệu tổng quan...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 id="dashboard-title" className="text-2xl font-bold text-slate-800 font-sans tracking-tight">Tổng Quan Hoạt Động Kho</h2>
          <p className="text-sm text-slate-500">Giám sát tồn kho thuốc, hoạt động nhập xuất và cảnh báo thời gian thực.</p>
        </div>
        <div className="flex items-center space-x-2 bg-white px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 shadow-sm">
          <Calendar className="w-4 h-4 text-blue-600" />
          <span>Hôm nay: {new Date().toLocaleDateString('vi-VN')}</span>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Metric 1 */}
        <div id="metric-total-meds" className="bg-white p-5 border border-slate-100 rounded-2xl shadow-xs hover:shadow-sm transition-shadow duration-200">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tổng đầu thuốc</p>
              <h3 className="text-3xl font-bold text-slate-800 mt-2 font-sans tracking-tight">
                {metrics?.totalMedicines || 0}
              </h3>
            </div>
            <div className="bg-blue-50 p-3 rounded-xl text-blue-600">
              <Pill className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-400">Danh mục thuốc hoạt động</span>
            <button onClick={() => setActiveTab('medicines')} className="text-blue-600 font-semibold hover:underline inline-flex items-center">
              Chi tiết <ArrowUpRight className="w-3 h-3 ml-0.5" />
            </button>
          </div>
        </div>

        {/* Metric 2 */}
        <div id="metric-low-stock" className={`bg-white p-5 border border-slate-100 rounded-2xl shadow-xs hover:shadow-sm transition-shadow duration-200 ${metrics?.lowStockCount && metrics.lowStockCount > 0 ? 'ring-2 ring-amber-500/10' : ''}`}>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tồn kho tối thiểu</p>
              <h3 className={`text-3xl font-bold mt-2 font-sans tracking-tight ${metrics?.lowStockCount && metrics.lowStockCount > 0 ? 'text-amber-600' : 'text-slate-800'}`}>
                {metrics?.lowStockCount || 0}
              </h3>
            </div>
            <div className={`p-3 rounded-xl ${metrics?.lowStockCount && metrics.lowStockCount > 0 ? 'bg-amber-50 text-amber-600' : 'bg-slate-50 text-slate-600'}`}>
              <AlertTriangle className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-400">Cần nhập thêm</span>
            <button onClick={() => setActiveTab('alerts')} className="text-amber-600 font-semibold hover:underline inline-flex items-center">
              Xem ngay <ArrowUpRight className="w-3 h-3 ml-0.5" />
            </button>
          </div>
        </div>

        {/* Metric 3 */}
        <div id="metric-expired" className={`bg-white p-5 border border-slate-100 rounded-2xl shadow-xs hover:shadow-sm transition-shadow duration-200 ${metrics?.expiredOrNearExpiredCount && metrics.expiredOrNearExpiredCount > 0 ? 'ring-2 ring-red-500/10' : ''}`}>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Hết / Sắp Hết Hạn</p>
              <h3 className={`text-3xl font-bold mt-2 font-sans tracking-tight ${metrics?.expiredOrNearExpiredCount && metrics.expiredOrNearExpiredCount > 0 ? 'text-red-600' : 'text-slate-800'}`}>
                {metrics?.expiredOrNearExpiredCount || 0}
              </h3>
            </div>
            <div className={`p-3 rounded-xl ${metrics?.expiredOrNearExpiredCount && metrics.expiredOrNearExpiredCount > 0 ? 'bg-red-50 text-red-600' : 'bg-slate-50 text-slate-600'}`}>
              <Layers className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-400">Trong vòng 90 ngày</span>
            <button onClick={() => setActiveTab('alerts')} className="text-red-600 font-semibold hover:underline inline-flex items-center">
              Kiểm tra <ArrowUpRight className="w-3 h-3 ml-0.5" />
            </button>
          </div>
        </div>

        {/* Metric 4 */}
        <div id="metric-value" className="bg-white p-5 border border-slate-100 rounded-2xl shadow-xs hover:shadow-sm transition-shadow duration-200">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Giá Trị Tài Sản Kho</p>
              <h3 className="text-xl font-bold text-slate-800 mt-2 font-sans tracking-tight">
                {formatCurrency(metrics?.totalInventoryCost || 0)}
              </h3>
            </div>
            <div className="bg-emerald-50 p-3 rounded-xl text-emerald-600">
              <DollarSign className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-400">Lợi nhuận dự kiến</span>
            <span className="text-emerald-600 font-semibold font-mono">
              +{formatCurrency(metrics?.potentialProfit || 0)}
            </span>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart */}
        <div className="bg-white p-6 border border-slate-100 rounded-2xl shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-sans font-bold text-slate-800 text-lg">Biểu đồ giao dịch 7 ngày</h3>
              <p className="text-xs text-slate-500">Doanh số xuất kho so với giá trị nhập kho theo ngày.</p>
            </div>
            <div className="flex items-center space-x-3 text-xs">
              <span className="inline-flex items-center"><span className="w-2.5 h-2.5 rounded-full bg-slate-500 mr-1.5"></span>Nhập kho</span>
              <span className="inline-flex items-center"><span className="w-2.5 h-2.5 rounded-full bg-blue-600 mr-1.5"></span>Xuất kho</span>
            </div>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartsData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorImport" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#64748b" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#64748b" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorExport" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => v >= 1000000 ? `${(v/1000000).toFixed(1)}M` : v} />
                <Tooltip 
                  formatter={(value: number) => [formatCurrency(value), '']}
                  contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)' }} 
                />
                <Area type="monotone" name="Nhập kho" dataKey="importValue" stroke="#64748b" strokeWidth={2} fillOpacity={1} fill="url(#colorImport)" />
                <Area type="monotone" name="Xuất kho" dataKey="exportValue" stroke="#2563eb" strokeWidth={2} fillOpacity={1} fill="url(#colorExport)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quick Links / Actions */}
        <div className="bg-white p-6 border border-slate-100 rounded-2xl shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-sans font-bold text-slate-800 text-lg mb-4">Lối tắt nghiệp vụ</h3>
            <div className="space-y-3">
              <button 
                onClick={() => setActiveTab('imports')}
                className="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-blue-200 hover:bg-blue-50/10 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">Lập phiếu nhập kho</p>
                    <p className="text-xs text-slate-500 font-medium">Bổ sung danh mục, số lô, hạn dùng</p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>

              <button 
                onClick={() => setActiveTab('exports')}
                className="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-blue-200 hover:bg-blue-50/10 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                    <TrendingDown className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">Lập phiếu xuất kho</p>
                    <p className="text-xs text-slate-500 font-medium">Xuất bán, trừ tồn kho thuốc theo lô</p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>

              <button 
                onClick={() => setActiveTab('stocktake')}
                className="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-blue-200 hover:bg-blue-50/10 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">Kiểm kê tồn kho vật lý</p>
                    <p className="text-xs text-slate-500 font-medium">Đối chiếu lệch, cập nhật số lượng</p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 mt-6 text-xs text-slate-500">
            <p className="font-semibold text-slate-700 mb-1">💡 Mẹo quản lý:</p>
            Định kỳ kiểm tra mục <strong>Cảnh Báo Tự Động</strong> để kịp thời thanh lý thuốc cận ngày hết hạn và chuẩn bị ngân sách tái nhập kho.
          </div>
        </div>
      </div>

      {/* Recent History Table grids */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Imports */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs">
          <div className="flex justify-between items-center mb-4">
            <h4 className="font-sans font-bold text-slate-800">Phiếu nhập kho mới đây</h4>
            <button onClick={() => setActiveTab('imports')} className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer">Tất cả phiếu</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-500">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="py-2.5">Mã phiếu</th>
                  <th className="py-2.5">Nhà cung cấp</th>
                  <th className="py-2.5">Tổng tiền</th>
                  <th className="py-2.5 text-right">Ngày nhập</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {recentImports.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-4 text-center text-slate-400">Không có dữ liệu giao dịch nhập</td>
                  </tr>
                ) : (
                  recentImports.map(imp => (
                    <tr key={imp.id} className="hover:bg-slate-50/50">
                      <td className="py-2.5 font-bold text-slate-700">{imp.code}</td>
                      <td className="py-2.5 font-medium text-slate-800 truncate max-w-[150px]">{imp.supplier}</td>
                      <td className="py-2.5 font-mono text-blue-600 font-bold">{formatCurrency(imp.totalAmount)}</td>
                      <td className="py-2.5 text-right font-mono">{new Date(imp.importDate).toLocaleDateString('vi-VN')}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Exports */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs">
          <div className="flex justify-between items-center mb-4">
            <h4 className="font-sans font-bold text-slate-800">Phiếu xuất kho mới đây</h4>
            <button onClick={() => setActiveTab('exports')} className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer">Tất cả phiếu</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-500">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="py-2.5">Mã phiếu</th>
                  <th className="py-2.5">Đối tượng nhận</th>
                  <th className="py-2.5">Tổng tiền</th>
                  <th className="py-2.5 text-right">Ngày xuất</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {recentExports.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-4 text-center text-slate-400">Không có dữ liệu giao dịch xuất</td>
                  </tr>
                ) : (
                  recentExports.map(exp => (
                    <tr key={exp.id} className="hover:bg-slate-50/50">
                      <td className="py-2.5 font-bold text-slate-700">{exp.code}</td>
                      <td className="py-2.5 font-medium text-slate-800 truncate max-w-[150px]">{exp.customer}</td>
                      <td className="py-2.5 font-mono text-blue-600 font-bold">{formatCurrency(exp.totalAmount)}</td>
                      <td className="py-2.5 text-right font-mono">{new Date(exp.exportDate).toLocaleDateString('vi-VN')}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
