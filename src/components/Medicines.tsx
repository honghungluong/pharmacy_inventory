import React, { useEffect, useState } from 'react';
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  Filter, 
  MapPin, 
  AlertTriangle,
  Info,
  Layers,
  ChevronRight,
  RefreshCw
} from 'lucide-react';
import { Medicine, User } from '../types';

interface MedicinesProps {
  token: string;
  currentUser: User | null;
}

const CATEGORIES = [
  'Tất cả nhóm',
  'Giảm đau, hạ sốt',
  'Kháng sinh',
  'Tuần hoàn não',
  'Vitamin & Khoáng chất',
  'Tiêu hóa',
  'Tim mạch',
  'Hô hấp',
  'Kháng viêm',
  'Khác'
];

export default function Medicines({ token, currentUser }: MedicinesProps) {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [filteredMeds, setFilteredMeds] = useState<Medicine[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tất cả nhóm');
  const [loading, setLoading] = useState(true);
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [selectedMedicine, setSelectedMedicine] = useState<Medicine | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form Fields
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [activeIngredient, setActiveIngredient] = useState('');
  const [unit, setUnit] = useState('Hộp');
  const [category, setCategory] = useState('Giảm đau, hạ sốt');
  const [minStock, setMinStock] = useState('20');
  const [price, setPrice] = useState('0');
  const [importPrice, setImportPrice] = useState('0');
  const [location, setLocation] = useState('');

  useEffect(() => {
    fetchMedicines();
  }, [token]);

  useEffect(() => {
    let result = [...medicines];

    // Filter by search query
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      result = result.filter(m => 
        m.name.toLowerCase().includes(q) || 
        m.code.toLowerCase().includes(q) || 
        m.activeIngredient.toLowerCase().includes(q)
      );
    }

    // Filter by category
    if (selectedCategory !== 'Tất cả nhóm') {
      result = result.filter(m => m.category === selectedCategory);
    }

    setFilteredMeds(result);
  }, [searchQuery, selectedCategory, medicines]);

  const fetchMedicines = async () => {
    try {
      setLoading(true);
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
      console.error('Error fetching medicines:', e);
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setModalMode('create');
    setSelectedMedicine(null);
    setCode(`MED${String(medicines.length + 1).padStart(3, '0')}`);
    setName('');
    setActiveIngredient('');
    setUnit('Hộp');
    setCategory('Giảm đau, hạ sốt');
    setMinStock('20');
    setPrice('0');
    setImportPrice('0');
    setLocation('');
    setErrorMsg('');
    setSuccessMsg('');
    setIsModalOpen(true);
  };

  const openEditModal = (med: Medicine) => {
    setModalMode('edit');
    setSelectedMedicine(med);
    setCode(med.code);
    setName(med.name);
    setActiveIngredient(med.activeIngredient);
    setUnit(med.unit);
    setCategory(med.category);
    setMinStock(String(med.minStock));
    setPrice(String(med.price));
    setImportPrice(String(med.importPrice));
    setLocation(med.location);
    setErrorMsg('');
    setSuccessMsg('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!code.trim() || !name.trim() || !unit.trim() || !category.trim()) {
      setErrorMsg('Vui lòng điền đầy đủ các thông tin bắt buộc.');
      return;
    }

    const payload = {
      code,
      name,
      activeIngredient,
      unit,
      category,
      minStock: Number(minStock) || 0,
      price: Number(price) || 0,
      importPrice: Number(importPrice) || 0,
      location
    };

    try {
      let res;
      if (modalMode === 'create') {
        res = await fetch('/api/medicines', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });
      } else {
        res = await fetch(`/api/medicines/${selectedMedicine?.id}`, {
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
        setSuccessMsg(modalMode === 'create' ? 'Thêm mới thuốc thành công!' : 'Cập nhật thông tin thuốc thành công!');
        fetchMedicines();
        setTimeout(() => setIsModalOpen(false), 800);
      } else {
        setErrorMsg(data.message || 'Có lỗi xảy ra, vui lòng thử lại.');
      }
    } catch (e) {
      setErrorMsg('Lỗi kết nối tới máy chủ.');
    }
  };

  const handleDelete = async (medId: string, medName: string) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xoá thuốc "${medName}" khỏi danh mục không?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/medicines/${medId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        alert('Đã xóa thuốc thành công.');
        fetchMedicines();
      } else {
        alert(data.message || 'Xóa thuốc thất bại.');
      }
    } catch (e) {
      alert('Lỗi kết nối khi xóa thuốc.');
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Danh Mục Thuốc</h2>
          <p className="text-sm text-slate-500">Quản lý cơ sở dữ liệu các đầu thuốc lưu hành trong hệ thống.</p>
        </div>
        <button
          id="btn-add-medicine"
          onClick={openAddModal}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center space-x-2 shadow-xs transition-all active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm Thuốc Mới</span>
        </button>
      </div>

      {/* Searching & Filters Panel */}
      <div className="bg-white p-4 border border-slate-100 rounded-2xl shadow-xs flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="search-meds"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên thuốc, mã thuốc, hoạt chất..."
            className="w-full pl-11 pr-4 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none transition-all font-sans"
          />
        </div>
        
        <div className="flex items-center space-x-3">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            id="filter-category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="border border-slate-200 py-2.5 pl-3 pr-8 rounded-xl text-sm text-slate-600 bg-white focus:border-blue-500 outline-none"
          >
            {CATEGORIES.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <button 
            onClick={fetchMedicines}
            className="p-2.5 border border-slate-200 hover:bg-slate-50 text-slate-500 rounded-xl transition-colors cursor-pointer"
            title="Tải lại danh sách"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Medicines Table */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-xs overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center space-y-3">
              <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-400 text-xs">Đang tải danh mục thuốc...</p>
            </div>
          </div>
        ) : filteredMeds.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <Info className="w-10 h-10 mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-medium">Không tìm thấy thuốc nào khớp với điều kiện lọc.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs md:text-sm text-slate-600">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider text-xs">
                  <th className="py-4 px-5">Mã thuốc</th>
                  <th className="py-4 px-4">Tên / Hoạt chất</th>
                  <th className="py-4 px-4">Nhóm thuốc</th>
                  <th className="py-4 px-4">ĐVT</th>
                  <th className="py-4 px-4 text-right">Tồn kho</th>
                  <th className="py-4 px-4 text-right">Giá nhập</th>
                  <th className="py-4 px-4 text-right">Giá bán</th>
                  <th className="py-4 px-4">Vị trí</th>
                  <th className="py-4 px-5 text-right no-print">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-sans">
                {filteredMeds.map((med) => {
                  const isLowStock = med.stock <= med.minStock;
                  return (
                    <tr key={med.id} className="hover:bg-slate-50/30 transition-colors">
                      <td className="py-4 px-5 font-bold text-slate-900 font-mono">{med.code}</td>
                      <td className="py-4 px-4">
                        <div className="font-semibold text-slate-800">{med.name}</div>
                        {med.activeIngredient && (
                          <div className="text-[11px] text-slate-400 font-medium mt-0.5">Hoạt chất: {med.activeIngredient}</div>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full text-[11px] font-medium">
                          {med.category}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-medium text-slate-600">{med.unit}</td>
                      <td className="py-4 px-4 text-right font-mono font-bold">
                        <div className="flex items-center justify-end space-x-1.5">
                          <span className={isLowStock ? 'text-amber-600 font-extrabold' : 'text-slate-800'}>
                            {med.stock}
                          </span>
                          {isLowStock && (
                             <AlertTriangle className="w-3.5 h-3.5 text-amber-500" title="Cảnh báo: Tồn kho thấp hơn định mức tối thiểu" />
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-right font-mono text-slate-500">{formatCurrency(med.importPrice)}</td>
                      <td className="py-4 px-4 text-right font-mono font-bold text-blue-600">{formatCurrency(med.price)}</td>
                      <td className="py-4 px-4 text-slate-500">
                        {med.location ? (
                          <span className="inline-flex items-center space-x-1">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            <span>{med.location}</span>
                          </span>
                        ) : (
                          <span className="text-slate-300 italic">Chưa xếp kệ</span>
                        )}
                      </td>
                      <td className="py-4 px-5 text-right space-x-2 no-print whitespace-nowrap">
                        <button
                          onClick={() => openEditModal(med)}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors inline-flex cursor-pointer"
                          title="Sửa"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        
                        {currentUser?.role === 'admin' && (
                          <button
                            onClick={() => handleDelete(med.id, med.name)}
                            className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors inline-flex cursor-pointer"
                            title="Xoá"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CRUD Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-xl shadow-lg border border-slate-100 overflow-hidden transform transition-all duration-300">
            {/* Modal Header */}
            <div className="bg-white border-b border-slate-100 px-6 py-5 flex justify-between items-center">
              <h3 className="font-sans font-extrabold text-slate-900 text-base">
                {modalMode === 'create' ? 'Thêm Thuốc Mới Vào Kho' : 'Sửa Thông Tin Thuốc'}
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)} 
                className="text-slate-400 hover:text-slate-600 transition-colors font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {errorMsg && (
                <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-600 px-4 py-2.5 rounded-xl text-xs font-semibold">
                  {successMsg}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                {/* Code (Mã thuốc) */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Mã thuốc *</label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="THUOC001"
                    className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none"
                    required
                  />
                </div>

                {/* Unit (Đơn vị tính) */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Đơn vị tính *</label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-500 rounded-xl text-sm bg-white outline-none"
                  >
                    <option value="Hộp">Hộp</option>
                    <option value="Vỉ">Vỉ</option>
                    <option value="Viên">Viên</option>
                    <option value="Chai">Chai</option>
                    <option value="Ống">Ống</option>
                    <option value="Gói">Gói</option>
                  </select>
                </div>
              </div>

              {/* Name (Tên thuốc) */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tên thuốc *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ví dụ: Panadol Extra 500mg"
                  className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none"
                  required
                />
              </div>

              {/* Active Ingredient (Hoạt chất) */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Hoạt chất chính</label>
                <input
                  type="text"
                  value={activeIngredient}
                  onChange={(e) => setActiveIngredient(e.target.value)}
                  placeholder="Ví dụ: Paracetamol, Caffeine"
                  className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Category (Nhóm thuốc) */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Nhóm thuốc *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-500 rounded-xl text-sm bg-white outline-none"
                  >
                    {CATEGORIES.slice(1).map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                {/* Min Stock */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tồn kho tối thiểu *</label>
                  <input
                    type="number"
                    value={minStock}
                    onChange={(e) => setMinStock(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none"
                    min="0"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Price */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Giá bán lẻ (VND) *</label>
                  <input
                    type="number"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none font-semibold text-blue-600"
                    min="0"
                    required
                  />
                </div>

                {/* Location (Vị trí) */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Vị trí kệ thuốc</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Ví dụ: Kệ A1 - Ngăn 2"
                    className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-sm outline-none"
                  />
                </div>
              </div>

              {modalMode === 'edit' && (
                <div className="bg-slate-50 p-3 rounded-xl text-[11px] text-slate-500 leading-relaxed">
                  ⚠️ <strong>Lưu ý:</strong> Giá nhập và Số lượng tồn kho không thể sửa đổi trực tiếp ở đây để tránh sai sót. Hãy bổ sung thông qua phiếu <strong>Nhập kho</strong>, <strong>Xuất kho</strong> hoặc biên bản <strong>Kiểm kê</strong> để hệ thống tự động cập nhật và ghi nhận lịch sử.
                </div>
              )}

              {/* Modal Actions */}
              <div className="pt-4 border-t border-slate-100 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-sm font-semibold text-slate-600 transition-colors cursor-pointer"
                >
                  Huỷ bỏ
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors cursor-pointer"
                >
                  Lưu thông tin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
