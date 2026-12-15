import React, { useState } from 'react';
import {
  School,
  SchoolStage,
  StageSubjectConfig,
  DefaultQuotasConfig,
  SchoolPrivateCredential,
  STAGE_MAP,
  getStageLabel,
} from '../types';
import {
  Settings,
  ShieldCheck,
  Edit,
  Check,
  X,
  Trash2,
  Plus,
  KeyRound,
  RefreshCw,
  Copy,
  Send,
  Search,
  Power,
  CheckCircle2,
} from 'lucide-react';

interface SettingsViewProps {
  schools: School[];
  stageSubjects: StageSubjectConfig;
  defaultQuotas?: DefaultQuotasConfig;
  schoolCredentials?: Record<string, SchoolPrivateCredential>;
  adminPasswordValue?: string;
  onUpdateStageSubjects: (next: StageSubjectConfig) => void;
  onUpdateDefaultQuotas?: (next: DefaultQuotasConfig) => void;
  onUpdateAdminPassword?: (newPass: string) => void;
  onAddSchool: (school: Omit<School, 'id' | 'createdAt'>) => void;
  onUpdateSchool: (id: string, school: Partial<School>) => void;
  onDeleteSchool: (id: string) => void;
}

export default function SettingsView({
  schools,
  stageSubjects,
  defaultQuotas = { primary: 20, preparatory: 18, secondary: 18 },
  schoolCredentials = {},
  adminPasswordValue,
  onUpdateStageSubjects,
  onUpdateDefaultQuotas,
  onUpdateAdminPassword,
  onAddSchool,
  onUpdateSchool,
  onDeleteSchool,
}: SettingsViewProps) {
  const [activeSection, setActiveSection] = useState<
    'schools_accounts' | 'subjects' | 'admin_security'
  >('schools_accounts');
  const [selectedStage, setSelectedStage] = useState<SchoolStage>('primary');
  const [newSubName, setNewSubName] = useState('');
  const [newSubQuota, setNewSubQuota] = useState(4);
  const [newSubTeacherQuota, setNewSubTeacherQuota] = useState(18);

  const [schoolSearch, setSchoolSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'code' | 'stage'>('name');

  const [editingSchoolId, setEditingSchoolId] = useState<string | null>(null);
  const [editSchoolName, setEditSchoolName] = useState('');
  const [editSchoolStage, setEditSchoolStage] = useState<SchoolStage>('primary');
  const [editSchoolPassword, setEditSchoolPassword] = useState('');
  const [editSchoolActive, setEditSchoolActive] = useState(true);

  const [showCreateAccount, setShowCreateAccount] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createCode, setCreateCode] = useState('');
  const [createStage, setCreateStage] = useState<SchoolStage>('primary');
  const [createType, setCreateType] = useState<'بنين' | 'بنات' | 'مشترك'>('مشترك');
  const [createClasses, setCreateClasses] = useState(12);
  const [createPassword, setCreatePassword] = useState('');

  const [shareModalSchool, setShareModalSchool] = useState<School | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [localAdminPassword, setLocalAdminPassword] = useState(
    () => localStorage.getItem('tansik_admin_password') || 'admin123'
  );
  const currentAdminPassword = adminPasswordValue || localAdminPassword;
  const [newPasswordVal, setNewPasswordVal] = useState('');
  const [toast, setToast] = useState<string>('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const getEffectivePassword = (s: School) =>
    schoolCredentials[s.id]?.password || s.password || '123456';

  const getEffectiveActive = (s: School) =>
    schoolCredentials[s.id]?.isActive ?? (s.isActive !== false);

  const filteredSchoolsList = schools
    .filter((s) => {
      const q = schoolSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        getStageLabel(s.stage).includes(q);
      const matchesStage = stageFilter === 'all' || s.stage === stageFilter;
      return matchesSearch && matchesStage;
    })
    .sort((a, b) => {
      if (sortBy === 'code') return a.code.localeCompare(b.code);
      if (sortBy === 'stage') return a.stage.localeCompare(b.stage);
      return a.name.localeCompare(b.name, 'ar');
    });

  const startEditingSchool = (s: School) => {
    setEditingSchoolId(s.id);
    setEditSchoolName(s.name);
    setEditSchoolStage(s.stage);
    setEditSchoolPassword(getEffectivePassword(s));
    setEditSchoolActive(getEffectiveActive(s));
  };

  const handleSaveSchoolInline = (id: string) => {
    onUpdateSchool(id, {
      name: editSchoolName.trim(),
      stage: editSchoolStage,
      password: editSchoolPassword.trim() || '123456',
      isActive: editSchoolActive,
    });
    setEditingSchoolId(null);
    showToast('تم تحديث بيانات دخول المدرسة ومزامنتها فوراً!');
  };

  const handleRegeneratePassword = (s: School) => {
    const generated = Math.floor(100000 + Math.random() * 900000).toString();
    onUpdateSchool(s.id, { password: generated, isActive: true });
    showToast(`تم إعادة تعيين كلمة مرور "${s.name}" إلى: ${generated}`);
  };

  const handleToggleActive = (s: School) => {
    const nextActive = !getEffectiveActive(s);
    onUpdateSchool(s.id, { isActive: nextActive });
    showToast(
      nextActive
        ? `تم تفعيل حساب مدرسة "${s.name}".`
        : `تم إيقاف حساب مدرسة "${s.name}" مؤقتاً.`
    );
  };

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!createName.trim()) return;
    const generatedPass =
      createPassword.trim() || Math.floor(100000 + Math.random() * 900000).toString();
    const generatedCode =
      createCode.trim() || Math.floor(100000 + Math.random() * 900000).toString();

    onAddSchool({
      name: createName.trim(),
      code: generatedCode,
      stage: createStage,
      type: createType,
      classesCount: Number(createClasses) || 12,
      classesPerGrade: {},
      academicYear: '2025/2026',
      password: generatedPass,
      isActive: true,
    });

    setShowCreateAccount(false);
    setCreateName('');
    setCreateCode('');
    setCreatePassword('');
    showToast(`تم إنشاء حساب المدرسة وكلمة المرور (${generatedPass}) ومزامنتها بنجاح!`);
  };

  const buildInvitationText = (s: School) => {
    const pwd = getEffectivePassword(s);
    const url = typeof window !== 'undefined' ? window.location.origin : '';
    return [
      `منصة تنسيق أبو حماد التعليمية`,
      `المدرسة: ${s.name}`,
      `كود المدرسة: ${s.code}`,
      `الرقم السري للدخول: ${pwd}`,
      `رابط الدخول الموحد: ${url}`,
      `اختر "بوابة مدير المدرسة" ثم ابحث عن اسم المدرسة وأدخل الرقم السري.`,
    ].join('\n');
  };

  const handleCopyCredentials = async (s: School) => {
    const text = buildInvitationText(s);
    try {
      await navigator.clipboard.writeText(text);
      showToast(`تم نسخ بيانات دخول "${s.name}" لإرسالها للمدير.`);
    } catch {
      setShareModalSchool(s);
    }
  };

  const handleUpdateAdminPass = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newPasswordVal.trim();
    if (!cleaned) return;
    localStorage.setItem('tansik_admin_password', cleaned);
    setLocalAdminPassword(cleaned);
    if (onUpdateAdminPassword) {
      onUpdateAdminPassword(cleaned);
    }
    setNewPasswordVal('');
    showToast('تم تحديث كلمة مرور الإدارة العامة وحفظها سحابياً بنجاح!');
  };

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubName.trim()) return;
    const currentList = stageSubjects[selectedStage] || [];
    onUpdateStageSubjects({
      ...stageSubjects,
      [selectedStage]: [
        ...currentList,
        {
          name: newSubName.trim(),
          quotaPerClass: Number(newSubQuota) || 2,
          teacherLegalQuota: Number(newSubTeacherQuota) || 18,
        },
      ],
    });
    setNewSubName('');
    showToast('تمت إضافة المادة الدراسية ومزامنتها مع المدارس فوراً');
  };

  const handleDeleteSubject = (idx: number) => {
    const currentList = [...(stageSubjects[selectedStage] || [])];
    currentList.splice(idx, 1);
    onUpdateStageSubjects({
      ...stageSubjects,
      [selectedStage]: currentList,
    });
    showToast('تم حذف المادة ومزامنة التحديث');
  };

  const handleUpdateSubjectQuota = (
    idx: number,
    field: 'quotaPerClass' | 'teacherLegalQuota',
    value: number
  ) => {
    const currentList = [...(stageSubjects[selectedStage] || [])];
    if (!currentList[idx]) return;
    currentList[idx] = { ...currentList[idx], [field]: Math.max(0, Number(value) || 0) };
    onUpdateStageSubjects({
      ...stageSubjects,
      [selectedStage]: currentList,
    });
  };

  const stageLegalQuotaValue =
    defaultQuotas[selectedStage] ??
    (selectedStage === 'primary' || selectedStage === 'languages' ? 20 : 18);

  const handleStageQuotaChange = (val: number) => {
    const nextVal = Math.max(1, Number(val) || 18);
    if (selectedStage === 'primary' || selectedStage === 'preparatory' || selectedStage === 'secondary') {
      localStorage.setItem(`default_quota_${selectedStage}`, String(nextVal));
    }
    if (onUpdateDefaultQuotas) {
      onUpdateDefaultQuotas({
        ...defaultQuotas,
        [selectedStage]: nextVal,
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
            <Settings size={20} className="text-[#003366]" />
            <span>إعدادات المنصة والأمان وإدارة كلمات المرور</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            تخصيص أنصبة ومواد المراحل وإدارة حسابات المدارس وتبادلها لحظياً مع منع تعديل المدرسة لبيانات الإدارة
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
            إدارة حسابات وكلمات مرور المدارس
          </button>
          <button
            onClick={() => setActiveSection('subjects')}
            className={`px-3 py-1.5 rounded-lg cursor-pointer ${
              activeSection === 'subjects'
                ? 'bg-white text-[#003366] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            المواد والأنصبة والمراحل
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
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      {activeSection === 'schools_accounts' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="border-b border-slate-100 pb-3 flex flex-wrap justify-between items-center gap-3">
            <div>
              <h3 className="font-extrabold text-slate-800 text-sm">
                حسابات ورموز مرور المدارس المسجلة ({filteredSchoolsList.length})
              </h3>
              <p className="text-[10px] text-slate-500">
                إنشاء حسابات المدارس، تحديد أو إعادة تعيين كلمات المرور، إيقاف/تفعيل الدخول، ونسخ بيانات الاعتماد لإرسالها للمديرين
              </p>
            </div>
            <button
              onClick={() => {
                setCreateCode(Math.floor(100000 + Math.random() * 900000).toString());
                setCreatePassword(Math.floor(100000 + Math.random() * 900000).toString());
                setShowCreateAccount(!showCreateAccount);
              }}
              className="px-4 py-2 bg-[#003366] hover:bg-blue-950 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={14} />
              <span>إنشاء حساب مدرسة جديد</span>
            </button>
          </div>

          {showCreateAccount && (
            <form
              onSubmit={handleCreateAccount}
              className="bg-slate-50 border border-slate-200 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-6 gap-3 text-xs items-end"
            >
              <div className="md:col-span-2">
                <label className="block font-bold text-slate-600 mb-1">اسم المدرسة *</label>
                <input
                  type="text"
                  required
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="مثال: مدرسة النهضة الابتدائية"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">كود المدرسة</label>
                <input
                  type="text"
                  value={createCode}
                  onChange={(e) => setCreateCode(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-mono outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">المرحلة</label>
                <select
                  value={createStage}
                  onChange={(e) => setCreateStage(e.target.value as SchoolStage)}
                  className="w-full px-2 py-2 bg-white border border-slate-200 rounded-lg font-bold outline-none"
                >
                  {Object.entries(STAGE_MAP).map(([key, val]) => (
                    <option key={key} value={key}>
                      {val}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">كلمة المرور *</label>
                <input
                  type="text"
                  required
                  value={createPassword}
                  onChange={(e) => setCreatePassword(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-mono font-bold text-amber-800 outline-none"
                />
              </div>
              <div className="flex gap-1.5">
                <button
                  type="submit"
                  className="flex-1 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg cursor-pointer"
                >
                  إنشاء وتفعيل
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateAccount(false)}
                  className="px-2.5 py-2 bg-slate-200 text-slate-700 font-bold rounded-lg cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="relative">
              <Search size={14} className="absolute right-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="ابحث باسم المدرسة أو الكود..."
                value={schoolSearch}
                onChange={(e) => setSchoolSearch(e.target.value)}
                className="w-full pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
              />
            </div>
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-bold outline-none"
            >
              <option value="all">كل المراحل التعليمية</option>
              {Object.entries(STAGE_MAP).map(([key, val]) => (
                <option key={key} value={key}>
                  {val}
                </option>
              ))}
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'name' | 'code' | 'stage')}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-bold outline-none"
            >
              <option value="name">فرز حسب: اسم المدرسة</option>
              <option value="code">فرز حسب: كود المدرسة</option>
              <option value="stage">فرز حسب: المرحلة</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-100">
                <tr>
                  <th className="p-3">اسم المدرسة بالمنظومة</th>
                  <th className="p-3 text-center">الكود</th>
                  <th className="p-3 text-center">المرحلة</th>
                  <th className="p-3 text-center">حالة الحساب</th>
                  <th className="p-3 text-center">الرقم السري للولوج</th>
                  <th className="p-3 text-center">إدارة كلمة المرور والإرسال</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSchoolsList.map((s) => {
                  const active = getEffectiveActive(s);
                  const pwd = getEffectivePassword(s);
                  return (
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
                          <td className="p-3 text-center font-mono text-slate-500">{s.code}</td>
                          <td className="p-3 text-center">
                            <select
                              value={editSchoolStage}
                              onChange={(e) => setEditSchoolStage(e.target.value as SchoolStage)}
                              className="px-1.5 py-1 bg-white border border-slate-200 rounded font-bold"
                            >
                              {Object.entries(STAGE_MAP).map(([key, val]) => (
                                <option key={key} value={key}>
                                  {val}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-3 text-center">
                            <label className="inline-flex items-center gap-1 font-bold cursor-pointer">
                              <input
                                type="checkbox"
                                checked={editSchoolActive}
                                onChange={(e) => setEditSchoolActive(e.target.checked)}
                              />
                              <span>{editSchoolActive ? 'مفعل' : 'موقوف'}</span>
                            </label>
                          </td>
                          <td className="p-3 text-center">
                            <input
                              type="text"
                              value={editSchoolPassword}
                              onChange={(e) => setEditSchoolPassword(e.target.value)}
                              className="w-28 px-2 py-1 bg-white border border-slate-200 rounded text-center font-mono font-bold text-amber-700"
                            />
                          </td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => handleSaveSchoolInline(s.id)}
                                className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded border border-emerald-200 cursor-pointer"
                                title="حفظ"
                              >
                                <Check size={13} />
                              </button>
                              <button
                                onClick={() => setEditingSchoolId(null)}
                                className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded border border-slate-200 cursor-pointer"
                                title="إلغاء"
                              >
                                <X size={13} />
                              </button>
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="p-3 font-bold text-slate-800">{s.name}</td>
                          <td className="p-3 text-center font-mono text-slate-500">{s.code}</td>
                          <td className="p-3 text-center">
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                              {getStageLabel(s.stage)}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                active
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-red-50 text-red-700 border border-red-200'
                              }`}
                            >
                              {active ? 'مفعل' : 'موقوف'}
                            </span>
                          </td>
                          <td className="p-3 text-center font-mono text-amber-700 font-extrabold bg-amber-50/30">
                            {pwd}
                          </td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1.5 flex-wrap">
                              <button
                                onClick={() => startEditingSchool(s)}
                                className="p-1.5 bg-slate-50 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 rounded border border-slate-200 cursor-pointer"
                                title="تعديل الحساب وكلمة المرور"
                              >
                                <Edit size={12} />
                              </button>
                              <button
                                onClick={() => handleRegeneratePassword(s)}
                                className="p-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded border border-amber-200 cursor-pointer"
                                title="إعادة تعيين كلمة مرور جديدة تلقائياً"
                              >
                                <RefreshCw size={12} />
                              </button>
                              <button
                                onClick={() => handleCopyCredentials(s)}
                                className="p-1.5 bg-blue-50 hover:bg-blue-100 text-[#003366] rounded border border-blue-200 cursor-pointer"
                                title="نسخ بيانات الدخول"
                              >
                                <Copy size={12} />
                              </button>
                              <button
                                onClick={() => setShareModalSchool(s)}
                                className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded border border-emerald-200 cursor-pointer"
                                title="عرض وإرسال بيانات الدخول للمدير"
                              >
                                <Send size={12} />
                              </button>
                              <button
                                onClick={() => handleToggleActive(s)}
                                className={`p-1.5 rounded border cursor-pointer ${
                                  active
                                    ? 'bg-slate-50 hover:bg-amber-50 text-slate-600 border-slate-200'
                                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                                }`}
                                title={active ? 'إيقاف الحساب مؤقتاً' : 'تفعيل الحساب'}
                              >
                                <Power size={12} />
                              </button>
                              {confirmDeleteId === s.id ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => {
                                      onDeleteSchool(s.id);
                                      setConfirmDeleteId(null);
                                      showToast('تم حذف المدرسة بنجاح!');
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
                                  className="p-1.5 bg-red-50 hover:bg-red-100 text-red-500 rounded border border-red-100 cursor-pointer"
                                  title="حذف المدرسة"
                                >
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeSection === 'subjects' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-extrabold text-slate-800 text-sm">
                مقررات وأنصبة الحصص لكل فصل (متزامنة تلقائياً مع المدارس)
              </h3>
              <p className="text-[10px] text-slate-500 mt-0.5">
                أي تعديل هنا يظهر فوراً بصفحات المدارس ويُعاد احتساب العجز والزيادة بناءً عليه
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={selectedStage}
                onChange={(e) => setSelectedStage(e.target.value as SchoolStage)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-bold outline-none"
              >
                {Object.entries(STAGE_MAP).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
                <span className="font-bold text-slate-600">النصاب القانوني للمرحلة:</span>
                <input
                  type="number"
                  min={1}
                  max={40}
                  value={stageLegalQuotaValue}
                  onChange={(e) => handleStageQuotaChange(Number(e.target.value))}
                  className="w-16 px-1.5 py-0.5 bg-white border border-slate-200 rounded text-center font-mono font-bold text-[#003366]"
                />
              </div>
            </div>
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
              className="w-32 px-3 py-2 border border-slate-200 rounded-lg font-mono text-center outline-none"
              placeholder="حصص الفصل"
              title="عدد الحصص لكل فصل"
            />
            <input
              type="number"
              min={1}
              value={newSubTeacherQuota}
              onChange={(e) => setNewSubTeacherQuota(Number(e.target.value))}
              className="w-32 px-3 py-2 border border-slate-200 rounded-lg font-mono text-center outline-none"
              placeholder="نصاب المعلم"
              title="النصاب القانوني للمعلم"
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
                <th className="p-3 text-center">النصاب القانوني للمعلم</th>
                <th className="p-3 text-center">حذف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(stageSubjects[selectedStage] || []).map((sub, idx) => (
                <tr key={idx}>
                  <td className="p-3 font-bold text-slate-800">{sub.name}</td>
                  <td className="p-3 text-center">
                    <input
                      type="number"
                      min={0}
                      value={sub.quotaPerClass}
                      onChange={(e) =>
                        handleUpdateSubjectQuota(idx, 'quotaPerClass', Number(e.target.value))
                      }
                      className="w-20 px-2 py-1 border border-slate-200 rounded text-center font-mono"
                    />
                  </td>
                  <td className="p-3 text-center">
                    <input
                      type="number"
                      min={1}
                      value={sub.teacherLegalQuota || stageLegalQuotaValue}
                      onChange={(e) =>
                        handleUpdateSubjectQuota(idx, 'teacherLegalQuota', Number(e.target.value))
                      }
                      className="w-20 px-2 py-1 border border-slate-200 rounded text-center font-mono"
                    />
                  </td>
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
              <h3 className="font-extrabold text-slate-800 text-base">
                تأمين حماية لوحة إدارة أبو حماد
              </h3>
              <p className="text-[10px] text-slate-500">
                تحصين وحماية قاعدة البيانات المركزية للإدارة برقم سري معتمد ومتزامن سحابياً
              </p>
            </div>
          </div>

          <p className="text-slate-600 leading-relaxed">
            منعاً لتسرب القرارات وحركة التنسيق وسد العجز، يتم التحقق من حساب مدير التنسيق والرقم السري المعتمد على الخادم عند كل دخول.
          </p>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between max-w-md">
            <span className="font-bold text-slate-600">كلمة المرور الحالية للإدارة:</span>
            <span className="font-mono font-black text-rose-700 tracking-wider bg-white px-3 py-1 border border-slate-200 rounded-lg">
              {currentAdminPassword}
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

      {shareModalSchool && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full overflow-hidden text-xs">
            <div className="p-4 bg-[#003366] text-white flex items-center justify-between">
              <h4 className="font-extrabold">إرسال بيانات الدخول لمدير المدرسة</h4>
              <button
                onClick={() => setShareModalSchool(null)}
                className="text-white/80 hover:text-white font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5 font-semibold text-slate-700 whitespace-pre-line">
                {buildInvitationText(shareModalSchool)}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShareModalSchool(null)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-lg cursor-pointer"
                >
                  إغلاق
                </button>
                <button
                  onClick={() => {
                    handleCopyCredentials(shareModalSchool);
                    setShareModalSchool(null);
                  }}
                  className="px-4 py-2 bg-[#003366] text-white font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy size={13} />
                  <span>نسخ الرسالة كاملة</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
