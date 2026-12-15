import React, { useState } from 'react';
import {
  School,
  Teacher,
  StageSubjectConfig,
  DefaultQuotasConfig,
  SchoolStaffMember,
  LeadershipMember,
  STAGE_MAP,
  getCoreStage,
  getStageLabel,
} from '../types';
import { generateSchoolReport } from '../utils/initialData';
import {
  School as SchoolIcon,
  Users,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  Award,
  BookOpen,
  ArrowUpLeft,
  Search,
  ArrowUpDown,
} from 'lucide-react';

interface DashboardProps {
  schools: School[];
  teachers: Teacher[];
  stageSubjects: StageSubjectConfig;
  defaultQuotas?: DefaultQuotasConfig;
  customReports?: Record<string, any>;
  schoolStaff?: SchoolStaffMember[];
  leadership?: LeadershipMember[];
  onNavigate?: (tab: string) => void;
}

export default function Dashboard({
  schools,
  teachers,
  stageSubjects,
  defaultQuotas,
  customReports = {},
  schoolStaff = [],
  leadership = [],
  onNavigate,
}: DashboardProps) {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [sortField, setSortField] = useState<'name' | 'classes' | 'teachers' | 'deficit' | 'surplus'>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const schoolSummaries = schools.map((school) => {
    const report =
      (customReports && customReports[school.id]) ||
      generateSchoolReport(
        school,
        teachers,
        stageSubjects[school.stage] || stageSubjects[getCoreStage(school.stage)] || [],
        schoolStaff,
        defaultQuotas
      );

    const deficit = report.subjects.reduce(
      (sum: number, s: any) => sum + (s.deficitTeachers || 0),
      0
    );
    const surplus = report.subjects.reduce(
      (sum: number, s: any) => sum + (s.surplusTeachers || 0),
      0
    );
    const schoolTeachersCount = teachers.filter((t) => t.schoolId === school.id).length;

    return {
      school,
      deficit,
      surplus,
      teachersCount: schoolTeachersCount,
    };
  });

  const filteredSummaries = schoolSummaries
    .filter((item) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.school.name.toLowerCase().includes(q) ||
        item.school.code.toLowerCase().includes(q) ||
        getStageLabel(item.school.stage).includes(q);
      const matchesStage =
        stageFilter === 'all' ||
        item.school.stage === stageFilter ||
        getCoreStage(item.school.stage) === stageFilter;
      return matchesSearch && matchesStage;
    })
    .sort((a, b) => {
      let cmp = 0;
      if (sortField === 'classes') cmp = (a.school.classesCount || 0) - (b.school.classesCount || 0);
      else if (sortField === 'teachers') cmp = a.teachersCount - b.teachersCount;
      else if (sortField === 'deficit') cmp = a.deficit - b.deficit;
      else if (sortField === 'surplus') cmp = a.surplus - b.surplus;
      else cmp = a.school.name.localeCompare(b.school.name, 'ar');
      return sortDir === 'asc' ? cmp : -cmp;
    });

  const toggleSort = (field: 'name' | 'classes' | 'teachers' | 'deficit' | 'surplus') => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'name' ? 'asc' : 'desc');
    }
  };

  const totalClasses = schools.reduce((sum, s) => sum + (s.classesCount || 0), 0);
  const totalDeficit = schoolSummaries.reduce((sum, r) => sum + r.deficit, 0);
  const totalSurplus = schoolSummaries.reduce((sum, r) => sum + r.surplus, 0);
  const totalWorkforce = teachers.length + schoolStaff.length;

  const stageCounts = (['primary', 'preparatory', 'secondary'] as const).map((stage) => {
    const stageSchools = schools.filter((s) => getCoreStage(s.stage) === stage);
    const ids = new Set(stageSchools.map((s) => s.id));
    const stageTeachers = teachers.filter((t) => ids.has(t.schoolId)).length;
    const stageClasses = stageSchools.reduce((sum, s) => sum + (s.classesCount || 0), 0);
    return {
      stage,
      label:
        stage === 'primary'
          ? 'المرحلة الابتدائية'
          : stage === 'preparatory'
          ? 'المرحلة الإعدادية'
          : 'المرحلة الثانوية',
      schoolsCount: stageSchools.length,
      teachersCount: stageTeachers,
      classesCount: stageClasses,
    };
  });

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-[#003366] to-[#002244] rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold">لوحة مؤشرات التنسيق العام</h2>
          <p className="text-xs text-blue-100 mt-1">
            متابعة لحظية لأعداد المدارس والفصول ومؤشرات العجز والزيادة بمدارس إدارة أبو حماد التعليمية
          </p>
        </div>
        {onNavigate && (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onNavigate('census')}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <BookOpen size={14} />
              <span>حصر العجز والزيادة</span>
            </button>
            <button
              onClick={() => onNavigate('reports')}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <ArrowUpLeft size={14} />
              <span>عرض التقارير الرسمية</span>
            </button>
          </div>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span>إجمالي المدارس</span>
            <SchoolIcon size={16} className="text-[#003366]" />
          </div>
          <div className="text-2xl font-black font-mono text-[#003366] mt-2">{schools.length}</div>
          <div className="text-[11px] text-slate-400 mt-1">إجمالي الفصول: <span className="font-mono font-bold text-slate-600">{totalClasses}</span></div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span>إجمالي القوة العاملة</span>
            <Users size={16} className="text-blue-600" />
          </div>
          <div className="text-2xl font-black font-mono text-slate-900 mt-2">{totalWorkforce}</div>
          <div className="text-[11px] text-slate-400 mt-1">معلمون: <span className="font-mono font-bold text-slate-600">{teachers.length}</span> · كوادر: <span className="font-mono font-bold text-slate-600">{schoolStaff.length}</span></div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span>إجمالي العجز (معلمين)</span>
            <AlertTriangle size={16} className="text-red-600" />
          </div>
          <div className="text-2xl font-black font-mono text-red-600 mt-2">{totalDeficit}</div>
          <div className="text-[11px] text-slate-500 mt-1">احتياج فعلي لسد الأنصبة</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span>إجمالي الزيادة (معلمين)</span>
            <CheckCircle2 size={16} className="text-emerald-600" />
          </div>
          <div className="text-2xl font-black font-mono text-emerald-600 mt-2">{totalSurplus}</div>
          <div className="text-[11px] text-slate-500 mt-1">متاح للتوزيع والندب</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span>القيادات المدرسية</span>
            <Award size={16} className="text-amber-600" />
          </div>
          <div className="text-2xl font-black font-mono text-amber-700 mt-2">{leadership.length}</div>
          <div className="text-[11px] text-slate-500 mt-1">مديرو ووكلاء المدارس</div>
        </div>
      </div>

      {/* Stage breakdown & Schools summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2 border-b border-slate-100 pb-3">
            <TrendingUp size={16} className="text-[#003366]" />
            <span>التوزيع حسب المراحل التعليمية</span>
          </h3>
          <div className="space-y-4">
            {stageCounts.map((item) => {
              const pct = Math.round((item.schoolsCount / Math.max(schools.length, 1)) * 100);
              return (
                <div key={item.stage} className="space-y-1.5 text-xs">
                  <div className="flex justify-between font-bold text-slate-700">
                    <span>{item.label}</span>
                    <span className="font-mono text-[#003366]">{item.schoolsCount} مدرسة</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#003366] rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>الفصول: <span className="font-mono">{item.classesCount}</span></span>
                    <span>المعلمون: <span className="font-mono">{item.teachersCount}</span></span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h3 className="font-extrabold text-slate-800 text-sm">موقف العجز والزيادة بالمدارس</h3>
            {onNavigate && (
              <button
                onClick={() => onNavigate('schools')}
                className="text-xs font-bold text-[#003366] hover:underline cursor-pointer"
              >
                إدارة المدارس
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
            <div className="relative">
              <Search size={14} className="absolute right-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="بحث باسم المدرسة أو الكود أو المرحلة..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-3 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded-lg outline-none"
              />
            </div>
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-bold outline-none"
            >
              <option value="all">كل المراحل التعليمية</option>
              {Object.entries(STAGE_MAP).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs divide-y divide-slate-100">
              <thead className="bg-slate-50 text-slate-600 font-bold">
                <tr>
                  <th className="p-2.5 cursor-pointer" onClick={() => toggleSort('name')}>
                    <span className="inline-flex items-center gap-1">المدرسة <ArrowUpDown size={11} /></span>
                  </th>
                  <th className="p-2.5 text-center">المرحلة</th>
                  <th className="p-2.5 text-center cursor-pointer" onClick={() => toggleSort('classes')}>
                    <span className="inline-flex items-center gap-1">الفصول <ArrowUpDown size={11} /></span>
                  </th>
                  <th className="p-2.5 text-center cursor-pointer" onClick={() => toggleSort('teachers')}>
                    <span className="inline-flex items-center gap-1">المعلمون <ArrowUpDown size={11} /></span>
                  </th>
                  <th className="p-2.5 text-center cursor-pointer" onClick={() => toggleSort('deficit')}>
                    <span className="inline-flex items-center gap-1">العجز <ArrowUpDown size={11} /></span>
                  </th>
                  <th className="p-2.5 text-center cursor-pointer" onClick={() => toggleSort('surplus')}>
                    <span className="inline-flex items-center gap-1">الزيادة <ArrowUpDown size={11} /></span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSummaries.map(({ school, deficit, surplus, teachersCount }) => (
                  <tr key={school.id} className="hover:bg-slate-50/70">
                    <td className="p-2.5 font-bold text-slate-800">{school.name}</td>
                    <td className="p-2.5 text-center text-slate-600">{getStageLabel(school.stage)}</td>
                    <td className="p-2.5 text-center font-mono">{school.classesCount}</td>
                    <td className="p-2.5 text-center font-mono font-bold text-slate-700">{teachersCount}</td>
                    <td className="p-2.5 text-center font-mono font-bold text-red-600">{deficit}</td>
                    <td className="p-2.5 text-center font-mono font-bold text-emerald-600">{surplus}</td>
                  </tr>
                ))}
                {filteredSummaries.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-slate-400">
                      لا توجد مدارس مطابقة للبحث.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
