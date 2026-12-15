import React, { useState } from 'react';
import {
  School,
  Teacher,
  StageSubjectConfig,
  SchoolStaffMember,
  getCoreStage,
  getStageLabel,
} from '../types';
import { generateSchoolReport } from '../utils/initialData';
import { exportElementToPDF } from '../utils/pdfHelper';
import { FileBarChart2, Download, Printer, Loader2 } from 'lucide-react';

interface ReportsViewProps {
  schools: School[];
  teachers: Teacher[];
  stageSubjects: StageSubjectConfig;
  customReports?: Record<string, any>;
  schoolStaff?: SchoolStaffMember[];
}

export default function ReportsView({
  schools,
  teachers,
  stageSubjects,
  customReports = {},
  schoolStaff = [],
}: ReportsViewProps) {
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>(schools[0]?.id || 'all');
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
        schoolStaff
      )
    : null;

  const allReports = schools.map((sch) => ({
    school: sch,
    report:
      (customReports && customReports[sch.id]) ||
      generateSchoolReport(
        sch,
        teachers,
        stageSubjects[sch.stage] || stageSubjects[getCoreStage(sch.stage)] || [],
        schoolStaff
      ),
  }));

  const handleExportPDF = async () => {
    setPdfStatus('rendering');
    try {
      const name = activeSchool ? `تقرير_${activeSchool.name}` : 'التقرير_العام_للإدارة';
      await exportElementToPDF('admin-report-printable', name);
    } finally {
      setPdfStatus('idle');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h2 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
            <FileBarChart2 size={20} className="text-[#003366]" />
            <span>التقارير الرسمية للعجز والزيادة</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            استعراض وطباعة تقارير الأنصبة والاحتياج لكل مدرسة أو على مستوى الإدارة
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedSchoolId}
            onChange={(e) => setSelectedSchoolId(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
          >
            <option value="all">التقرير المجمع لجميع المدارس</option>
            {schools.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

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
            onClick={() => window.print()}
            className="px-4 py-2 bg-[#003366] hover:bg-blue-950 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
          >
            <Printer size={14} />
            <span>طباعة</span>
          </button>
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
            <p className="text-amber-700">إدارة أبو حماد التعليمية • قسم التنسيق</p>
          </div>
          <div className="text-center">
            <h3 className="font-black text-base text-slate-900">
              {activeSchool ? `تقرير العجز والزيادة - ${activeSchool.name}` : 'التقرير الإحصائي المجمع للمدارس'}
            </h3>
            {activeSchool && (
              <p className="text-slate-500 mt-1">
                المرحلة: {getStageLabel(activeSchool.stage)} · الفصول: {activeSchool.classesCount}
              </p>
            )}
          </div>
          <div className="font-mono text-slate-500">
            {new Date().toLocaleDateString('ar-EG')}
          </div>
        </div>

        {activeSchool && singleReport ? (
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-right divide-y divide-slate-200 border border-slate-200">
              <thead className="bg-slate-50 text-slate-700 font-bold">
                <tr>
                  <th className="p-3">المادة الدراسية</th>
                  <th className="p-3 text-center">النصاب للفصل</th>
                  <th className="p-3 text-center">المطلوب</th>
                  <th className="p-3 text-center">المعلمون</th>
                  <th className="p-3 text-center">المتاح</th>
                  <th className="p-3 text-center">عجز (معلم)</th>
                  <th className="p-3 text-center">زيادة (معلم)</th>
                  <th className="p-3 text-center">الموقف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {singleReport.subjects.map((sub: any, idx: number) => (
                  <tr key={idx}>
                    <td className="p-3 font-bold">{sub.subjectName}</td>
                    <td className="p-3 text-center font-mono">{sub.quotaPerClass}</td>
                    <td className="p-3 text-center font-mono">{sub.required}</td>
                    <td className="p-3 text-center font-mono">{sub.teachersCount}</td>
                    <td className="p-3 text-center font-mono">{sub.totalAvailable}</td>
                    <td className="p-3 text-center font-mono text-red-600 font-bold">{sub.deficitTeachers}</td>
                    <td className="p-3 text-center font-mono text-emerald-600 font-bold">{sub.surplusTeachers}</td>
                    <td className="p-3 text-center font-bold">{sub.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-right divide-y divide-slate-200 border border-slate-200">
              <thead className="bg-slate-50 text-slate-700 font-bold">
                <tr>
                  <th className="p-3">المدرسة</th>
                  <th className="p-3 text-center">الكود</th>
                  <th className="p-3 text-center">المرحلة</th>
                  <th className="p-3 text-center">الفصول</th>
                  <th className="p-3 text-center">المعلمون</th>
                  <th className="p-3 text-center">إجمالي العجز (معلمين)</th>
                  <th className="p-3 text-center">إجمالي الزيادة (معلمين)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allReports.map(({ school, report }) => {
                  const def = report.subjects.reduce((a: number, b: any) => a + (b.deficitTeachers || 0), 0);
                  const sur = report.subjects.reduce((a: number, b: any) => a + (b.surplusTeachers || 0), 0);
                  const cnt = teachers.filter((t) => t.schoolId === school.id).length;
                  return (
                    <tr key={school.id}>
                      <td className="p-3 font-bold text-slate-800">{school.name}</td>
                      <td className="p-3 text-center font-mono">{school.code}</td>
                      <td className="p-3 text-center">{getStageLabel(school.stage)}</td>
                      <td className="p-3 text-center font-mono">{school.classesCount}</td>
                      <td className="p-3 text-center font-mono font-bold">{cnt}</td>
                      <td className="p-3 text-center font-mono font-bold text-red-600">{def}</td>
                      <td className="p-3 text-center font-mono font-bold text-emerald-600">{sur}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
