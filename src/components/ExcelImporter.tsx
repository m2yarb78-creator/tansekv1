import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { School, Teacher } from '../types';
import { UploadCloud, Download, CheckCircle2, AlertCircle } from 'lucide-react';

interface ExcelImporterProps {
  schools: School[];
  onImportTeachers: (newTeachers: Omit<Teacher, 'id' | 'updatedAt'>[]) => void;
}

export default function ExcelImporter({ schools, onImportTeachers }: ExcelImporterProps) {
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>(schools[0]?.id || '');
  const [previewRows, setPreviewRows] = useState<Omit<Teacher, 'id' | 'updatedAt'>[]>([]);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const handleDownloadTemplate = () => {
    const templateData = [
      {
        الاسم: 'محمد أحمد علي',
        'الرقم القومي': '28801011300112',
        الكود: '509001',
        المادة: 'لغة عربية',
        'الدرجة الوظيفية': 'معلم أول',
        النصاب: 20,
        'الحصص الفعلية': 20,
        الحالة: 'أصلي',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'المعلمين');
    XLSX.writeFile(wb, 'نموذج_استيراد_المعلمين.xlsx');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const school = schools.find((s) => s.id === selectedSchoolId) || schools[0];
    if (!school) {
      setMessage({ text: 'يرجى إضافة مدرسة أولاً قبل استيراد المعلمين.', type: 'error' });
      return;
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = evt.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const rows = XLSX.utils.sheet_to_json<Record<string, any>>(workbook.Sheets[sheetName]);

        const mapped: Omit<Teacher, 'id' | 'updatedAt'>[] = rows
          .filter((r) => r['الاسم'] || r['name'])
          .map((r, idx) => ({
            name: String(r['الاسم'] || r['name'] || '').trim(),
            nationalId: String(r['الرقم القومي'] || r['nationalId'] || '').trim(),
            code: String(r['الكود'] || r['code'] || `IMP_${Date.now()}_${idx}`).trim(),
            subject: String(r['المادة'] || r['التخصص'] || r['subject'] || 'عام').trim(),
            schoolId: school.id,
            schoolName: school.name,
            jobDegree: String(r['الدرجة الوظيفية'] || r['jobDegree'] || 'معلم').trim(),
            legalQuota: Number(r['النصاب'] || r['legalQuota'] || 18),
            actualHours: Number(r['الحصص الفعلية'] || r['actualHours'] || 18),
            status: (['أصلي', 'منتدب كلي', 'منتدب جزئي'].includes(String(r['الحالة']))
              ? String(r['الحالة'])
              : 'أصلي') as 'أصلي' | 'منتدب كلي' | 'منتدب جزئي',
          }));

        setPreviewRows(mapped);
        setMessage({
          text: `تمت قراءة ${mapped.length} سجل معلم بنجاح. راجع البيانات ثم اضغط اعتماد الاستيراد.`,
          type: 'success',
        });
      } catch {
        setMessage({ text: 'تعذر قراءة ملف Excel، تأكد من سلامة الملف.', type: 'error' });
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleConfirmImport = () => {
    if (previewRows.length === 0) return;
    onImportTeachers(previewRows);
    setMessage({ text: `تم استيراد ${previewRows.length} معلم بنجاح لقاعدة البيانات!`, type: 'success' });
    setPreviewRows([]);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
            <UploadCloud size={20} className="text-[#003366]" />
            <span>استيراد بيانات المعلمين من Excel</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            رفع كشوف المعلمين بصيغة xlsx أو xls وإلحاقها مباشرة بالمدرسة المحددة
          </p>
        </div>
        <button
          onClick={handleDownloadTemplate}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
        >
          <Download size={14} />
          <span>تنزيل نموذج Excel</span>
        </button>
      </div>

      {message && (
        <div
          className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 border ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {message.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{message.text}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs">
        <div>
          <label className="block font-bold text-slate-700 mb-1.5">المدرسة المستهدفة للاستيراد:</label>
          <select
            value={selectedSchoolId}
            onChange={(e) => setSelectedSchoolId(e.target.value)}
            className="w-full md:w-96 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none"
          >
            {schools.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>

        <label className="block border-2 border-dashed border-slate-300 hover:border-[#003366] rounded-2xl p-8 text-center cursor-pointer transition-all bg-slate-50/50">
          <UploadCloud size={28} className="mx-auto text-[#003366] mb-2" />
          <span className="font-bold text-slate-700 block">اضغط لاختيار ملف Excel (.xlsx / .xls)</span>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileUpload}
            className="hidden"
          />
        </label>

        {previewRows.length > 0 && (
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <div className="flex justify-between items-center">
              <span className="font-bold text-slate-700">معاينة السجلات ({previewRows.length})</span>
              <button
                onClick={handleConfirmImport}
                className="px-4 py-2 bg-[#003366] hover:bg-blue-950 text-white font-bold rounded-xl cursor-pointer"
              >
                اعتماد وإضافة لقاعدة البيانات
              </button>
            </div>
            <div className="overflow-x-auto max-h-72 border border-slate-100 rounded-xl">
              <table className="w-full text-right text-xs divide-y divide-slate-100">
                <thead className="bg-slate-50 font-bold text-slate-600">
                  <tr>
                    <th className="p-2.5">الاسم</th>
                    <th className="p-2.5">الكود</th>
                    <th className="p-2.5">المادة</th>
                    <th className="p-2.5">الدرجة</th>
                    <th className="p-2.5">النصاب</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewRows.map((r, i) => (
                    <tr key={i}>
                      <td className="p-2.5 font-bold">{r.name}</td>
                      <td className="p-2.5 font-mono">{r.code}</td>
                      <td className="p-2.5">{r.subject}</td>
                      <td className="p-2.5">{r.jobDegree}</td>
                      <td className="p-2.5 font-mono">{r.legalQuota}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
