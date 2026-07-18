import React from 'react';
import { 
  LayoutDashboard, 
  Pill, 
  TrendingUp, 
  TrendingDown, 
  ClipboardCheck, 
  AlertTriangle, 
  FileBarChart, 
  Users, 
  LogOut,
  Warehouse
} from 'lucide-react';
import { User } from '../types';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentUser: User | null;
  onLogout: () => void;
}

export default function Sidebar({ activeTab, setActiveTab, currentUser, onLogout }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', name: 'Bảng Điều Khiển', icon: LayoutDashboard, roles: ['admin', 'staff'] },
    { id: 'medicines', name: 'Danh Mục Thuốc', icon: Pill, roles: ['admin', 'staff'] },
    { id: 'imports', name: 'Nhập Kho', icon: TrendingUp, roles: ['admin', 'staff'] },
    { id: 'exports', name: 'Xuất Kho', icon: TrendingDown, roles: ['admin', 'staff'] },
    { id: 'stocktake', name: 'Kiểm Kê Kho', icon: ClipboardCheck, roles: ['admin', 'staff'] },
    { id: 'alerts', name: 'Cảnh Báo Tự Động', icon: AlertTriangle, roles: ['admin', 'staff'] },
    { id: 'reports', name: 'Báo Cáo Nhập Xuất Tồn', icon: FileBarChart, roles: ['admin', 'staff'] },
    { id: 'users', name: 'Quản Lý Nhân Viên', icon: Users, roles: ['admin'] },
  ];

  const filteredMenu = menuItems.filter(item => 
    currentUser && item.roles.includes(currentUser.role)
  );

  return (
    <aside id="sidebar-nav" className="w-64 bg-white border-r border-slate-200 text-slate-900 flex flex-col h-screen fixed left-0 top-0 z-20 no-print">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-100 flex items-center space-x-3">
        <div className="bg-blue-600 p-2 rounded-xl text-white shadow-xs">
          <Warehouse className="w-5 h-5" />
        </div>
        <div>
          <h1 className="font-sans font-extrabold text-lg tracking-tight leading-none text-slate-900">PHARMA-CARE</h1>
          <span className="text-[10px] text-blue-600 font-bold uppercase tracking-wider mt-1 block">Quản lý kho dược</span>
        </div>
      </div>

      {/* Navigation Menus */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {filteredMenu.map(item => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              id={`nav-tab-${item.id}`}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-150 ${
                isActive 
                  ? 'bg-blue-50 text-blue-700 border border-blue-100/50 font-semibold' 
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-5 h-5 transition-colors ${isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
              <span>{item.name}</span>
            </button>
          );
        })}
      </nav>

      {/* User Info & Logout Footer */}
      <div className="p-4 border-t border-slate-100 bg-slate-50 flex flex-col space-y-3">
        {currentUser && (
          <div className="flex items-center space-x-3 p-2 bg-white rounded-xl border border-slate-100 shadow-2xs">
            <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 font-bold uppercase text-xs shrink-0">
              {currentUser.fullName.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-slate-800 truncate leading-tight">{currentUser.fullName}</p>
              <div className="flex items-center mt-1">
                <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                  currentUser.role === 'admin' 
                    ? 'bg-red-50 text-red-600 border border-red-100' 
                    : 'bg-blue-50 text-blue-600 border border-blue-100'
                }`}>
                  {currentUser.role === 'admin' ? 'Quản trị' : 'Dược sĩ'}
                </span>
              </div>
            </div>
          </div>
        )}
        
        <button
          id="btn-logout"
          onClick={onLogout}
          className="w-full flex items-center justify-center space-x-2 py-2 px-3 border border-slate-200 hover:border-red-200 hover:bg-red-50/50 text-slate-500 hover:text-red-600 rounded-xl text-xs font-bold transition-all duration-150"
        >
          <LogOut className="w-4 h-4" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
}
