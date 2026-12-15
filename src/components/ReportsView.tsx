import React, { useState } from 'react';
import {
  School,
  Teacher,
  StageSubjectConfig,
  DefaultQuotasConfig,
  SchoolStaffMember,
  STAGE_MAP,
  getCoreStage,
  getStageLabel,
} from '../types';
import { generateSchoolReport } from '../utils/initialData';
import {
  exportElementToPDF,
  triggerPrintWithOrientation,
  PrintOrientation,
} from '../utils/pdfHelper';
import {
  FileBarChart2,
  Download,
  Printer,
  Loader2,
  Search,
  ArrowUpDown,
} from 'lucide-react';

interface ReportsViewProps {
  schools: School[];
  teachers: Teacher[];
  stageSubjects: StageSubjectConfig;
  defaultQuotas?: DefaultQuotasConfig;
  customReports?: Record<string, any>;
  schoolStaff?: SchoolStaffMember[];
}

export default function ReportsView({
  schools,
  teachers,
  stageSubjects,
  defaultQuotas,
  customReports = {},
  schoolStaff = [],
}: ReportsViewProps) {
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'deficit' | 'surplus' | 'teachers'>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [orientation, setOrientation] = useState<PrintOrientation>('portrait');
  const [pdfStatus, setPdfStatus] = useState<'idle' | 'rendering'>('idle');

  const activeSchool = schools.find((s) => s.id === selectedSchoolId) || null;

  const singleReport = activeSchool
    ? (customReports && customReports[activeSchool.id]) ||
      generateSchoolReport(
        activeSchool,
        teachers,
        stageSubjects[activeSchool.stage] ||
          stageSubjects[getCoreStage(activeSchool.stage)] ||
          [],
        schoolStaff,
        defaultQuotas
      )
    : null;

  const filteredSingleSubjects = (singleReport?.subjects || [])
    .filter((sub: any) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch = !q || sub.subjectName.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || sub.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a: any, b: any) => {
      let cmp = 0;
      if (sortBy === 'deficit') cmp = (a.deficitTeachers || 0) - (b.deficitTeachers || 0);
      else if (sortBy === 'surplus') cmp = (a.surplusTeachers || 0) - (b.surplusTeachers || 0);
      else if (sortBy === 'teachers') cmp = (a.teachersCount || 0) - (b.teachersCount || 0);
      else cmp = String(a.subjectName).localeCompare(String(b.subjectName), 'ar');
      return sortDir === 'asc' ? cmp : -cmp;
    });

  const allReports = schools
    .map((sch) => {
      const report =
        (customReports && customReports[sch.id]) ||
        generateSchoolReport(
          sch,
          teachers,
          stageSubjects[sch.stage] || stageSubjects[getCoreStage(sch.stage)] || [],
          schoolStaff,
          defaultQuotas
        );
      const def = report.subjects.reduce((a: number, b: any) => a + (b.deficitTeachers || 0), 0);
      const sur = report.subjects.reduce((a: number, b: any) => a + (b.surplusTeachers || 0), 0);
      const reqHours = report.subjects.reduce((a: number, b: any) => a + (b.required || 0), 0);
      const availHours = report.subjects.reduce((a: number, b: any) => a + (b.totalAvailable || 0), 0);
      const cnt = teachers.filter((t) => t.schoolId === sch.id).length;
      const coveragePct = reqHours > 0 ? Math.round((availHours / reqHours) * 100) : 100;
      const status = def > 0 ? 'عجز' : sur > 0 ? 'زيادة' : 'كفاية';
      return { school: sch, report, def, sur, cnt, reqHours, availHours, coveragePct, status };
    })
    .filter((item) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.school.name.toLowerCase().includes(q) ||
        item.school.code.toLowerCase().includes(q) ||
        getStageLabel(item.school.stage).includes(q);
      const matchesStage =
        stageFilter === 'all' ||
        item.school.stage === stageFilter ||
        getCoreStage(item.school.stage) === stageFilter;
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      return matchesSearch && matchesStage && matchesStatus;
    })
    .sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'deficit') cmp = a.def - b.def;
      else if (sortBy === 'surplus') cmp = a.sur - b.sur;
      else if (sortBy === 'teachers') cmp = a.cnt - b.cnt;
      else cmp = a.school.name.localeCompare(b.school.name, 'ar');
      return sortDir === 'asc' ? cmp : -cmp;
    });

  const singleTotals = filteredSingleSubjects.reduce(
    (acc: any, s: any) => ({
      required: acc.required + (Number(s.required) || 0),
      teachersCount: acc.teachersCount + (Number(s.teachersCount) || 0),
      totalAvailable: acc.totalAvailable + (Number(s.totalAvailable) || 0),
      deficitTeachers: acc.deficitTeachers + (Number(s.deficitTeachers) || 0),
      surplusTeachers: acc.surplusTeachers + (Number(s.surplusTeachers) || 0),
    }),
    { required: 0, teachersCount: 0, totalAvailable: 0, deficitTeachers: 0, surplusTeachers: 0 }
  );

  const allTotals = allReports.reduce(
    (acc, r) => ({
      classesCount: acc.classesCount + (r.school.classesCount || 0),
      teachersCount: acc.teachersCount + r.cnt,
      deficit: acc.deficit + r.def,
      surplus: acc.surplus + r.sur,
      reqHours: acc.reqHours + r.reqHours,
      availHours: acc.availHours + r.availHours,
    }),
    { classesCount: 0, teachersCount: 0, deficit: 0, surplus: 0, reqHours: 0, availHours: 0 }
  );

  const overallCoverage =
    allTotals.reqHours > 0 ? Math.round((allTotals.availHours / allTotals.reqHours) * 100) : 100;
  const singleCoverage =
    singleTotals.required > 0
      ? Math.round((singleTotals.totalAvailable / singleTotals.required) * 100)
      : 100;

  const toggleSort = (col: 'name' | 'deficit' | 'surplus' | 'teachers') => {
    if (sortBy === col) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir(col === 'name' ? 'asc' : 'desc');
    }
  };

  const handleExportPDF = async () => {
    setPdfStatus('rendering');
    try {
      const name = activeSchool ? `تقرير_${activeSchool.name}` : 'التقرير_العام_للإدارة';
      await exportElementToPDF('admin-report-printable', name, orientation);
    } finally {
      setPdfStatus('idle');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
              <FileBarChart2 size={20} className="text-[#003366]" />
              <span>التقارير الرسمية للعجز والزيادة</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              استعراض وطباعة تقارير الأنصبة والاحتياج بالإجماليات والنسب بالوضعين الرأسي والأفقي
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setOrientation('portrait')}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                  orientation === 'portrait'
                    ? 'bg-white text-[#003366] shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                طباعة رأسية
              </button>
              <button
                type="button"
                onClick={() => setOrientation('landscape')}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                  orientation === 'landscape'
                    ? 'bg-white text-[#003366] shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                طباعة أفقية
              </button>
            </div>

            <button
              onClick={handleExportPDF}
              disabled={pdfStatus !== 'idle'}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {pdfStatus === 'rendering' ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Download size={14} />
              )}
              <span>تصدير PDF</span>
            </button>

            <button
              onClick={() => triggerPrintWithOrientation(orientation)}
              className="px-4 py-2 bg-[#003366] hover:bg-blue-950 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Printer size={14} />
              <span>طباعة التقرير</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs pt-2 border-t border-slate-100">
          <div className="relative">
            <Search size={14} className="absolute right-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder={
                activeSchool ? 'بحث باسم المادة الدراسية...' : 'بحث باسم المدرسة أو الكود أو المرحلة...'
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={selectedSchoolId}
            onChange={(e) => setSelectedSchoolId(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none"
          >
            <option value="all">التقرير المجمع لجميع المدارس</option>
            {schools.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          {!activeSchool ? (
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none"
            >
              <option value="all">كل المراحل التعليمية</option>
              {Object.entries(STAGE_MAP).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          ) : (
            <div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-600 flex items-center">
              المرحلة: {getStageLabel(activeSchool.stage)}
            </div>
          )}

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none"
          >
            <option value="all">كل الحالات (عجز / زيادة / كفاية)</option>
            <option value="عجز">حالات العجز فقط</option>
            <option value="زيادة">حالات الزيادة فقط</option>
            <option value="كفاية">الكفاية فقط</option>
          </select>
        </div>
      </div>

      <div
        id="admin-report-printable"
        className="bg-white rounded-2xl border border-slate-200 p-8 space-y-6 print:border-0 print:p-0"
      >
        <div className="border-b-4 border-[#003366] pb-4 flex flex-col md:flex-row justify-between items-center gap-4 text-xs">
          <div className="text-center md:text-right space-y-0.5 font-bold text-slate-700">
            <p>جمهورية مصر العربية • وزارة التربية والتعليم</p>
            <p className="text-[#003366]">مديرية التربية والتعليم بالشرقية</p>
            <p className="text-amber-700">إدارة أبو حماد التعليمية • قسم التنسيق العام</p>
          </div>
          <div className="text-center">
            <h3 className="font-black text-base text-slate-900">
              {activeSchool
                ? `تقرير العجز والزيادة - ${activeSchool.name}`
                : 'التقرير الإحصائي المجمع لمدارس إدارة أبو حماد التعليمية'}
            </h3>
            {activeSchool ? (
              <p className="text-slate-500 mt-1">
                كود المدرسة: {activeSchool.code} · المرحلة: {getStageLabel(activeSchool.stage)} · الفصول: {activeSchool.classesCount}
              </p>
            ) : (
              <p className="text-slate-500 mt-1">
                عدد المدارس بالتقرير: {allReports.length} · نسبة تغطية الأنصبة: {overallCoverage}%
              </p>
            )}
          </div>
          <div className="text-center md:text-left font-mono text-slate-500 space-y-0.5">
            <div>تاريخ التقرير: {new Date().toLocaleDateString('ar-EG')}</div>
            <div className="text-[10px]">نموذج تنسيق رسمي معتمد</div>
          </div>
        </div>

        {activeSchool && singleReport ? (
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-right divide-y divide-slate-200 border border-slate-200">
              <thead className="bg-slate-50 text-slate-700 font-bold">
                <tr>
                  <th className="p-3 cursor-pointer" onClick={() => toggleSort('name')}>
                    <span className="inline-flex items-center gap-1">
                      المادة الدراسية <ArrowUpDown size={12} className="print:hidden" />
                    </span>
                  </th>
                  <th className="p-3 text-center">النصاب للفصل</th>
                  <th className="p-3 text-center">المطلوب (حصص)</th>
                  <th className="p-3 text-center cursor-pointer" onClick={() => toggleSort('teachers')}>
                    <span className="inline-flex items-center gap-1">
                      المعلمون <ArrowUpDown size={12} className="print:hidden" />
                    </span>
                  </th>
                  <th className="p-3 text-center">المتاح (حصص)</th>
                  <th className="p-3 text-center">نسبة التغطية</th>
                  <th className="p-3 text-center cursor-pointer" onClick={() => toggleSort('deficit')}>
                    <span className="inline-flex items-center gap-1">
                      عجز (معلم) <ArrowUpDown size={12} className="print:hidden" />
                    </span>
                  </th>
                  <th className="p-3 text-center cursor-pointer" onClick={() => toggleSort('surplus')}>
                    <span className="inline-flex items-center gap-1">
                      زيادة (معلم) <ArrowUpDown size={12} className="print:hidden" />
                    </span>
                  </th>
                  <th className="p-3 text-center">الموقف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSingleSubjects.map((sub: any, idx: number) => {
                  const pct =
                    sub.required > 0 ? Math.round((sub.totalAvailable / sub.required) * 100) : 100;
                  return (
                    <tr key={idx}>
                      <td className="p-3 font-bold">{sub.subjectName}</td>
                      <td className="p-3 text-center font-mono">{sub.quotaPerClass}</td>
                      <td className="p-3 text-center font-mono">{sub.required}</td>
                      <td className="p-3 text-center font-mono">{sub.teachersCount}</td>
                      <td className="p-3 text-center font-mono">{sub.totalAvailable}</td>
                      <td className="p-3 text-center font-mono font-bold">{pct}%</td>
                      <td className="p-3 text-center font-mono text-red-600 font-bold">
                        {sub.deficitTeachers}
                      </td>
                      <td className="p-3 text-center font-mono text-emerald-600 font-bold">
                        {sub.surplusTeachers}
                      </td>
                      <td className="p-3 text-center font-bold">{sub.status}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-100 font-extrabold text-slate-900 border-t-2 border-slate-300">
                <tr>
                  <td className="p-3">الإجمالي العام</td>
                  <td className="p-3 text-center">-</td>
                  <td className="p-3 text-center font-mono">{singleTotals.required}</td>
                  <td className="p-3 text-center font-mono">{singleTotals.teachersCount}</td>
                  <td className="p-3 text-center font-mono">{singleTotals.totalAvailable}</td>
                  <td className="p-3 text-center font-mono text-[#003366]">{singleCoverage}%</td>
                  <td className="p-3 text-center font-mono text-red-700">
                    {singleTotals.deficitTeachers}
                  </td>
                  <td className="p-3 text-center font-mono text-emerald-700">
                    {singleTotals.surplusTeachers}
                  </td>
                  <td className="p-3 text-center">
                    {singleTotals.deficitTeachers > 0
                      ? 'عجز كلي'
                      : singleTotals.surplusTeachers > 0
                      ? 'زيادة'
                      : 'متزن'}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-right divide-y divide-slate-200 border border-slate-200">
              <thead className="bg-slate-50 text-slate-700 font-bold">
                <tr>
                  <th className="p-3 cursor-pointer" onClick={() => toggleSort('name')}>
                    <span className="inline-flex items-center gap-1">
                      المدرسة <ArrowUpDown size={12} className="print:hidden" />
                    </span>
                  </th>
                  <th className="p-3 text-center">الكود</th>
                  <th className="p-3 text-center">المرحلة</th>
                  <th className="p-3 text-center">الفصول</th>
                  <th className="p-3 text-center cursor-pointer" onClick={() => toggleSort('teachers')}>
                    <span className="inline-flex items-center gap-1">
                      المعلمون <ArrowUpDown size={12} className="print:hidden" />
                    </span>
                  </th>
                  <th className="p-3 text-center">نسبة التغطية</th>
                  <th className="p-3 text-center cursor-pointer" onClick={() => toggleSort('deficit')}>
                    <span className="inline-flex items-center gap-1">
                      إجمالي العجز (معلمين) <ArrowUpDown size={12} className="print:hidden" />
                    </span>
                  </th>
                  <th className="p-3 text-center cursor-pointer" onClick={() => toggleSort('surplus')}>
                    <span className="inline-flex items-center gap-1">
                      إجمالي الزيادة (معلمين) <ArrowUpDown size={12} className="print:hidden" />
                    </span>
                  </th>
                  <th className="p-3 text-center">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allReports.map(({ school, def, sur, cnt, coveragePct, status }) => (
                  <tr key={school.id}>
                    <td className="p-3 font-bold text-slate-800">{school.name}</td>
                    <td className="p-3 text-center font-mono">{school.code}</td>
                    <td className="p-3 text-center">{getStageLabel(school.stage)}</td>
                    <td className="p-3 text-center font-mono">{school.classesCount}</td>
                    <td className="p-3 text-center font-mono font-bold">{cnt}</td>
                    <td className="p-3 text-center font-mono font-bold text-[#003366]">
                      {coveragePct}%
                    </td>
                    <td className="p-3 text-center font-mono font-bold text-red-600">{def}</td>
                    <td className="p-3 text-center font-mono font-bold text-emerald-600">{sur}</td>
                    <td className="p-3 text-center font-bold">{status}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-100 font-extrabold text-slate-900 border-t-2 border-slate-300">
                <tr>
                  <td className="p-3" colSpan={3}>
                    الإجمالي العام ({allReports.length} مدرسة)
                  </td>
                  <td className="p-3 text-center font-mono">{allTotals.classesCount}</td>
                  <td className="p-3 text-center font-mono">{allTotals.teachersCount}</td>
                  <td className="p-3 text-center font-mono text-[#003366]">{overallCoverage}%</td>
                  <td className="p-3 text-center font-mono text-red-700">{allTotals.deficit}</td>
                  <td className="p-3 text-center font-mono text-emerald-700">{allTotals.surplus}</td>
                  <td className="p-3 text-center">إجمالي الإدارة</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {/* Official Print Footer */}
        <div className="pt-6 border-t border-slate-200 grid grid-cols-3 gap-4 text-center text-[11px] font-bold text-slate-700">
          <div className="space-y-6">
            <div>مسؤول الإحصاء والتنسيق</div>
            <div className="text-slate-400">........................</div>
          </div>
          <div className="space-y-6">
            <div>رئيس قسم التنسيق</div>
            <div className="text-slate-400">........................</div>
          </div>
          <div className="space-y-6">
            <div>مدير عام الإدارة التعليمية</div>
            <div className="text-slate-400">........................</div>
          </div>
        </div>
      </div>
    </div>
  );
}
