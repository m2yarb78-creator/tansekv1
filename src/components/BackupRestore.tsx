import React, { useRef, useState } from 'react';
import {
  School,
  Teacher,
  StageSubjectConfig,
  LeadershipMember,
  SchoolStaffMember,
} from '../types';
import { Database, Download, Upload, RotateCcw, CheckCircle2, AlertCircle } from 'lucide-react';

interface BackupRestoreProps {
  schools: School[];
  teachers: Teacher[];
  stageSubjects: StageSubjectConfig;
  leadership: LeadershipMember[];
  schoolStaff: SchoolStaffMember[];
  customReports: Record<string, any>;
  onRestoreData: (data: any) => void;
  onResetDefaults: () => void;
}

export default function BackupRestore({
  schools,
  teachers,
  stageSubjects,
  leadership,
  schoolStaff,
  customReports,
  onRestoreData,
  onResetDefaults,
}: BackupRestoreProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExportBackup = (format: 'json' | 'abhm') => {
    const payload = {
      type: 'tansik_full_backup',
      version: '1.2.0',
      exportedAt: new Date().toISOString(),
      schools,
      teachers,
      stageSubjects,
      leadership,
      schoolStaff,
      customReports,
    };

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(payload, null, 2));
    const anchor = document.createElement('a');
    anchor.setAttribute('href', dataStr);
    anchor.setAttribute('download', `Tansik_Full_Backup_${new Date().toISOString().split('T')[0]}.${format}`);
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setStatusMsg({ text: 'تم تنزيل النسخة الاحتياطية الشاملة بنجاح!', type: 'success' });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(String(evt.target?.result || ''));
        if (!parsed.schools && !parsed.teachers) {
          setStatusMsg({ text: 'ملف النسخة الاحتياطية غير صالح.', type: 'error' });
          return;
        }
        onRestoreData(parsed);
        setStatusMsg({ text: 'تمت استعادة كافة البيانات بنجاح ومزامنتها!', type: 'success' });
      } catch {
        setStatusMsg({ text: 'فشل في قراءة ملف النسخة الاحتياطية.', type: 'error' });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
          <Database size={20} className="text-[#003366]" />
          <span>النسخ الاحتياطي واستعادة قاعدة البيانات</span>
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          تصدير واستيراد نسخة كاملة من بيانات المدارس والمعلمين والقيادات والكوادر الإدارية
        </p>
      </div>

      {statusMsg && (
        <div
          className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 border ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {statusMsg.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h3 className="font-extrabold text-slate-800 text-sm">تصدير نسخة احتياطية شاملة</h3>
          <div className="bg-slate-50 rounded-xl p-4 space-y-2 border border-slate-100">
            <div className="flex justify-between"><span>المدارس:</span><strong className="font-mono">{schools.length}</strong></div>
            <div className="flex justify-between"><span>المعلمون:</span><strong className="font-mono">{teachers.length}</strong></div>
            <div className="flex justify-between"><span>القيادات المدرسية:</span><strong className="font-mono">{leadership.length}</strong></div>
            <div className="flex justify-between"><span>الكادر الإداري والخدمات:</span><strong className="font-mono">{schoolStaff.length}</strong></div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => handleExportBackup('abhm')}
              className="flex-1 py-2.5 bg-[#003366] hover:bg-blue-950 text-white font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download size={14} />
              <span>تصدير (.abhm)</span>
            </button>
            <button
              onClick={() => handleExportBackup('json')}
              className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download size={14} />
              <span>تصدير (.json)</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h3 className="font-extrabold text-slate-800 text-sm">استعادة أو تهيئة البيانات</h3>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.abhm"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-6 border-2 border-dashed border-slate-300 hover:border-[#003366] rounded-xl flex flex-col items-center justify-center gap-2 bg-slate-50/50 cursor-pointer"
          >
            <Upload size={22} className="text-[#003366]" />
            <span className="font-bold text-slate-700">رفع ملف نسخة احتياطية (.abhm / .json)</span>
          </button>

          {confirmReset ? (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between gap-2">
              <span className="font-bold text-red-700">تأكيد استعادة البيانات الافتراضية الأولية؟</span>
              <div className="flex gap-1.5">
                <button
                  onClick={() => {
                    onResetDefaults();
                    setConfirmReset(false);
                    setStatusMsg({ text: 'تمت استعادة البيانات الافتراضية ومزامنتها بنجاح.', type: 'success' });
                  }}
                  className="px-3 py-1.5 bg-red-600 text-white font-bold rounded-lg cursor-pointer"
                >
                  تأكيد
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 bg-white text-slate-700 font-bold rounded-lg border border-slate-200 cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setConfirmReset(true)}
              className="w-full py-2.5 bg-red-50 hover:bg-red-100 text-red-700 font-bold rounded-xl flex items-center justify-center gap-1.5 border border-red-200 cursor-pointer"
            >
              <RotateCcw size={14} />
              <span>استعادة البيانات الافتراضية الأولية</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
