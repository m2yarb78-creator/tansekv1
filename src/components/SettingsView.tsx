import React, { useState } from 'react';
import {
  School,
  SchoolStage,
  StageSubjectConfig,
  STAGE_MAP,
  getStageLabel,
} from '../types';
import { Settings, ShieldCheck, Edit, Check, X, Trash2, Plus, KeyRound } from 'lucide-react';

interface SettingsViewProps {
  schools: School[];
  stageSubjects: StageSubjectConfig;
  onUpdateStageSubjects: (next: StageSubjectConfig) => void;
  onAddSchool: (school: Omit<School, 'id' | 'createdAt'>) => void;
  onUpdateSchool: (id: string, school: Partial<School>) => void;
  onDeleteSchool: (id: string) => void;
}

export default function SettingsView({
  schools,
  stageSubjects,
  onUpdateStageSubjects,
  onAddSchool,
  onUpdateSchool,
  onDeleteSchool,
}: SettingsViewProps) {
  const [activeSection, setActiveSection] = useState<'subjects' | 'schools_accounts' | 'admin_security'>('schools_accounts');
  const [selectedStage, setSelectedStage] = useState<SchoolStage>('primary');
  const [newSubName, setNewSubName] = useState('');
  const [newSubQuota, setNewSubQuota] = useState(4);

  const [schoolSearch, setSchoolSearch] = useState('');
  const [editingSchoolId, setEditingSchoolId] = useState<string | null>(null);
  const [editSchoolName, setEditSchoolName] = useState('');
  const [editSchoolStage, setEditSchoolStage] = useState<SchoolStage>('primary');
  const [editSchoolPassword, setEditSchoolPassword] = useState('');

  const [adminPassword, setAdminPassword] = useState(
    () => localStorage.getItem('tansik_admin_password') || 'admin123'
  );
  const [newPasswordVal, setNewPasswordVal] = useState('');
  const [toast, setToast] = useState<string>('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const filteredSchoolsList = schools.filter(
    (s) => s.name.includes(schoolSearch) || s.code.includes(schoolSearch)
  );

  const startEditingSchool = (s: School) => {
    setEditingSchoolId(s.id);
    setEditSchoolName(s.name);
    setEditSchoolStage(s.stage);
    setEditSchoolPassword(s.password || '123456');
  };

  const handleSaveSchoolInline = (id: string) => {
    onUpdateSchool(id, {
      name: editSchoolName.trim(),
      stage: editSchoolStage,
      password: editSchoolPassword.trim() || '123456',
    });
    setEditingSchoolId(null);
    showToast('تم تحديث بيانات دخول المدرسة بنجاح!');
  };

  const handleUpdateAdminPass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPasswordVal.trim()) return;
    localStorage.setItem('tansik_admin_password', newPasswordVal.trim());
    setAdminPassword(newPasswordVal.trim());
    setNewPasswordVal('');
    showToast('تم تحديث كلمة مرور الإدارة العامة بنجاح!');
  };

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubName.trim()) return;
    const currentList = stageSubjects[selectedStage] || [];
    onUpdateStageSubjects({
      ...stageSubjects,
      [selectedStage]: [
        ...currentList,
        { name: newSubName.trim(), quotaPerClass: Number(newSubQuota) || 2, teacherLegalQuota: 18 },
      ],
    });
    setNewSubName('');
    showToast('تمت إضافة المادة الدراسية بنجاح');
  };

  const handleDeleteSubject = (idx: number) => {
    const currentList = [...(stageSubjects[selectedStage] || [])];
    currentList.splice(idx, 1);
    onUpdateStageSubjects({
      ...stageSubjects,
      [selectedStage]: currentList,
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
            <Settings size={20} className="text-[#003366]" />
            <span>إعدادات المنصة والأمان</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            تخصيص أنصبة ومواد المراحل وإدارة حسابات المدارس وحماية الإدارة التعليمية برقم سري
          </p>
        </div>

        <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
          <button
            onClick={() => setActiveSection('schools_accounts')}
            className={`px-3 py-1.5 rounded-lg cursor-pointer ${
              activeSection === 'schools_accounts'
                ? 'bg-white text-[#003366] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            إدارة حسابات المدارس المعتمدة
          </button>
          <button
            onClick={() => setActiveSection('subjects')}
            className={`px-3 py-1.5 rounded-lg cursor-pointer ${
              activeSection === 'subjects'
                ? 'bg-white text-[#003366] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            أنصبة المواد الدراسية
          </button>
          <button
            onClick={() => setActiveSection('admin_security')}
            className={`px-3 py-1.5 rounded-lg cursor-pointer ${
              activeSection === 'admin_security'
                ? 'bg-white text-[#003366] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            أمان بوابة الإدارة
          </button>
        </div>
      </div>

      {toast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold">
          {toast}
        </div>
      )}

      {activeSection === 'schools_accounts' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h3 className="font-extrabold text-slate-800 text-sm">حسابات ورموز مرور المدارس المسجلة بالكامل</h3>
              <p className="text-[10px] text-slate-500">متابعة الأكواد والرموز السرية لمدراء المدارس وتعديلها أو حذفها في أي وقت</p>
            </div>
            <div className="w-full sm:w-64">
              <input
                type="text"
                placeholder="ابحث باسم المدرسة أو الكود..."
                value={schoolSearch}
                onChange={(e) => setSchoolSearch(e.target.value)}
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-100">
                <tr>
                  <th className="p-3">اسم المدرسة بالمنظومة</th>
                  <th className="p-3 text-center">المرحلة</th>
                  <th className="p-3 text-center">الرقم السري للولوج</th>
                  <th className="p-3 text-center">خيارات التعديل والحذف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSchoolsList.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/50">
                    {editingSchoolId === s.id ? (
                      <>
                        <td className="p-3">
                          <input
                            type="text"
                            value={editSchoolName}
                            onChange={(e) => setEditSchoolName(e.target.value)}
                            className="w-full px-2 py-1 bg-white border border-slate-200 rounded font-bold text-slate-800"
                          />
                        </td>
                        <td className="p-3 text-center">
                          <select
                            value={editSchoolStage}
                            onChange={(e) => setEditSchoolStage(e.target.value as SchoolStage)}
                            className="px-1.5 py-1 bg-white border border-slate-200 rounded font-bold"
                          >
                            {Object.entries(STAGE_MAP).map(([key, val]) => (
                              <option key={key} value={key}>{val}</option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3 text-center">
                          <input
                            type="text"
                            value={editSchoolPassword}
                            onChange={(e) => setEditSchoolPassword(e.target.value)}
                            className="w-24 px-2 py-1 bg-white border border-slate-200 rounded text-center font-mono font-bold text-amber-700"
                          />
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => handleSaveSchoolInline(s.id)}
                              className="p-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded border border-emerald-200 cursor-pointer"
                            >
                              <Check size={12} />
                            </button>
                            <button
                              onClick={() => setEditingSchoolId(null)}
                              className="p-1 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded border border-slate-200 cursor-pointer"
                            >
                              <X size={12} />
                            </button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="p-3 font-bold text-slate-800">{s.name}</td>
                        <td className="p-3 text-center">
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                            {getStageLabel(s.stage)}
                          </span>
                        </td>
                        <td className="p-3 text-center font-mono text-amber-700 font-extrabold bg-amber-50/30">
                          {s.password || '123456'}
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => startEditingSchool(s)}
                              className="p-1 bg-slate-50 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 rounded border border-slate-200 cursor-pointer"
                              title="تعديل الحساب والرمز السري"
                            >
                              <Edit size={12} />
                            </button>
                            <button
                              onClick={() => {
                                if (confirm(`هل أنت متأكد من حذف المدرسة (${s.name})؟`)) {
                                  onDeleteSchool(s.id);
                                  showToast('تم حذف المدرسة بنجاح!');
                                }
                              }}
                              className="p-1 bg-red-50 hover:bg-red-100 text-red-500 rounded border border-red-100 cursor-pointer"
                              title="حذف المدرسة"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeSection === 'subjects' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h3 className="font-extrabold text-slate-800 text-sm">مقررات وأنصبة الحصص لكل فصل</h3>
            <select
              value={selectedStage}
              onChange={(e) => setSelectedStage(e.target.value as SchoolStage)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-bold outline-none"
            >
              {Object.entries(STAGE_MAP).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>

          <form onSubmit={handleAddSubject} className="flex flex-wrap gap-2">
            <input
              type="text"
              placeholder="اسم المادة الجديدة..."
              value={newSubName}
              onChange={(e) => setNewSubName(e.target.value)}
              className="flex-1 min-w-[200px] px-3 py-2 border border-slate-200 rounded-lg outline-none"
            />
            <input
              type="number"
              min={1}
              value={newSubQuota}
              onChange={(e) => setNewSubQuota(Number(e.target.value))}
              className="w-28 px-3 py-2 border border-slate-200 rounded-lg font-mono text-center outline-none"
              placeholder="الحصص"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#003366] text-white font-bold rounded-lg flex items-center gap-1 cursor-pointer"
            >
              <Plus size={14} />
              <span>إضافة مادة</span>
            </button>
          </form>

          <table className="w-full text-right divide-y divide-slate-100">
            <thead className="bg-slate-50 text-slate-600 font-bold">
              <tr>
                <th className="p-3">المادة</th>
                <th className="p-3 text-center">عدد الحصص للفصل</th>
                <th className="p-3 text-center">حذف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(stageSubjects[selectedStage] || []).map((sub, idx) => (
                <tr key={idx}>
                  <td className="p-3 font-bold text-slate-800">{sub.name}</td>
                  <td className="p-3 text-center font-mono">{sub.quotaPerClass}</td>
                  <td className="p-3 text-center">
                    <button
                      onClick={() => handleDeleteSubject(idx)}
                      className="p-1 bg-red-50 text-red-600 rounded border border-red-100 cursor-pointer"
                    >
                      <Trash2 size={12} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeSection === 'admin_security' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-5 text-xs">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <ShieldCheck size={20} className="text-[#003366]" />
            <div>
              <h3 className="font-extrabold text-slate-800 text-base">تأمين حماية لوحة إدارة أبو حماد</h3>
              <p className="text-[10px] text-slate-500">تحصين وحماية قاعدة البيانات المركزية للإدارة برقم سري معتمد</p>
            </div>
          </div>

          <p className="text-slate-600 leading-relaxed">
            منعاً لتسرب القرارات وحركة التنسيق وسد العجز، يجب حظر الدخول للوحة الإدارة التعليمية إلا لمن يمتلك الرقم السري للإدارة العامة.
          </p>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between max-w-md">
            <span className="font-bold text-slate-600">كلمة المرور الحالية للإدارة:</span>
            <span className="font-mono font-black text-rose-700 tracking-wider bg-white px-3 py-1 border border-slate-200 rounded-lg">
              {adminPassword}
            </span>
          </div>

          <form onSubmit={handleUpdateAdminPass} className="max-w-md space-y-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">كلمة المرور الجديدة</label>
              <input
                type="text"
                required
                value={newPasswordVal}
                onChange={(e) => setNewPasswordVal(e.target.value)}
                placeholder="أدخل كلمة المرور الجديدة..."
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono outline-none focus:border-blue-500"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 bg-[#003366] hover:bg-blue-950 text-white font-bold rounded-xl flex items-center gap-2 cursor-pointer"
            >
              <KeyRound size={14} />
              <span>تعديل وتحديث كلمة مرور الإدارة</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
