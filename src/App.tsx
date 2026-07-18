import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Medicines from './components/Medicines';
import Imports from './components/Imports';
import Exports from './components/Exports';
import Stocktake from './components/Stocktake';
import Alerts from './components/Alerts';
import Reports from './components/Reports';
import UsersList from './components/Users';
import Login from './components/Login';
import { User } from './types';
import { ShieldCheck } from 'lucide-react';

export default function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('pharma_token'));
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    if (token) {
      validateSession(token);
    } else {
      setInitializing(false);
    }
  }, [token]);

  const validateSession = async (authToken: string) => {
    try {
      const res = await fetch('/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data.user);
      } else {
        // Token expired or invalid, clear session
        handleLogout();
      }
    } catch (e) {
      console.error('Session validation error:', e);
      // Fallback to local user if API is offline during compilation startup
      handleLogout();
    } finally {
      setInitializing(false);
    }
  };

  const handleLoginSuccess = (userToken: string, userDetails: User) => {
    localStorage.setItem('pharma_token', userToken);
    setToken(userToken);
    setCurrentUser(userDetails);
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('pharma_token');
    setToken(null);
    setCurrentUser(null);
    setActiveTab('dashboard');
  };

  if (initializing) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400 font-sans text-sm font-medium tracking-wide animate-pulse">Đang đồng bộ phiên bảo mật...</p>
        </div>
      </div>
    );
  }

  if (!token || !currentUser) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  // Render main tab contents
  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard token={token} setActiveTab={setActiveTab} />;
      case 'medicines':
        return <Medicines token={token} currentUser={currentUser} />;
      case 'imports':
        return <Imports token={token} currentUser={currentUser} />;
      case 'exports':
        return <Exports token={token} currentUser={currentUser} />;
      case 'stocktake':
        return <Stocktake token={token} currentUser={currentUser} />;
      case 'alerts':
        return <Alerts token={token} setActiveTab={setActiveTab} />;
      case 'reports':
        return <Reports token={token} />;
      case 'users':
        return currentUser.role === 'admin' ? <UsersList token={token} /> : <div className="text-red-500 font-bold p-6">Bạn không có quyền truy cập tính năng này.</div>;
      default:
        return <Dashboard token={token} setActiveTab={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800">
      {/* Sidebar (Navigation) */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        currentUser={currentUser} 
        onLogout={handleLogout} 
      />

      {/* Main Container */}
      <main className="pl-64 min-h-screen flex flex-col print:pl-0">
        
        {/* Upper Topbar header (Hidden during prints) */}
        <header className="bg-white h-16 border-b border-slate-100 flex items-center justify-between px-8 shrink-0 no-print">
          <div className="flex items-center space-x-2 text-slate-400 text-xs font-semibold uppercase tracking-wider">
            <span className="text-slate-500">HỆ THỐNG KHO DƯỢC</span>
            <span>/</span>
            <span className="text-blue-600 font-bold">
              {activeTab === 'dashboard' && 'Bảng Điều Khiển'}
              {activeTab === 'medicines' && 'Danh Mục Thuốc'}
              {activeTab === 'imports' && 'Phiếu Nhập Kho'}
              {activeTab === 'exports' && 'Hoá Đơn Xuất Kho'}
              {activeTab === 'stocktake' && 'Kiểm Kê Tồn Kho'}
              {activeTab === 'alerts' && 'Cảnh Báo Tự Động'}
              {activeTab === 'reports' && 'Báo Cáo Nhập Xuất Tồn'}
              {activeTab === 'users' && 'Quản Lý Tài Khoản Nhân Viên'}
            </span>
          </div>

          <div className="flex items-center space-x-4">
            {/* Security badge indicator */}
            <div className="flex items-center space-x-1.5 bg-blue-50 text-blue-700 border border-blue-100 rounded-full px-3 py-1 text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
              <span>Máy chủ Bảo mật</span>
            </div>
          </div>
        </header>

        {/* Content Body viewport */}
        <div className="flex-1 p-8 print:p-0">
          {renderTabContent()}
        </div>

      </main>
    </div>
  );
}
