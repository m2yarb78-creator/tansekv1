import React, { useState } from 'react';
import { School, SchoolStage, STAGE_MAP, getStageLabel } from '../types';
import { School as SchoolIcon, Plus, Edit2, Trash2, Search } from 'lucide-react';
import { motion } from 'motion/react';

interface SchoolsManagerProps {
  schools: School[];
  onAddSchool: (school: Omit<School, 'id' | 'createdAt'>) => void;
  onUpdateSchool: (id: string, school: Partial<School>) => void;
  onDeleteSchool: (id: string) => void;
}

export default function SchoolsManager({
  schools,
  onAddSchool,
  onUpdateSchool,
  onDeleteSchool,
}: SchoolsManagerProps) {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'code' | 'stage' | 'classes'>('name');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSchoolId, setEditingSchoolId] = useState<string | null>(null);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [stage, setStage] = useState<SchoolStage>('primary');
  const [type, setType] = useState<'بنين' | 'بنات' | 'مشترك'>('مشترك');
  const [classesCount, setClassesCount] = useState<number>(12);
  const [academicYear, setAcademicYear] = useState('2025/2026');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openAddModal = () => {
    setEditingSchoolId(null);
    setCode(Math.floor(100000 + Math.random() * 900000).toString());
    setName('');
    setStage('primary');
    setType('مشترك');
    setClassesCount(12);
    setAcademicYear('2025/2026');
    setAddress('');
    setPassword(Math.floor(1000 + Math.random() * 9000).toString());
    setIsModalOpen(true);
  };

  const openEditModal = (s: School) => {
    setEditingSchoolId(s.id);
    setCode(s.code);
    setName(s.name);
    setStage(s.stage);
    setType(s.type);
    setClassesCount(s.classesCount);
    setAcademicYear(s.academicYear || '2025/2026');
    setAddress(s.address || '');
    setPassword(s.password || '');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const generatedCode = code.trim() || Math.floor(100000 + Math.random() * 900000).toString();
    const payload = {
      code: generatedCode,
      name: name.trim(),
      stage,
      type,
      classesCount: Number(classesCount) || 1,
      classesPerGrade: {},
      academicYear: academicYear.trim() || '2025/2026',
      address: address.trim(),
      password: password.trim() || Math.floor(1000 + Math.random() * 9000).toString(),
    };

    if (editingSchoolId) {
      onUpdateSchool(editingSchoolId, payload);
    } else {
      onAddSchool(payload);
    }
    setIsModalOpen(false);
  };

  const filtered = schools
    .filter((s) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        getStageLabel(s.stage).includes(q);
      const matchesStage = stageFilter === 'all' || s.stage === stageFilter;
      const matchesType = typeFilter === 'all' || s.type === typeFilter;
      return matchesSearch && matchesStage && matchesType;
    })
    .sort((a, b) => {
      if (sortBy === 'code') return a.code.localeCompare(b.code);
      if (sortBy === 'stage') return a.stage.localeCompare(b.stage);
      if (sortBy === 'classes') return (b.classesCount || 0) - (a.classesCount || 0);
      return a.name.localeCompare(b.name, 'ar');
    });

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
            <SchoolIcon size={20} className="text-[#003366]" />
            <span>إدارة المدارس والمراحل التعليمية</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            تسجيل وتحديث بيانات المدارس والفصول الدراسية ورموز الدخول المعتمدة
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="px-4 py-2.5 bg-[#003366] hover:bg-blue-950 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <Plus size={14} />
          <span>إضافة مدرسة جديدة</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
        <div className="relative md:col-span-1">
          <Search size={15} className="absolute right-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="بحث باسم المدرسة أو الكود أو المرحلة..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-3 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
          />
        </div>
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-bold"
        >
          <option value="all">كل المراحل</option>
          {Object.entries(STAGE_MAP).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-bold"
        >
          <option value="all">كل الأنواع</option>
          <option value="مشترك">مشترك</option>
          <option value="بنين">بنين</option>
          <option value="بنات">بنات</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-bold"
        >
          <option value="name">فرز حسب: اسم المدرسة</option>
          <option value="code">فرز حسب: كود المدرسة</option>
          <option value="stage">فرز حسب: المرحلة</option>
          <option value="classes">فرز حسب: عدد الفصول</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto text-xs">
          <table className="w-full text-right divide-y divide-slate-100">
            <thead className="bg-slate-50 text-slate-600 font-bold">
              <tr>
                <th className="p-3">كود المدرسة</th>
                <th className="p-3">اسم المدرسة</th>
                <th className="p-3 text-center">المرحلة</th>
                <th className="p-3 text-center">النوع</th>
                <th className="p-3 text-center">الفصول</th>
                <th className="p-3 text-center">الرقم السري</th>
                <th className="p-3 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/50">
                  <td className="p-3 font-mono font-bold text-[#003366]">{s.code}</td>
                  <td className="p-3 font-bold text-slate-800">{s.name}</td>
                  <td className="p-3 text-center">{getStageLabel(s.stage)}</td>
                  <td className="p-3 text-center">{s.type}</td>
                  <td className="p-3 text-center font-mono font-bold">{s.classesCount}</td>
                  <td className="p-3 text-center font-mono font-bold text-amber-700">{s.password || '-'}</td>
                  <td className="p-3 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => openEditModal(s)}
                        className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-blue-600 rounded border border-slate-200 cursor-pointer"
                        title="تعديل"
                      >
                        <Edit2 size={12} />
                      </button>
                      {confirmDeleteId === s.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              onDeleteSchool(s.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2 py-1 bg-red-600 text-white rounded text-[10px] font-bold cursor-pointer"
                          >
                            تأكيد
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 bg-slate-200 text-slate-700 rounded text-[10px] font-bold cursor-pointer"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteId(s.id)}
                          className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded border border-red-100 cursor-pointer"
                          title="حذف"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-slate-400">
                    لا توجد مدارس مطابقة للبحث.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-lg w-full overflow-hidden"
          >
            <div className="p-5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-extrabold text-slate-800 text-sm">
                {editingSchoolId ? 'تعديل بيانات المدرسة' : 'إضافة مدرسة جديدة'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">اسم المدرسة *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">كود المدرسة *</label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">الرقم السري للمدرسة</label>
                  <input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">المرحلة</label>
                  <select
                    value={stage}
                    onChange={(e) => setStage(e.target.value as SchoolStage)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none"
                  >
                    {Object.entries(STAGE_MAP).map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">النوع</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as 'بنين' | 'بنات' | 'مشترك')}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none"
                  >
                    <option value="مشترك">مشترك</option>
                    <option value="بنين">بنين</option>
                    <option value="بنات">بنات</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">عدد الفصول</label>
                  <input
                    type="number"
                    min={1}
                    value={classesCount}
                    onChange={(e) => setClassesCount(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">العام الدراسي</label>
                  <input
                    type="text"
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">العنوان</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#003366] hover:bg-blue-950 text-white font-bold rounded-lg cursor-pointer"
                >
                  حفظ
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
