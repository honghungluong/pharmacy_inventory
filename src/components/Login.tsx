import React, { useState } from 'react';
import { Warehouse, Lock, User, AlertCircle, Eye, EyeOff } from 'lucide-react';

interface LoginProps {
  onLoginSuccess: (token: string, user: { id: string; username: string; fullName: string; role: 'admin' | 'staff' }) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!username.trim() || !password.trim()) {
      setErrorMsg('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
      return;
    }

    try {
      setLoading(true);
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username, password })
      });

      const data = await res.json();
      if (res.ok) {
        onLoginSuccess(data.token, data.user);
      } else {
        setErrorMsg(data.message || 'Sai tài khoản hoặc mật khẩu.');
      }
    } catch (err) {
      setErrorMsg('Lỗi kết nối tới máy chủ. Vui lòng kiểm tra lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAccess = (userStr: string, passStr: string) => {
    setUsername(userStr);
    setPassword(passStr);
    // Submit auto or let them click
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Visual background ambient glow elements */}
      <div className="absolute w-[500px] h-[500px] bg-blue-500/5 rounded-full blur-3xl -top-40 -left-40 z-0"></div>
      <div className="absolute w-[500px] h-[500px] bg-slate-200/40 rounded-full blur-3xl -bottom-40 -right-40 z-0"></div>

      <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-8 shadow-sm relative z-10 space-y-6">
        
        {/* Logo / Header */}
        <div className="text-center space-y-2">
          <div className="mx-auto w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-md shadow-blue-500/10">
            <Warehouse className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-slate-950 uppercase">PHARMA-CARE</h2>
            <p className="text-xs text-blue-600 font-bold uppercase tracking-wider">Hệ thống quản lý kho thuốc dược</p>
          </div>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div id="login-error" className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-2xl text-xs font-semibold flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Username Input */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5 tracking-wider">Tên Đăng Nhập</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s/g, ''))}
                placeholder="Nhập tên đăng nhập"
                className="w-full pl-10 pr-3 py-3 bg-white border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-2xl text-sm text-slate-900 outline-none transition-all font-mono"
                required
              />
            </div>
          </div>

          {/* Password Input */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5 tracking-wider">Mật Khẩu</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                className="w-full pl-10 pr-10 py-3 bg-white border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-2xl text-sm text-slate-900 outline-none transition-all"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            id="btn-login-submit"
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white py-3 rounded-2xl font-bold text-sm tracking-wide shadow-xs active:scale-98 transition-all"
          >
            {loading ? 'Đang xác thực...' : 'ĐĂNG NHẬP HỆ THỐNG'}
          </button>
        </form>

        {/* Quick Access Account widget for teachers/auditors */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <p className="text-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">🔑 Tài khoản dùng thử nhanh (Báo cáo GV)</p>
          <div className="grid grid-cols-2 gap-3">
            {/* Admin trigger */}
            <button
              id="btn-quick-admin"
              type="button"
              onClick={() => handleQuickAccess('admin', 'admin123')}
              className="p-3 bg-slate-50 border border-slate-200 hover:border-slate-300 hover:bg-slate-100/50 rounded-2xl text-left transition-all"
            >
              <p className="text-[9px] font-extrabold text-red-600 uppercase tracking-wide">QUẢN TRỊ VIÊN</p>
              <p className="text-xs font-bold text-slate-800 mt-0.5">admin</p>
              <p className="text-[9px] text-slate-400 font-mono">Mật khẩu: admin123</p>
            </button>
            {/* Staff trigger */}
            <button
              id="btn-quick-staff"
              type="button"
              onClick={() => handleQuickAccess('nhanvien', 'staff123')}
              className="p-3 bg-slate-50 border border-slate-200 hover:border-slate-300 hover:bg-slate-100/50 rounded-2xl text-left transition-all"
            >
              <p className="text-[9px] font-extrabold text-blue-600 uppercase tracking-wide">DƯỢC SĨ KHO</p>
              <p className="text-xs font-bold text-slate-800 mt-0.5">nhanvien</p>
              <p className="text-[9px] text-slate-400 font-mono">Mật khẩu: staff123</p>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
