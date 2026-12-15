import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { LeadershipMember, School } from '../types';
import { Award, Plus, Edit2, Trash2, Search, Download } from 'lucide-react';
import { motion } from 'motion/react';

interface LeadershipManagerProps {
  leadership: LeadershipMember[];
  schools: School[];
  onAddLeadership: (member: Omit<LeadershipMember, 'id'>) => void;
  onUpdateLeadership: (id: string, member: Partial<LeadershipMember>) => void;
  onDeleteLeadership: (id: string) => void;
}

export default function LeadershipManager({
  leadership,
  schools,
  onAddLeadership,
  onUpdateLeadership,
  onDeleteLeadership,
}: LeadershipManagerProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [positionFilter, setPositionFilter] = useState<string>('all');
  const [schoolFilter, setSchoolFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'school' | 'position'>('name');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [schoolId, setSchoolId] = useState(schools[0]?.id || '');
  const [name, setName] = useState('');
  const [position, setPosition] = useState<'مدير مدرسة' | 'وكيل'>('مدير مدرسة');
  const [nationalId, setNationalId] = useState('');
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [decisionNumber, setDecisionNumber] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setSchoolId(schools[0]?.id || '');
    setName('');
    setPosition('مدير مدرسة');
    setNationalId('');
    setCode('');
    setPhone('');
    setDecisionNumber('');
  };

  const openEdit = (member: LeadershipMember) => {
    setEditingId(member.id);
    setSchoolId(member.schoolId);
    setName(member.name);
    setPosition(member.position);
    setNationalId(member.nationalId);
    setCode(member.code);
    setPhone(member.phone);
    setDecisionNumber(member.decisionNumber || '');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const school = schools.find((s) => s.id === schoolId);
    if (!school || !name.trim()) return;

    const payload = {
      schoolId: school.id,
      schoolName: school.name,
      name: name.trim(),
      position,
      nationalId: nationalId.trim(),
      code: code.trim(),
      phone: phone.trim(),
      decisionNumber: decisionNumber.trim(),
      updatedAt: new Date().toISOString(),
    };

    if (editingId) {
      onUpdateLeadership(editingId, payload);
    } else {
      onAddLeadership(payload);
    }
    setIsModalOpen(false);
    resetForm();
  };

  const filtered = leadership
    .filter((m) => {
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.schoolName.toLowerCase().includes(q) ||
        m.code.includes(q) ||
        m.nationalId.includes(q);
      const matchesPos = positionFilter === 'all' || m.position === positionFilter;
      const matchesSchool = schoolFilter === 'all' || m.schoolId === schoolFilter;
      return matchesSearch && matchesPos && matchesSchool;
    })
    .sort((a, b) => {
      if (sortBy === 'school') return a.schoolName.localeCompare(b.schoolName, 'ar');
      if (sortBy === 'position') return a.position.localeCompare(b.position, 'ar');
      return a.name.localeCompare(b.name, 'ar');
    });

  const handleExportExcel = () => {
    const rows = filtered.map((m) => ({
      الاسم: m.name,
      الوظيفة: m.position,
      المدرسة: m.schoolName,
      الكود: m.code,
      'الرقم القومي': m.nationalId,
      الهاتف: m.phone,
      'رقم القرار': m.decisionNumber || '',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'القيادات المدرسية');
    XLSX.writeFile(wb, 'leadership_abuhammad.xlsx');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
            <Award size={20} className="text-amber-600" />
            <span>إدارة بيانات القيادة المدرسية (مديرين ووكلاء)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            إدارة أبو حماد التعليمية • قسم التنسيق العام
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExportExcel}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={14} />
            <span>تصدير Excel</span>
          </button>
          <button
            onClick={() => {
              resetForm();
              setIsModalOpen(true);
            }}
            className="px-4 py-2 bg-[#003366] hover:bg-blue-950 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={14} />
            <span>إضافة قيادة</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
        <div className="relative">
          <Search size={15} className="absolute right-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="بحث بالاسم، المدرسة، الكود، أو الرقم القومي..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-3 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
          />
        </div>
        <select
          value={schoolFilter}
          onChange={(e) => setSchoolFilter(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-bold"
        >
          <option value="all">كل المدارس</option>
          {schools.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <select
          value={positionFilter}
          onChange={(e) => setPositionFilter(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-bold"
        >
          <option value="all">كل القيادات</option>
          <option value="مدير مدرسة">مدراء المدارس</option>
          <option value="وكيل">الوكلاء</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-bold"
        >
          <option value="name">فرز حسب: الاسم</option>
          <option value="school">فرز حسب: المدرسة</option>
          <option value="position">فرز حسب: المنصب</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((m) => (
          <div key={m.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold mb-1.5 ${
                    m.position === 'مدير مدرسة'
                      ? 'bg-blue-50 border border-blue-200 text-blue-800'
                      : 'bg-indigo-50 border border-indigo-200 text-indigo-800'
                  }`}
                >
                  {m.position}
                </span>
                <h3 className="font-bold text-slate-800 text-sm">{m.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{m.schoolName}</p>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => openEdit(m)}
                  className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded border border-slate-200 cursor-pointer"
                >
                  <Edit2 size={12} />
                </button>
                {confirmDeleteId === m.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        onDeleteLeadership(m.id);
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
                    onClick={() => setConfirmDeleteId(m.id)}
                    className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded border border-red-100 cursor-pointer"
                    title="حذف"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            </div>

            <div className="text-[11px] text-slate-600 space-y-1 border-t border-slate-100 pt-2.5">
              <div>كود المعلم: <span className="font-mono font-bold">{m.code || '-'}</span></div>
              <div>الرقم القومي: <span className="font-mono">{m.nationalId || '-'}</span></div>
              <div>الهاتف: <span className="font-mono">{m.phone || '-'}</span></div>
              {m.decisionNumber && <div>رقم القرار: <span className="font-semibold">{m.decisionNumber}</span></div>}
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400">
            لا توجد بيانات قيادات مطابقة للبحث.
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-md w-full overflow-hidden"
          >
            <div className="p-5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-extrabold text-slate-800 text-sm">
                {editingId ? 'تعديل بيانات القيادة' : 'إضافة قيادة مدرسية'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">المدرسة *</label>
                <select
                  value={schoolId}
                  onChange={(e) => setSchoolId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none"
                >
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">الاسم بالكامل *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">المنصب</label>
                  <select
                    value={position}
                    onChange={(e) => setPosition(e.target.value as 'مدير مدرسة' | 'وكيل')}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none"
                  >
                    <option value="مدير مدرسة">مدير مدرسة</option>
                    <option value="وكيل">وكيل</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">كود المعلم</label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">الرقم القومي</label>
                  <input
                    type="text"
                    maxLength={14}
                    value={nationalId}
                    onChange={(e) => setNationalId(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">الهاتف</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">قرار التكليف</label>
                  <input
                    type="text"
                    value={decisionNumber}
                    onChange={(e) => setDecisionNumber(e.target.value)}
                    placeholder="رقم قرار تكليف الإدارة"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none"
                  />
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-lg cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#003366] text-white font-bold rounded-lg cursor-pointer"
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
