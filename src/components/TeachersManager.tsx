import React, { useState } from 'react';
import {
  Teacher,
  School,
  SchoolStaffMember,
  StaffRoleType,
  DefaultQuotasConfig,
  STAGE_MAP,
  getCoreStage,
  getStageLabel,
} from '../types';
import {
  exportElementToPDF,
  triggerPrintWithOrientation,
  PrintOrientation,
} from '../utils/pdfHelper';
import { 
  Plus, Edit2, Trash2, Search, AlertCircle, Sparkles, 
  Building2, BookOpen, ShieldCheck, UserCheck, Briefcase, 
  Users, Layers, Landmark, Printer, Download
} from 'lucide-react';
import { motion } from 'motion/react';

interface TeachersManagerProps {
  teachers: Teacher[];
  schools: School[];
  schoolStaff?: SchoolStaffMember[];
  defaultQuotas?: DefaultQuotasConfig;
  onAddTeacher: (teacher: Omit<Teacher, 'id' | 'updatedAt'>) => void;
  onUpdateTeacher: (id: string, teacher: Partial<Teacher>) => void;
  onDeleteTeacher: (id: string) => void;
  onClearAllTeachers: () => void;
}

type GroupMode = 'overview' | 'by_school' | 'by_role' | 'by_subject' | 'all_workers';

