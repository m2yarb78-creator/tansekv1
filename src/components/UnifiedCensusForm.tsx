import React, { useState, useEffect } from 'react';
import {
  School,
  Teacher,
  StageSubjectConfig,
  SchoolStaffMember,
  getCoreStage,
  getStageLabel,
} from '../types';
import { generateSchoolReport } from '../utils/initialData';
import DecimalInput from './DecimalInput';
import { BookOpen, Save, RotateCcw, CheckCircle2 } from 'lucide-react';

interface UnifiedCensusFormProps {
  schools: School[];
  teachers: Teacher[];
  stageSubjects: StageSubjectConfig;
  customReports: Record<string, any>;
  schoolStaff?: SchoolStaffMember[];
  onSaveCustomReport: (schoolId: string, report: any) => void;
  onResetCustomReport: (schoolId: string) => void;
}

export default function UnifiedCensusForm({
  schools,
  teachers,
  stageSubjects,
  customReports,
  schoolStaff = [],
  onSaveCustomReport,
  onResetCustomReport,
}: UnifiedCensusFormProps) {
  const [selectedStage, setSelectedStage] = useState<'all' | 'primary' | 'preparatory' | 'secondary'>('all');
  const filteredSchools =
    selectedStage === 'all'
      ? schools
      : schools.filter((s) => getCoreStage(s.stage) === selectedStage);

  const [selectedSchoolId, setSelectedSchoolId] = useState<string>(schools[0]?.id || '');
  const activeSchool =
    filteredSchools.find((s) => s.id === selectedSchoolId) || filteredSchools[0] || null;

  const [reportData, setReportData] = useState<any>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!activeSchool) {
      setReportData(null);
      return;
    }
    if (customReports && customReports[activeSchool.id]) {
      setReportData(JSON.parse(JSON.stringify(customReports[activeSchool.id])));
    } else {
      const currentStageSubjects =
        stageSubjects[activeSchool.stage] ||
        stageSubjects[getCoreStage(activeSchool.stage)] ||
        [];
      setReportData(
        generateSchoolReport(activeSchool, teachers, currentStageSubjects, schoolStaff)
      );
    }
  }, [activeSchool?.id, schools, teachers, stageSubjects, customReports, schoolStaff]);

  const handleRecalculate = () => {
    if (!activeSchool) return;
    onResetCustomReport(activeSchool.id);
    const currentStageSubjects =
      stageSubjects[activeSchool.stage] ||
      stageSubjects[getCoreStage(activeSchool.stage)] ||
      [];
    setReportData(generateSchoolReport(activeSchool, teachers, currentStageSubjects, schoolStaff));
  };

  const handleSubjectChange = (index: number, field: string, value: number) => {
    if (!reportData) return;
    const updatedSubjects = [...reportData.subjects];
    const row = { ...updatedSubjects[index], [field]: value };

    if (field === 'teachersCount' || field === 'totalAvailable' || field === 'required') {
      const diff = (Number(row.totalAvailable) || 0) - (Number(row.required) || 0);
      row.deficit = diff < 0 ? Math.abs(diff) : 0;
      row.surplus = diff > 0 ? diff : 0;
      const quota = 18;
      row.deficitTeachers = row.deficit > 0 ? Math.ceil(row.deficit / quota) : 0;
      row.surplusTeachers = row.surplus > 0 ? Math.floor(row.surplus / quota) : 0;
      row.status = row.deficit > 0 ? 'عجز' : row.surplusTeachers > 0 ? 'زيادة' : 'كفاية';
    }

    updatedSubjects[index] = row;
    setReportData({ ...reportData, subjects: updatedSubjects });
  };

  const handleSave = () => {
    if (!activeSchool || !reportData) return;
    onSaveCustomReport(activeSchool.id, reportData);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
            <BookOpen size={20} className="text-[#003366]" />
            <span>حصر العجز والزيادة للمراحل التعليمية</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            احتساب تلقائي للأنصبة المطلوبة والمتاحة وإمكانية التعديل والاعتماد لكل مدرسة
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleRecalculate}
            disabled={!activeSchool}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RotateCcw size={14} />
            <span>إعادة الحساب التلقائي</span>
          </button>
          <button
            onClick={handleSave}
            disabled={!activeSchool || !reportData}
            className="px-4 py-2 bg-[#003366] hover:bg-blue-950 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Save size={14} />
            <span>اعتماد وحفظ التقرير</span>
          </button>
        </div>
      </div>

      {savedNotice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 size={16} />
          <span>تم اعتماد وحفظ حصر العجز والزيادة للمدرسة بنجاح!</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row gap-3 items-center justify-between text-xs">
        <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl">
          {(
            [
              { id: 'all', label: 'كل المراحل' },
              { id: 'primary', label: 'الابتدائي' },
              { id: 'preparatory', label: 'الإعدادي' },
              { id: 'secondary', label: 'الثانوي' },
            ] as const
          ).map((st) => (
            <button
              key={st.id}
              onClick={() => setSelectedStage(st.id)}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                selectedStage === st.id
                  ? 'bg-[#003366] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <select
          value={activeSchool?.id || ''}
          onChange={(e) => setSelectedSchoolId(e.target.value)}
          className="w-full md:w-96 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 outline-none"
        >
          {filteredSchools.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({getStageLabel(s.stage)} - {s.classesCount} فصل)
            </option>
          ))}
        </select>
      </div>

      {activeSchool && reportData ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap justify-between items-center border-b border-slate-100 pb-3 text-xs">
            <div className="font-extrabold text-slate-800 text-sm">{activeSchool.name}</div>
            <div className="text-slate-500 font-bold">
              المرحلة: {getStageLabel(activeSchool.stage)} · الفصول:{' '}
              <span className="font-mono text-[#003366]">{activeSchool.classesCount}</span>
            </div>
          </div>

          <div className="overflow-x-auto text-xs">
            <table className="w-full text-right divide-y divide-slate-100">
              <thead className="bg-slate-50 text-slate-600 font-bold">
                <tr>
                  <th className="p-3">المادة الدراسية</th>
                  <th className="p-3 text-center">نصاب الفصل</th>
                  <th className="p-3 text-center">الحصص المطلوبة</th>
                  <th className="p-3 text-center">عدد المعلمين</th>
                  <th className="p-3 text-center">الحصص المتاحة</th>
                  <th className="p-3 text-center">العجز (معلم)</th>
                  <th className="p-3 text-center">الزيادة (معلم)</th>
                  <th className="p-3 text-center">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reportData.subjects.map((sub: any, idx: number) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="p-3 font-bold text-slate-800">{sub.subjectName}</td>
                    <td className="p-3 text-center font-mono">{sub.quotaPerClass}</td>
                    <td className="p-3 text-center font-mono font-bold">{sub.required}</td>
                    <td className="p-3 text-center">
                      <DecimalInput
                        value={sub.teachersCount}
                        step={1}
                        onChange={(val) => handleSubjectChange(idx, 'teachersCount', val)}
                        className="w-20 px-2 py-1 border border-slate-200 rounded text-center font-mono"
                      />
                    </td>
                    <td className="p-3 text-center">
                      <DecimalInput
                        value={sub.totalAvailable}
                        step={1}
                        onChange={(val) => handleSubjectChange(idx, 'totalAvailable', val)}
                        className="w-20 px-2 py-1 border border-slate-200 rounded text-center font-mono"
                      />
                    </td>
                    <td className="p-3 text-center font-mono font-bold text-red-600">
                      {sub.deficitTeachers || 0}
                    </td>
                    <td className="p-3 text-center font-mono font-bold text-emerald-600">
                      {sub.surplusTeachers || 0}
                    </td>
                    <td className="p-3 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${
                          sub.status === 'عجز'
                            ? 'bg-red-50 text-red-700'
                            : sub.status === 'زيادة'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {sub.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400">
          لا توجد مدارس مسجلة في هذه المرحلة.
        </div>
      )}
    </div>
  );
}
