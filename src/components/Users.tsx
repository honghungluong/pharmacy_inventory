import React, { useEffect, useState } from 'react';
import { 
  Users, 
  Plus, 
  Search, 
  ShieldCheck, 
  UserPlus, 
  Key, 
  CheckCircle, 
  XCircle, 
  Edit,
  ShieldAlert,
  AlertTriangle
} from 'lucide-react';
import { User } from '../types';

interface UsersProps {
  token: string;
}

export default function UsersList({ token }: UsersProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form fields
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'admin' | 'staff'>('staff');
  const [active, setActive] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, [token]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/users', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setModalMode('create');
    setSelectedUser(null);
    setUsername('');
    setPassword('');
    setFullName('');
    setRole('staff');
    setActive(true);
    setErrorMsg('');
    setSuccessMsg('');
    setIsModalOpen(true);
  };

  const openEditModal = (u: User) => {
    setModalMode('edit');
    setSelectedUser(u);
    setUsername(u.username);
    setPassword(''); // Leave blank to skip password edit
    setFullName(u.fullName);
    setRole(u.role);
    setActive(u.active ?? true);
    setErrorMsg('');
    setSuccessMsg('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (modalMode === 'create' && (!username.trim() || !password.trim() || !fullName.trim())) {
      setErrorMsg('Vui lòng điền đầy đủ thông tin: tên đăng nhập, mật khẩu và họ tên.');
      return;
    }

    if (modalMode === 'edit' && !fullName.trim()) {
      setErrorMsg('Họ tên nhân viên không được để trống.');
      return;
    }

    const payload: any = {
      fullName,
      role,
      active
    };

    if (modalMode === 'create') {
      payload.username = username;
      payload.password = password;
    } else if (password.trim() !== '') {
      payload.password = password; // Only update password if filled
    }

    try {
      let res;
      if (modalMode === 'create') {
        res = await fetch('/api/users', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });
      } else {
        res = await fetch(`/api/users/${selectedUser?.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });
      }

      const data = await res.json();
      if (res.ok) {
        setSuccessMsg(modalMode === 'create' ? 'Thêm mới nhân viên thành công!' : 'Cập nhật tài khoản thành công!');
        fetchUsers();
        setTimeout(() => setIsModalOpen(false), 800);
      } else {
        setErrorMsg(data.message || 'Có lỗi xảy ra, vui lòng thử lại.');
      }
    } catch (e) {
      setErrorMsg('Lỗi kết nối tới máy chủ.');
    }
  };

  const filteredUsers = users.filter(u => 
    u.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Quản Lý Nhân Viên</h2>
          <p className="text-sm text-slate-500">Phân quyền tài khoản bảo mật hệ thống kho cho Quản trị viên (Admin) và Dược sĩ (Nhân viên).</p>
        </div>
        <button
          id="btn-add-user"
          onClick={openAddModal}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center space-x-2 shadow-xs transition-all active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm Nhân Viên</span>
        </button>
      </div>

      {/* Filter panel */}
      <div className="bg-white p-4 border border-slate-100 rounded-2xl shadow-xs flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="search-users"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên đăng nhập, họ tên nhân viên..."
            className="w-full pl-11 pr-4 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none transition-all font-sans"
          />
        </div>
      </div>

      {/* Users grid */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-xs overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center space-y-3">
              <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-400 text-xs">Đang tải tài khoản nhân sự...</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm text-slate-600">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider text-xs">
                  <th className="py-4 px-5">Tên Đăng Nhập</th>
                  <th className="py-4 px-4">Họ và Tên Nhân Viên</th>
                  <th className="py-4 px-4">Vai Trò Hệ Thống</th>
                  <th className="py-4 px-4">Trạng Thái</th>
                  <th className="py-4 px-4">Ngày Đăng Ký</th>
                  <th className="py-4 px-5 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-sans">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/30 transition-colors">
                    <td className="py-4 px-5 font-bold text-slate-900 font-mono">{u.username}</td>
                    <td className="py-4 px-4 font-semibold text-slate-800">{u.fullName}</td>
                    <td className="py-4 px-4">
                      <span className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                        u.role === 'admin' 
                          ? 'bg-red-50 text-red-700 border border-red-100' 
                          : 'bg-blue-50 text-blue-700 border border-blue-100'
                      }`}>
                        {u.role === 'admin' ? 'Quản Trị Viên (Admin)' : 'Dược Sĩ (Staff)'}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span className={`inline-flex items-center space-x-1 text-xs font-semibold ${
                        u.active 
                          ? 'text-emerald-600' 
                          : 'text-red-500'
                      }`}>
                        {u.active ? (
                          <>
                            <CheckCircle className="w-4.5 h-4.5 text-emerald-500 mr-1" />
                            <span>Đang Hoạt Động</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4.5 h-4.5 text-red-400 mr-1" />
                            <span>Đã Khoá</span>
                          </>
                        )}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-slate-400 font-mono text-xs">
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString('vi-VN') : '-'}
                    </td>
                    <td className="py-4 px-5 text-right">
                      <button
                        onClick={() => openEditModal(u)}
                        className="bg-slate-100 hover:bg-blue-50 hover:text-blue-600 text-slate-600 px-3 py-1.5 rounded-lg text-xs font-bold transition-all inline-flex items-center space-x-1 cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>Sửa đổi</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* USER PROVISION / EDIT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-lg border border-slate-100 overflow-hidden transform transition-all duration-300 flex flex-col">
            {/* Modal Header */}
            <div className="bg-white border-b border-slate-100 px-6 py-5 text-slate-900 flex justify-between items-center">
              <h3 className="font-sans font-extrabold text-slate-900 text-sm flex items-center space-x-2">
                <UserPlus className="w-5 h-5 text-blue-600" />
                <span>{modalMode === 'create' ? 'Đăng Ký Tài Khoản Nhân Viên' : 'Cập Nhật Tài Khoản Nhân Viên'}</span>
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold text-lg cursor-pointer">✕</button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {errorMsg && (
                <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center space-x-2">
                  <ShieldAlert className="w-4 h-4 text-red-500 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-600 px-4 py-2.5 rounded-xl text-xs font-semibold">
                  {successMsg}
                </div>
              )}

              {/* Username (Locked if editing) */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tên đăng nhập (Username) *</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s/g, ''))}
                  placeholder="Ví dụ: duocsia"
                  className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none font-mono text-slate-800 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
                  required
                  disabled={modalMode === 'edit'}
                />
              </div>

              {/* Password */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase">
                    {modalMode === 'create' ? 'Mật khẩu khởi tạo *' : 'Mật khẩu mới'}
                  </label>
                  {modalMode === 'edit' && (
                    <span className="text-[10px] text-slate-400 italic">Để trống nếu không đổi</span>
                  )}
                </div>
                <div className="relative">
                  <Key className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
                    className="w-full pl-9 pr-3 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none font-mono"
                    required={modalMode === 'create'}
                    minLength={6}
                  />
                </div>
              </div>

              {/* Full Name */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Họ và Tên Nhân Viên *</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ví dụ: Nguyễn Văn A"
                  className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none text-slate-800"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Role selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Vai trò hệ thống *</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 rounded-lg text-sm bg-white outline-none"
                  >
                    <option value="staff">Dược Sĩ (Nhân viên)</option>
                    <option value="admin">Quản Trị Viên (Admin)</option>
                  </select>
                </div>

                {/* Status (Only available when editing) */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Trạng thái *</label>
                  <select
                    value={active ? 'true' : 'false'}
                    onChange={(e) => setActive(e.target.value === 'true')}
                    className="w-full px-3 py-2 border border-slate-200 focus:border-blue-500 rounded-lg text-sm bg-white outline-none"
                  >
                    <option value="true">Đang Hoạt Động</option>
                    <option value="false">Khoá tài khoản</option>
                  </select>
                </div>
              </div>

              <div className="bg-amber-50 p-3 rounded-xl text-[11px] text-slate-500 flex items-start space-x-2 border border-amber-100">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <span>
                  <strong>An toàn thông tin:</strong> Quản trị viên chịu trách nhiệm kiểm tra danh tính trước khi cấp phát tài khoản nhân sự mới hoặc hỗ trợ khôi phục mật khẩu.
                </span>
              </div>

              {/* Modal actions */}
              <div className="pt-4 border-t border-slate-100 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-sm font-semibold text-slate-600 cursor-pointer"
                >
                  Huỷ bỏ
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold cursor-pointer"
                >
                  Lưu thiết lập
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