export default function TeachersManager({
  teachers,
  schools,
  schoolStaff = [],
  defaultQuotas,
  onAddTeacher,
  onUpdateTeacher,
  onDeleteTeacher,
  onClearAllTeachers
}: TeachersManagerProps) {
  const [viewMode, setViewMode] = useState<GroupMode>('overview');
  const [search, setSearch] = useState<string>('');
  const [selectedStage, setSelectedStage] = useState<string>('all');
  const [selectedSchool, setSelectedSchool] = useState<string>('all');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'school' | 'role' | 'code'>('name');
  const [printOrientation, setPrintOrientation] = useState<PrintOrientation>('landscape');
  const [activeRoleTab, setActiveRoleTab] = useState<StaffRoleType>('معلم');
  const [expandedSchools, setExpandedSchools] = useState<Record<string, boolean>>({});
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [teacherToDelete, setTeacherToDelete] = useState<Teacher | null>(null);
  const [confirmClearTeachers, setConfirmClearTeachers] = useState<boolean>(false);

  const [name, setName] = useState<string>('');
  const [nationalId, setNationalId] = useState<string>('');
  const [code, setCode] = useState<string>('');
  const [subject, setSubject] = useState<string>('');
  const [schoolId, setSchoolId] = useState<string>('');
  const [jobDegree, setJobDegree] = useState<string>('معلم');
  const [legalQuota, setLegalQuota] = useState<number>(20);
  const [actualHours, setActualHours] = useState<number>(20);
  const [status, setStatus] = useState<'أصلي' | 'منتدب كلي' | 'منتدب جزئي'>('أصلي');
  const [targetSchoolName, setTargetSchoolName] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  const totalTeachers = teachers.length;
  const totalSpecialists = schoolStaff.filter(s => s.roleType === 'اخصائي').length;
  const totalSupervisors = schoolStaff.filter(s => s.roleType === 'مشرف نشاط' || (s.roleType === 'مشرف نشاط وإداري' && s.jobTitle.includes('مشرف'))).length;
  const totalAdmins = schoolStaff.filter(s => s.roleType === 'إداري' || (s.roleType === 'مشرف نشاط وإداري' && !s.jobTitle.includes('مشرف'))).length;
  const totalWorkers = schoolStaff.filter(s => s.roleType === 'عامل').length;
  const totalWorkforce = totalTeachers + schoolStaff.length;

  const handleOpenAdd = () => {
    setEditingId(null);
    setName('');
    setNationalId('');
    setCode('');
    setSubject('');
    const firstSchool = schools[0];
    const initialSchoolId = firstSchool?.id || '';
    setSchoolId(initialSchoolId);
    setJobDegree('معلم');
    
    let defaultQuota = 20;
    if (firstSchool) {
      const firstSchoolStageStr = firstSchool.stage as string;
      const core = getCoreStage(firstSchool.stage);
      defaultQuota = Number(
        defaultQuotas?.[firstSchoolStageStr] ??
          defaultQuotas?.[core] ??
          localStorage.getItem(`default_quota_${firstSchoolStageStr}`) ??
          (core === 'primary' ? 20 : 18)
      );
    }
    setLegalQuota(defaultQuota);
    setActualHours(defaultQuota);
    setStatus('أصلي');
    setTargetSchoolName('');
    setFormError('');
    setIsFormOpen(true);
  };

  const handleSchoolChange = (schId: string) => {
    setSchoolId(schId);
    if (!editingId) {
      const sch = schools.find(s => s.id === schId);
      if (sch) {
        const schStageStr = sch.stage as string;
        const core = getCoreStage(sch.stage);
        const defaultQuota = Number(
          defaultQuotas?.[schStageStr] ??
            defaultQuotas?.[core] ??
            localStorage.getItem(`default_quota_${schStageStr}`) ??
            (core === 'primary' ? 20 : 18)
        );
        setLegalQuota(defaultQuota);
        setActualHours(defaultQuota);
      }
    }
  };

  const handleOpenEdit = (t: Teacher) => {
    setEditingId(t.id);
    setName(t.name);
    setNationalId(t.nationalId);
    setCode(t.code);
    setSubject(t.subject);
    setSchoolId(t.schoolId);
    setJobDegree(t.jobDegree);
    setLegalQuota(t.legalQuota);
    setActualHours(t.actualHours);
    setStatus(t.status);
    setTargetSchoolName(t.targetSchoolName || '');
    setFormError('');
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !subject || !schoolId || !code) {
      setFormError('يرجى ملء جميع الحقول الإلزامية مميزة بـ (*)');
      return;
    }

    const selectedSch = schools.find(s => s.id === schoolId);
    if (!selectedSch) {
      setFormError('يرجى اختيار مدرسة صالحة للمعلم. إذا لم يكن هناك مدارس، يرجى إضافتها أولاً في تبويب إدارة المدارس.');
      return;
    }

    const teacherData = {
      name,
      nationalId,
      code,
      subject,
      schoolId,
      schoolName: selectedSch.name,
      jobDegree,
      legalQuota: Number(legalQuota),
      actualHours: Number(actualHours),
      status,
      targetSchoolName: status !== 'أصلي' ? targetSchoolName : undefined
    };

    if (editingId) {
      onUpdateTeacher(editingId, teacherData);
    } else {
      if (code && teachers.some(t => t.code === code)) {
        setFormError('كود المعلم هذا مسجل بالفعل لمعلم آخر!');
        return;
      }
      onAddTeacher(teacherData);
    }

    setIsFormOpen(false);
  };

  const toggleSchoolExpanded = (schId: string) => {
    setExpandedSchools(prev => ({
      ...prev,
      [schId]: !prev[schId]
    }));
  };

  const getFilteredAllEmployees = () => {
    const combined: Array<{
      type: 'معلم' | 'موظف';
      id: string;
      name: string;
      nationalId: string;
      code: string;
      schoolName: string;
      schoolId: string;
      role: string;
      phone?: string;
      address?: string;
      qualification?: string;
      birthDate?: string;
      details: string;
      statusInfo?: string;
    }> = [
      ...teachers.map(t => ({
        type: 'معلم' as const,
        id: t.id,
        name: t.name,
        nationalId: t.nationalId,
        code: t.code,
        schoolName: t.schoolName,
        schoolId: t.schoolId,
        role: 'معلم',
        phone: t.phone,
        address: t.address,
        qualification: t.qualification,
        birthDate: t.birthDate,
        details: t.subject,
        statusInfo: t.status === 'أصلي' ? 'أصلي بالمدرسة' : `منتدب إلى ${t.targetSchoolName || 'مدرسة أخرى'}`
      })),
      ...schoolStaff.map(s => {
        let roleLabel: string = s.roleType;
        if (s.roleType === 'مشرف نشاط وإداري') {
          roleLabel = s.jobTitle.includes('مشرف') ? 'مشرف نشاط' : 'إداري';
        }
        return {
          type: 'موظف' as const,
          id: s.id,
          name: s.name,
          nationalId: s.nationalId,
          code: s.code,
          schoolName: s.schoolName,
          schoolId: s.schoolId,
          role: roleLabel,
          phone: s.phone,
          address: s.address,
          qualification: s.qualification,
          birthDate: s.birthDate,
          details: s.jobTitle,
          statusInfo: 'أصلي بالمبنى'
        };
      })
    ];

    return combined.filter(emp => {
      const matchesSearch =
        emp.name.toLowerCase().includes(search.toLowerCase()) ||
        emp.code.includes(search) ||
        emp.nationalId.includes(search) ||
        emp.details.toLowerCase().includes(search.toLowerCase()) ||
        emp.schoolName.toLowerCase().includes(search.toLowerCase()) ||
        emp.role.toLowerCase().includes(search.toLowerCase());

      const matchesSchool = selectedSchool === 'all' || emp.schoolId === selectedSchool;

      let matchesRole = true;
      if (selectedRoleFilter !== 'all') {
        if (selectedRoleFilter === 'معلم') matchesRole = emp.type === 'معلم';
        else matchesRole = emp.role === selectedRoleFilter;
      }

      const schoolObj = schools.find(s => s.id === emp.schoolId);
      const matchesStage =
        selectedStage === 'all' ||
        (schoolObj && (schoolObj.stage === selectedStage || getCoreStage(schoolObj.stage) === selectedStage));

      return matchesSearch && matchesSchool && matchesRole && matchesStage;
    }).sort((a, b) => {
      if (sortBy === 'school') return a.schoolName.localeCompare(b.schoolName, 'ar');
      if (sortBy === 'role') return a.role.localeCompare(b.role, 'ar');
      if (sortBy === 'code') return a.code.localeCompare(b.code);
      return a.name.localeCompare(b.name, 'ar');
    });
  };

  const filteredAllEmployees = getFilteredAllEmployees();

  const getSubjectGrouping = () => {
    const q = search.trim().toLowerCase();
    const map: Record<string, Teacher[]> = {};
    teachers.forEach(t => {
      const sub = t.subject.trim() || 'غير محدد';
      if (
        q &&
        !sub.toLowerCase().includes(q) &&
        !t.name.toLowerCase().includes(q) &&
        !t.schoolName.toLowerCase().includes(q)
      ) {
        return;
      }
      if (!map[sub]) map[sub] = [];
      map[sub].push(t);
    });
    return Object.entries(map).sort((a, b) => b[1].length - a[1].length);
  };

  return (
    <div className="space-y-6" id="teachers-report-portal">
      <div className="bg-gradient-to-r from-[#003366] to-[#002244] rounded-2xl p-6 text-white shadow-md flex flex-col md:flex-row items-center justify-between gap-4 print:hidden">
        <div>
          <span className="bg-amber-400/20 text-amber-300 text-[10px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider mb-2 inline-block">تقرير المديرية الإحصائي الشامل</span>
          <h2 className="font-extrabold text-xl flex items-center gap-2">
            <Users className="text-amber-400" size={24} />
            <span>تقرير وعموم العاملين بمدارس الإدارة</span>
          </h2>
          <p className="text-slate-300 text-xs mt-1">
            إحصائيات، كشوف، وجداول تخصصية ذكية لجميع المعلمين والكوادر الإدارية والفنية المسجلة بالكامل
          </p>
        </div>

        <div className="flex flex-wrap gap-2 w-full md:w-auto justify-end">
          <button
            type="button"
            onClick={() => exportElementToPDF('teachers-report-portal', 'تقرير_العاملين_أبو_حماد', printOrientation)}
            className="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Download size={14} />
            PDF
          </button>
          <button
            type="button"
            onClick={() => triggerPrintWithOrientation(printOrientation)}
            className="px-3.5 py-2.5 bg-white/15 hover:bg-white/25 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Printer size={14} />
            طباعة
          </button>
          <button
            onClick={handleOpenAdd}
            className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
            id="add-teacher-btn"
          >
            <Plus size={14} className="stroke-[3]" />
            إضافة معلم بالإدارة
          </button>
          <button
            onClick={() => setConfirmClearTeachers(true)}
            className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg transition-all cursor-pointer"
            id="clear-all-teachers-btn"
          >
            تهيئة قاعدة المعلمين
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl p-2 border border-slate-100 shadow-sm flex flex-wrap gap-1.5 text-xs font-bold">
        <button
          onClick={() => setViewMode('overview')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all cursor-pointer ${
            viewMode === 'overview' ? 'bg-[#003366] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Layers size={14} />
          الملخص الإحصائي العام
        </button>
        <button
          onClick={() => setViewMode('by_school')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all cursor-pointer ${
            viewMode === 'by_school' ? 'bg-[#003366] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Building2 size={14} />
          تجميع حسب المدارس
        </button>
        <button
          onClick={() => setViewMode('by_role')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all cursor-pointer ${
            viewMode === 'by_role' ? 'bg-[#003366] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Briefcase size={14} />
          تجميع حسب الوظائف والكادر
        </button>
        <button
          onClick={() => setViewMode('by_subject')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all cursor-pointer ${
            viewMode === 'by_subject' ? 'bg-[#003366] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <BookOpen size={14} />
          المعلمون حسب التخصص والمادة
        </button>
        <button
          onClick={() => setViewMode('all_workers')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all cursor-pointer ${
            viewMode === 'all_workers' ? 'bg-[#003366] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Search size={14} />
          الكشف العام والبحث المتقدم
        </button>
      </div>

      {viewMode === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 p-4 rounded-xl border border-blue-100 text-right">
              <span className="text-slate-500 font-bold block text-[10px]">إجمالي القوة العاملة بالإدارة</span>
              <strong className="text-2xl font-black font-mono text-[#003366] block mt-1">{totalWorkforce}</strong>
              <span className="text-[9px] text-slate-400 block mt-1">مدرساً وموظفاً وعاملاً</span>
            </div>

            <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 p-4 rounded-xl border border-emerald-100 text-right">
              <span className="text-slate-500 font-bold block text-[10px]">كادر المعلمين والمدرسين</span>
              <strong className="text-2xl font-black font-mono text-emerald-700 block mt-1">{totalTeachers}</strong>
              <span className="text-[9px] text-emerald-600 font-semibold block mt-1">
                {((totalTeachers / Math.max(totalWorkforce, 1)) * 100).toFixed(0)}% من القوة الإجمالية
              </span>
            </div>

            <div className="bg-gradient-to-br from-purple-50 to-purple-100/50 p-4 rounded-xl border border-purple-100 text-right">
              <span className="text-slate-500 font-bold block text-[10px]">الإداريون وشؤون الطلاب</span>
              <strong className="text-2xl font-black font-mono text-purple-700 block mt-1">{totalAdmins}</strong>
              <span className="text-[9px] text-slate-400 block mt-1">كتبة وإداريي المباني</span>
            </div>

            <div className="bg-gradient-to-br from-amber-50 to-amber-100/50 p-4 rounded-xl border border-amber-100 text-right">
              <span className="text-slate-500 font-bold block text-[10px]">الأخصائيون والمكتبات</span>
              <strong className="text-2xl font-black font-mono text-amber-700 block mt-1">{totalSpecialists}</strong>
              <span className="text-[9px] text-slate-400 block mt-1">اجتماعي، نفسي، مكتبة</span>
            </div>

            <div className="bg-gradient-to-br from-teal-50 to-teal-100/50 p-4 rounded-xl border border-teal-100 text-right">
              <span className="text-slate-500 font-bold block text-[10px]">مشرفو الأنشطة والمجالات</span>
              <strong className="text-2xl font-black font-mono text-teal-700 block mt-1">{totalSupervisors}</strong>
              <span className="text-[9px] text-slate-400 block mt-1">أنشطة تربوية ورياضية</span>
            </div>

            <div className="bg-gradient-to-br from-rose-50 to-rose-100/50 p-4 rounded-xl border border-rose-100 text-right">
              <span className="text-slate-500 font-bold block text-[10px]">عمال الخدمات المعاونة</span>
              <strong className="text-2xl font-black font-mono text-rose-700 block mt-1">{totalWorkers}</strong>
              <span className="text-[9px] text-slate-400 block mt-1">خدمات ونظافة وحراسة</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
              <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-1.5 border-b border-slate-100 pb-3">
                <Layers size={16} className="text-blue-600" />
                توزيع القوى العاملة حسب المرحلة التعليمية
              </h3>

              <div className="space-y-4 text-xs">
                {['primary', 'preparatory', 'secondary'].map(stageKey => {
                  const stageSchools = schools.filter(s => getCoreStage(s.stage) === stageKey);
                  const schIds = stageSchools.map(s => s.id);
                  const stageTeachers = teachers.filter(t => schIds.includes(t.schoolId)).length;
                  const stageStaff = schoolStaff.filter(s => schIds.includes(s.schoolId)).length;
                  const totalStageWorkers = stageTeachers + stageStaff;
                  const percentage = ((totalStageWorkers / Math.max(totalWorkforce, 1)) * 100).toFixed(0);

                  return (
                    <div key={stageKey} className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs font-bold text-slate-700">
                        <span>المرحلة {stageKey === 'primary' ? 'الابتدائية' : stageKey === 'preparatory' ? 'الإعدادية' : 'الثانوية'}</span>
                        <span className="font-mono">{totalStageWorkers} عامل ({percentage}%)</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                        <div className="bg-[#003366] h-full rounded-full" style={{ width: `${percentage}%` }} />
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-400">
                        <span>المعلمين: {stageTeachers} مدرسة</span>
                        <span>شؤون الطلاب والخدمات: {stageStaff} موظفاً</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
              <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-1.5 border-b border-slate-100 pb-3">
                <Sparkles size={16} className="text-amber-500" />
                ملاحظات ومؤشرات إدارية هامة
              </h3>

              <div className="space-y-3 text-xs leading-relaxed text-slate-600">
                <div className="flex gap-3 bg-blue-50/40 p-3 rounded-xl border border-blue-50">
                  <ShieldCheck className="text-[#003366] shrink-0" size={16} />
                  <div>
                    <strong className="text-[#003366] block font-bold">اكتمال السجلات المعتمدة:</strong>
                    تم التحقق من تطابق الرقم القومي لـ {((teachers.filter(t => t.nationalId?.length === 14).length / Math.max(totalTeachers, 1)) * 100).toFixed(0)}% من سجلات معلمي الإدارة.
                  </div>
                </div>

                <div className="flex gap-3 bg-emerald-50/40 p-3 rounded-xl border border-emerald-50">
                  <UserCheck className="text-emerald-700 shrink-0" size={16} />
                  <div>
                    <strong className="text-emerald-700 block font-bold">حالة توزيع الانتدابات:</strong>
                    نسبة المنتدبين كلياً وجزئياً المسجلين هي {((teachers.filter(t => t.status !== 'أصلي').length / Math.max(totalTeachers, 1)) * 100).toFixed(1)}% لضمان تغطية العجز بين المدارس.
                  </div>
                </div>

                <div className="flex gap-3 bg-amber-50/40 p-3 rounded-xl border border-amber-50">
                  <Landmark className="text-amber-700 shrink-0" size={16} />
                  <div>
                    <strong className="text-amber-700 block font-bold">تكامل مدخلات الكادر الإداري:</strong>
                    يتيح لك الكشاف تفحص ومراجعة بيانات المؤهلات التعليمية والهواتف والعناوين المفصلة التي تسجلها المدارس يوماً بيوم.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {viewMode === 'by_school' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between print:hidden">
            <div className="relative flex-1 w-full">
              <Search size={14} className="absolute right-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="بحث باسم المدرسة أو الكود أو اسم معلم/موظف بداخلها..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-3 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  const expanded: Record<string, boolean> = {};
                  schools.forEach(s => { expanded[s.id] = true; });
                  setExpandedSchools(expanded);
                }}
                className="text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg"
              >
                توسيع جميع المدارس
              </button>
              <button
                onClick={() => setExpandedSchools({})}
                className="text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg"
              >
                طي جميع المدارس
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {schools
              .filter(school => {
                const q = search.trim().toLowerCase();
                if (!q) return true;
                const matchSch =
                  school.name.toLowerCase().includes(q) ||
                  school.code.toLowerCase().includes(q) ||
                  getStageLabel(school.stage).includes(q);
                const matchT = teachers.some(
                  t => t.schoolId === school.id && (t.name.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q))
                );
                const matchS = schoolStaff.some(
                  s => s.schoolId === school.id && (s.name.toLowerCase().includes(q) || s.jobTitle.toLowerCase().includes(q))
                );
                return matchSch || matchT || matchS;
              })
              .map(school => {
              const schoolTeachers = teachers.filter(t => t.schoolId === school.id);
              const schoolStaffMembers = schoolStaff.filter(s => s.schoolId === school.id);
              const schoolTotal = schoolTeachers.length + schoolStaffMembers.length;
              const isExpanded = !!expandedSchools[school.id];

              return (
                <div key={school.id} className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
                  <div 
                    onClick={() => toggleSchoolExpanded(school.id)}
                    className="p-4 bg-slate-50 hover:bg-slate-100/80 cursor-pointer flex items-center justify-between transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#003366] text-white flex items-center justify-center font-bold text-sm">
                        {schoolTotal}
                      </div>
                      <div>
                        <strong className="text-slate-800 text-sm font-bold block">{school.name}</strong>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          كود المدرسة: {school.code} • المرحلة: {getStageLabel(school.stage)} • إجمالي العاملين بالمبنى: {schoolTotal} كادر
                        </span>
                      </div>
                    </div>
                    <span className="text-slate-400 font-bold text-xs">{isExpanded ? '▲ طي' : '▼ توسيع للتفاصيل'}</span>
                  </div>

                  {isExpanded && (
                    <div className="p-5 border-t border-slate-100 space-y-6 bg-white">
                      <div className="space-y-2">
                        <h4 className="text-xs font-black text-[#003366] border-r-4 border-[#003366] pr-2.5">الهيئة التعليمية (المعلمون والأنصبة)</h4>
                        {schoolTeachers.length > 0 ? (
                          <div className="overflow-x-auto text-[11px]">
                            <table className="w-full text-right divide-y divide-slate-100">
                              <thead className="bg-slate-50 text-slate-600 font-bold">
                                <tr>
                                  <th className="p-2">الاسم</th>
                                  <th className="p-2">المادة والتخصص</th>
                                  <th className="p-2 text-center">كود المعلم</th>
                                  <th className="p-2 text-center">الدرجة الوظيفية</th>
                                  <th className="p-2 text-center">النصاب</th>
                                  <th className="p-2 text-center">الحصص الفعلية</th>
                                  <th className="p-2 text-center">الحالة</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {schoolTeachers.map(t => (
                                  <tr key={t.id} className="hover:bg-slate-50/50">
                                    <td className="p-2 font-bold text-slate-700">{t.name}</td>
                                    <td className="p-2 text-[#003366] font-semibold">{t.subject}</td>
                                    <td className="p-2 font-mono text-center">{t.code}</td>
                                    <td className="p-2 text-center">{t.jobDegree}</td>
                                    <td className="p-2 font-mono text-center">{t.legalQuota}</td>
                                    <td className="p-2 font-mono text-center">{t.actualHours}</td>
                                    <td className="p-2 text-center">
                                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                                        t.status === 'أصلي' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                                      }`}>
                                        {t.status}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className="text-[10px] text-slate-400 bg-slate-50 p-2.5 rounded-lg text-center">لا يوجد معلمون مسجلون في هذه المدرسة بعد</p>
                        )}
                      </div>

                      <div className="space-y-2 pt-2 border-t border-slate-50">
                        <h4 className="text-xs font-black text-purple-700 border-r-4 border-purple-700 pr-2.5">الكوادر الإدارية، الفنية، والخدمات المعاونة</h4>
                        {schoolStaffMembers.length > 0 ? (
                          <div className="overflow-x-auto text-[11px]">
                            <table className="w-full text-right divide-y divide-slate-100">
                              <thead className="bg-slate-50 text-slate-600 font-bold">
                                <tr>
                                  <th className="p-2">الاسم بالكامل</th>
                                  <th className="p-2">القسم / الكادر</th>
                                  <th className="p-2 font-bold">المسمى والوظيفة المحددة</th>
                                  <th className="p-2 text-center">الكود المالي</th>
                                  <th className="p-2 text-center">التليفون</th>
                                  <th className="p-2">المؤهل</th>
                                  <th className="p-2">العنوان السكني</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {schoolStaffMembers.map(s => {
                                  let roleLabel: string = s.roleType;
                                  if (s.roleType === 'مشرف نشاط وإداري') {
                                    roleLabel = s.jobTitle.includes('مشرف') ? 'مشرف نشاط' : 'إداري';
                                  }
                                  return (
                                    <tr key={s.id} className="hover:bg-slate-50/50">
                                      <td className="p-2 font-bold text-slate-700">{s.name}</td>
                                      <td className="p-2 text-purple-700 font-semibold">{roleLabel}</td>
                                      <td className="p-2 text-slate-800 font-bold">{s.jobTitle}</td>
                                      <td className="p-2 font-mono text-center">{s.code || '-'}</td>
                                      <td className="p-2 font-mono text-center">{s.phone || '-'}</td>
                                      <td className="p-2">{s.qualification || '-'}</td>
                                      <td className="p-2 max-w-[150px] truncate" title={s.address}>{s.address || '-'}</td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className="text-[10px] text-slate-400 bg-slate-50 p-2.5 rounded-lg text-center">لا يوجد موظفون إداريون أو عمال مسجلون في هذه المدرسة</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {viewMode === 'by_role' && (
        <div className="space-y-6">
          <div className="bg-slate-100 p-1 rounded-xl flex flex-wrap gap-1.5 text-xs font-bold w-fit">
            {(['معلم', 'اخصائي', 'مشرف نشاط', 'إداري', 'عامل'] as StaffRoleType[]).map(role => {
              let count = 0;
              if (role === 'معلم') count = totalTeachers;
              else if (role === 'اخصائي') count = totalSpecialists;
              else if (role === 'مشرف نشاط') count = totalSupervisors;
              else if (role === 'إداري') count = totalAdmins;
              else if (role === 'عامل') count = totalWorkers;

              return (
                <button
                  key={role}
                  onClick={() => setActiveRoleTab(role)}
                  className={`px-4 py-2 rounded-lg transition-all cursor-pointer ${
                    activeRoleTab === role ? 'bg-[#003366] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {role === 'معلم' ? 'المعلمين' : role === 'اخصائي' ? 'الأخصائيين' : role === 'مشرف نشاط' ? 'مشرفي الأنشطة' : role === 'إداري' ? 'الإداريين والكتبة' : 'عمال الخدمات'}
                  <span className="mr-1.5 text-[10px] bg-black/10 px-1.5 py-0.5 rounded-full">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-slate-800 text-sm">
                كشف كادر {activeRoleTab === 'معلم' ? 'المعلمين المعتمد بالإدارة' : activeRoleTab === 'اخصائي' ? 'الأخصائيين الاجتماعيين والنفسيين والمكتبات' : activeRoleTab === 'مشرف نشاط' ? 'مشرفي الأنشطة والمجالات بجميع المدارس' : activeRoleTab === 'إداري' ? 'الكادر الإداري والكتبة والموظفين' : 'معاوني الخدمة والعمال والحراس'}
              </h3>
              <div className="relative w-full sm:w-72 print:hidden">
                <Search size={14} className="absolute right-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="بحث بالاسم، المدرسة، المادة، أو الكود..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-3 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none"
                />
              </div>
            </div>

            {activeRoleTab === 'معلم' ? (
              <div className="overflow-x-auto text-xs">
                <table className="w-full text-right divide-y divide-slate-100">
                  <thead className="bg-slate-50 text-slate-600 font-bold">
                    <tr>
                      <th className="p-3">اسم المعلم</th>
                      <th className="p-3">المدرسة الموزع عليها</th>
                      <th className="p-3">المادة / التخصص</th>
                      <th className="p-3 text-center">الرقم القومي</th>
                      <th className="p-3 text-center">كود المعلم</th>
                      <th className="p-3">الدرجة الوظيفية</th>
                      <th className="p-3 text-center">النصاب</th>
                      <th className="p-3 text-center">الفعلي</th>
                      <th className="p-3">حالة الانتداب</th>
                      <th className="p-3 text-center">خيارات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {teachers
                      .filter(t => {
                        const q = search.trim().toLowerCase();
                        return !q || t.name.toLowerCase().includes(q) || t.schoolName.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q) || t.code.includes(q);
                      })
                      .map(t => (
                      <tr key={t.id} className="hover:bg-slate-50/50">
                        <td className="p-3 font-bold text-slate-800">{t.name}</td>
                        <td className="p-3 text-slate-600 font-semibold">{t.schoolName}</td>
                        <td className="p-3 text-[#003366] font-bold">{t.subject}</td>
                        <td className="p-3 font-mono text-center">{t.nationalId || '-'}</td>
                        <td className="p-3 font-mono text-center">{t.code}</td>
                        <td className="p-3">{t.jobDegree}</td>
                        <td className="p-3 font-mono text-center">{t.legalQuota}</td>
                        <td className="p-3 font-mono text-center">{t.actualHours}</td>
                        <td className="p-3">
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold ${
                            t.status === 'أصلي' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                          }`}>
                            {t.status === 'أصلي' ? 'أصلي' : `منتدب إلى ${t.targetSchoolName || 'مدرسة أخرى'}`}
                          </span>
                        </td>
                        <td className="p-3 text-center flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(t)}
                            className="p-1 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-blue-600 rounded border border-slate-200 cursor-pointer"
                            title="تعديل المعلم"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            onClick={() => setTeacherToDelete(t)}
                            className="p-1 bg-red-50 hover:bg-red-100 text-red-500 hover:text-red-700 rounded border border-red-100 cursor-pointer"
                            title="حذف المعلم"
                          >
                            <Trash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {teachers.length === 0 && (
                      <tr>
                        <td colSpan={10} className="text-center p-6 text-slate-400">لا يوجد معلمون مسجلون في الإدارة بعد.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-x-auto text-xs">
                <table className="w-full text-right divide-y divide-slate-100">
                  <thead className="bg-slate-50 text-slate-600 font-bold">
                    <tr>
                      <th className="p-3">الاسم بالكامل</th>
                      <th className="p-3">المدرسة المنتسب إليها</th>
                      <th className="p-3">المسمى والوظيفة الفعلية</th>
                      <th className="p-3 text-center">الرقم القومي</th>
                      <th className="p-3 text-center">الكود المالي</th>
                      <th className="p-3 text-center">تاريخ الميلاد</th>
                      <th className="p-3">المؤهل الدراسي</th>
                      <th className="p-3 text-center">الهاتف</th>
                      <th className="p-3">العنوان السكني</th>
                      <th className="p-3">ملاحظات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {schoolStaff
                      .filter(s => {
                        const q = search.trim().toLowerCase();
                        const matchSearch =
                          !q ||
                          s.name.toLowerCase().includes(q) ||
                          s.schoolName.toLowerCase().includes(q) ||
                          s.jobTitle.toLowerCase().includes(q) ||
                          (s.code || '').includes(q);
                        if (!matchSearch) return false;
                        if (s.roleType === activeRoleTab) return true;
                        if (s.roleType === 'مشرف نشاط وإداري') {
                          const derivedRole = s.jobTitle.includes('مشرف') ? 'مشرف نشاط' : 'إداري';
                          return derivedRole === activeRoleTab;
                        }
                        return false;
                      })
                      .map(s => (
                        <tr key={s.id} className="hover:bg-slate-50/50">
                          <td className="p-3 font-bold text-slate-800">{s.name}</td>
                          <td className="p-3 text-slate-600 font-semibold">{s.schoolName}</td>
                          <td className="p-3 text-purple-700 font-bold">{s.jobTitle}</td>
                          <td className="p-3 font-mono text-center">{s.nationalId || '-'}</td>
                          <td className="p-3 font-mono text-center">{s.code || '-'}</td>
                          <td className="p-3 font-mono text-center">{s.birthDate || '-'}</td>
                          <td className="p-3">{s.qualification || '-'}</td>
                          <td className="p-3 font-mono text-center">{s.phone || '-'}</td>
                          <td className="p-3 max-w-[120px] truncate" title={s.address}>{s.address || '-'}</td>
                          <td className="p-3 text-slate-400 max-w-[150px] truncate" title={s.notes}>{s.notes || '-'}</td>
                        </tr>
                      ))}
                    {schoolStaff.filter(s => {
                      if (s.roleType === activeRoleTab) return true;
                      if (s.roleType === 'مشرف نشاط وإداري') {
                        const derivedRole = s.jobTitle.includes('مشرف') ? 'مشرف نشاط' : 'إداري';
                        return derivedRole === activeRoleTab;
                      }
                      return false;
                    }).length === 0 && (
                      <tr>
                        <td colSpan={10} className="text-center p-6 text-slate-400">لا يوجد موظفون مسجلون من المدارس في هذا القسم بعد.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {viewMode === 'by_subject' && (
        <div className="space-y-6">
          <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl text-amber-900 text-xs leading-relaxed flex items-start gap-2.5">
            <InfoIcon size={16} className="shrink-0 mt-0.5 text-amber-700" />
            <div>
              <strong className="font-bold block text-amber-800 mb-0.5">تحليل الموارد البشرية التعليمية حسب المادة والتخصص:</strong>
              يساعد هذا العرض موجهي عموم المواد ومسؤولي التنسيق بالإدارة على معرفة كثافة توزيع المعلمين لمادة معينة وحصرهم لتوزيع الأنصبة العادلة وتوجيه النقل والندب بأمان.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {getSubjectGrouping().map(([subjectName, list]) => (
              <div key={subjectName} className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm space-y-3">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
                  <span className="font-extrabold text-[#003366] text-xs flex items-center gap-1.5">
                    <BookOpen size={14} className="text-[#003366]" />
                    مادة: {subjectName}
                  </span>
                  <span className="text-[10px] bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full font-bold">
                    إجمالي معلميها: {list.length} معلمين
                  </span>
                </div>

                <div className="overflow-x-auto text-[10px]">
                  <table className="w-full text-right divide-y divide-slate-100">
                    <thead className="text-slate-500 font-bold">
                      <tr>
                        <th className="pb-2">اسم المعلم</th>
                        <th className="pb-2">المدرسة الحالية</th>
                        <th className="pb-2 text-center">الكود</th>
                        <th className="pb-2 text-center">النصاب / الفعلي</th>
                        <th className="pb-2 text-center">الحالة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {list.map(t => (
                        <tr key={t.id} className="hover:bg-slate-50/50">
                          <td className="py-2 font-bold text-slate-800">{t.name}</td>
                          <td className="py-2 text-slate-500">{t.schoolName}</td>
                          <td className="py-2 font-mono text-center">{t.code}</td>
                          <td className="py-2 font-mono text-center">{t.legalQuota} / {t.actualHours}</td>
                          <td className="py-2 text-center">
                            <span className={`px-1.5 py-0.2 rounded text-[8px] font-bold ${
                              t.status === 'أصلي' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                            }`}>
                              {t.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
            {teachers.length === 0 && (
              <p className="col-span-2 text-center p-8 bg-white border border-slate-100 rounded-2xl text-slate-400 text-xs">
                لا يوجد معلمون مسجلون لتصنيفهم حسب التخصصات.
              </p>
            )}
          </div>
        </div>
      )}

      {viewMode === 'all_workers' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm grid grid-cols-1 md:grid-cols-6 gap-3 text-xs print:hidden">
            <div className="relative col-span-1 md:col-span-2">
              <Search className="absolute right-3 top-2.5 text-slate-400" size={16} />
              <input
                type="text"
                placeholder="بحث سريع بالاسم، المدرسة، المادة، الرقم القومي، الكود..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-3 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 outline-none text-slate-700"
              />
            </div>

            <div>
              <select
                value={selectedSchool}
                onChange={(e) => setSelectedSchool(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:ring-1 focus:ring-blue-500 outline-none font-bold"
              >
                <option value="all">كل المدارس بالإدارة</option>
                {schools.map(sch => (
                  <option key={sch.id} value={sch.id}>{sch.name}</option>
                ))}
              </select>
            </div>

            <div>
              <select
                value={selectedStage}
                onChange={(e) => setSelectedStage(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:ring-1 focus:ring-blue-500 outline-none font-bold"
              >
                <option value="all">كل المراحل</option>
                {Object.entries(STAGE_MAP).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>

            <div>
              <select
                value={selectedRoleFilter}
                onChange={(e) => setSelectedRoleFilter(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:ring-1 focus:ring-blue-500 outline-none font-bold"
              >
                <option value="all">كل الوظائف والكادر</option>
                <option value="معلم">معلمين</option>
                <option value="اخصائي">أخصائيين ومكتبة</option>
                <option value="مشرف نشاط">مشرفي أنشطة</option>
                <option value="إداري">إداريين وكتبة</option>
                <option value="عامل">عمال خدمات ومعاونين</option>
              </select>
            </div>

            <div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:ring-1 focus:ring-blue-500 outline-none font-bold"
              >
                <option value="name">فرز: الاسم</option>
                <option value="school">فرز: المدرسة</option>
                <option value="role">فرز: الوظيفة</option>
                <option value="code">فرز: الكود</option>
              </select>
            </div>
          </div>

          <div className="flex justify-between items-center text-[10px] text-slate-400 px-1">
            <span>عدد النتائج المكتشفة: {filteredAllEmployees.length} سجل مطابق للفلاتر</span>
            {(search || selectedSchool !== 'all' || selectedRoleFilter !== 'all') && (
              <button 
                onClick={() => {
                  setSearch('');
                  setSelectedSchool('all');
                  setSelectedRoleFilter('all');
                  setSelectedStage('all');
                }}
                className="text-[#003366] hover:underline font-bold"
              >
                إعادة ضبط مرشحات الفلترة
              </button>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto text-xs">
              <table className="w-full text-right divide-y divide-slate-100">
                <thead className="bg-slate-50 text-slate-600 font-bold">
                  <tr>
                    <th className="p-3">الاسم بالكامل</th>
                    <th className="p-3">المدرسة</th>
                    <th className="p-3 text-center">الكادر</th>
                    <th className="p-3">المسمى والوظيفة / التخصص</th>
                    <th className="p-3 text-center">الرقم القومي</th>
                    <th className="p-3 text-center">الكود المالي</th>
                    <th className="p-3 text-center">تاريخ الميلاد</th>
                    <th className="p-3">المؤهل</th>
                    <th className="p-3 text-center">الهاتف</th>
                    <th className="p-3">العنوان</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAllEmployees.map(emp => (
                    <tr key={emp.id} className="hover:bg-slate-50/50">
                      <td className="p-3 font-bold text-slate-800">
                        {emp.name}
                        {emp.type === 'معلم' && (
                          <span className="mr-1.5 text-[8px] bg-blue-50 text-blue-700 font-black px-1 py-0.2 rounded">معلم</span>
                        )}
                      </td>
                      <td className="p-3 text-slate-600 font-semibold">{emp.schoolName}</td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                          emp.type === 'معلم' ? 'bg-blue-50 text-[#003366]' : 'bg-purple-50 text-purple-700'
                        }`}>
                          {emp.role}
                        </span>
                      </td>
                      <td className="p-3 font-bold text-indigo-950">{emp.details}</td>
                      <td className="p-3 font-mono text-center">{emp.nationalId || '-'}</td>
                      <td className="p-3 font-mono text-center">{emp.code || '-'}</td>
                      <td className="p-3 font-mono text-center">{emp.birthDate || '-'}</td>
                      <td className="p-3">{emp.qualification || '-'}</td>
                      <td className="p-3 font-mono text-center">{emp.phone || '-'}</td>
                      <td className="p-3 max-w-[120px] truncate" title={emp.address}>{emp.address || '-'}</td>
                    </tr>
                  ))}
                  {filteredAllEmployees.length === 0 && (
                    <tr>
                      <td colSpan={10} className="text-center p-8 text-slate-400">
                        لا يوجد أي سجل يتطابق مع شروط البحث والفلترة التي حددتها.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {isFormOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-md w-full overflow-hidden flex flex-col"
          >
            <div className="p-5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-extrabold text-slate-800 text-sm">
                {editingId ? 'تعديل بيانات المعلم' : 'إضافة معلم جديد للشبكة الإدارية'}
              </h3>
              <button
                onClick={() => setIsFormOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs text-right overflow-y-auto max-h-[80vh]">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-100 text-red-600 rounded-xl font-semibold">
                  {formError}
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <label className="text-slate-600 block mb-1 font-bold">اسم المعلم بالكامل *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="أدخل الاسم رباعياً"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-600 block mb-1 font-bold">الرقم القومي (14 رقم)</label>
                    <input
                      type="text"
                      maxLength={14}
                      value={nationalId}
                      onChange={(e) => setNationalId(e.target.value.replace(/\D/g, ''))}
                      placeholder="290123..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-center outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-slate-600 block mb-1 font-bold">كود المعلم *</label>
                    <input
                      type="text"
                      required
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="أدخل كود المعلم"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-center outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-600 block mb-1 font-bold">التخصص / المادة الدراسية *</label>
                    <input
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="مثال: لغة عربية، رياضيات"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-slate-600 block mb-1 font-bold">المدرسة الحالية *</label>
                    <select
                      value={schoolId}
                      onChange={(e) => handleSchoolChange(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
                    >
                      {schools.map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-600 block mb-1 font-bold">الدرجة الوظيفية *</label>
                    <select
                      value={jobDegree}
                      onChange={(e) => setJobDegree(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
                    >
                      <option value="معلم">معلم</option>
                      <option value="معلم أول">معلم أول</option>
                      <option value="معلم أول أ">معلم أول أ</option>
                      <option value="معلم خبير">معلم خبير</option>
                      <option value="كبير معلمين">كبير معلمين</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-600 block mb-1 font-bold">حالة الانتداب والعمل *</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as any)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
                    >
                      <option value="أصلي">أصلي بالمدرسة</option>
                      <option value="منتدب كلي">منتدب كلياً لمدارس أخرى</option>
                      <option value="منتدب جزئي">منتدب جزئياً لمدارس أخرى</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-600 block mb-1 font-bold">النصاب القانوني حصص *</label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={legalQuota}
                      onChange={(e) => setLegalQuota(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-center outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-slate-600 block mb-1 font-bold">الحصص الفعلية *</label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={actualHours}
                      onChange={(e) => setActualHours(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-center outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {status !== 'أصلي' && (
                  <div>
                    <label className="text-slate-600 block mb-1 font-bold">اسم المدرسة المنتدب إليها *</label>
                    <input
                      type="text"
                      required
                      value={targetSchoolName}
                      onChange={(e) => setTargetSchoolName(e.target.value)}
                      placeholder="أدخل اسم المدرسة المنتدب إليها"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
                    />
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#003366] hover:bg-blue-950 text-white font-bold rounded-lg shadow-sm cursor-pointer"
                >
                  حفظ البيانات
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {teacherToDelete && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-sm w-full p-6 text-xs text-right space-y-4"
          >
            <div className="flex items-center gap-2.5 text-red-600">
              <AlertCircle size={20} />
              <h3 className="font-extrabold text-slate-800 text-sm">تأكيد حذف المعلم</h3>
            </div>
            <p className="text-slate-600 leading-relaxed">
              هل أنت متأكد من رغبتك في حذف المعلم <strong className="text-slate-800 font-bold">{teacherToDelete.name}</strong> نهائياً من منصة التنسيق؟
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setTeacherToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition-all"
              >
                إلغاء
              </button>
              <button
                onClick={() => {
                  onDeleteTeacher(teacherToDelete.id);
                  setTeacherToDelete(null);
                }}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition-all shadow-sm"
              >
                تأكيد الحذف
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {confirmClearTeachers && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-sm w-full p-6 text-xs text-right space-y-4"
          >
            <div className="flex items-center gap-2.5 text-red-600">
              <AlertCircle size={20} />
              <h3 className="font-extrabold text-slate-800 text-sm">حذف جميع المعلمين</h3>
            </div>
            <p className="text-slate-600 leading-relaxed">
              هل أنت متأكد تماماً من حذف <strong className="text-red-700 font-bold">جميع المعلمين والمنتدبين</strong> نهائياً من قاعدة البيانات؟
              <span className="block mt-1 text-[11px] text-red-500 font-semibold">تنبيه: لا يمكن التراجع عن هذا الإجراء وسيكون عليك إضافتهم أو استيرادهم من جديد.</span>
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setConfirmClearTeachers(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition-all"
              >
                إلغاء
              </button>
              <button
                onClick={() => {
                  onClearAllTeachers();
                  setConfirmClearTeachers(false);
                }}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition-all shadow-sm"
              >
                نعم، احذف الكل
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function InfoIcon({ size, className }: { size: number; className?: string }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  );
}
