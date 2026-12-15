import React, { useState, useEffect } from 'react';
import {
  School,
  Teacher,
  StageSubjectConfig,
  LeadershipMember,
  SchoolStaffMember,
} from './types';
import {
  INITIAL_SCHOOLS,
  INITIAL_TEACHERS,
  INITIAL_SUBJECTS,
  INITIAL_LEADERSHIP,
  INITIAL_SCHOOL_STAFF,
} from './utils/initialData';

import Dashboard from './components/Dashboard';
import UnifiedCensusForm from './components/UnifiedCensusForm';
import TeachersManager from './components/TeachersManager';
import SchoolsManager from './components/SchoolsManager';
import ExcelImporter from './components/ExcelImporter';
import ReportsView from './components/ReportsView';
import BackupRestore from './components/BackupRestore';
import SettingsView from './components/SettingsView';
import LeadershipManager from './components/LeadershipManager';
import SchoolPrincipalPortal from './components/SchoolPrincipalPortal';

import {
  LayoutDashboard,
  Users,
  School as SchoolIcon,
  FileBarChart2,
  UploadCloud,
  Database,
  Settings,
  Award,
  BookOpen,
  Lock,
  ShieldCheck,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';

export default function App() {
  const [schools, setSchools] = useState<School[]>(() => {
    const saved = localStorage.getItem('tansik_schools');
    const loaded = saved ? JSON.parse(saved) : INITIAL_SCHOOLS;

    let modified = false;
    const checked = loaded.map((s: School) => {
      if (!s.password || s.password === '123456') {
        modified = true;
        return {
          ...s,
          password: Math.floor(1000 + Math.random() * 9000).toString(),
        };
      }
      return s;
    });

    if (modified) {
      localStorage.setItem('tansik_schools', JSON.stringify(checked));
    }
    return checked;
  });

  const [teachers, setTeachers] = useState<Teacher[]>(() => {
    const saved = localStorage.getItem('tansik_teachers');
    return saved ? JSON.parse(saved) : INITIAL_TEACHERS;
  });

  const [stageSubjects, setStageSubjects] = useState<StageSubjectConfig>(() => {
    const saved = localStorage.getItem('tansik_subjects');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return {
          ...INITIAL_SUBJECTS,
          ...parsed,
          basic_education: parsed.basic_education || INITIAL_SUBJECTS.basic_education,
          secondary_technical:
            parsed.secondary_technical || INITIAL_SUBJECTS.secondary_technical,
          languages: parsed.languages || INITIAL_SUBJECTS.languages,
        };
      } catch {
        return INITIAL_SUBJECTS;
      }
    }
    return INITIAL_SUBJECTS;
  });

  const [customReports, setCustomReports] = useState<Record<string, any>>(() => {
    const saved = localStorage.getItem('tansik_custom_reports');
    return saved ? JSON.parse(saved) : {};
  });

  const [leadership, setLeadership] = useState<LeadershipMember[]>(() => {
    const saved = localStorage.getItem('tansik_leadership');
    return saved ? JSON.parse(saved) : INITIAL_LEADERSHIP;
  });

  const [schoolStaff, setSchoolStaff] = useState<SchoolStaffMember[]>(() => {
    const saved = localStorage.getItem('tansik_school_staff');
    return saved ? JSON.parse(saved) : INITIAL_SCHOOL_STAFF;
  });

  const [portalMode, setPortalMode] = useState<
    'selection' | 'admin_login' | 'admin_dashboard' | 'principal_portal'
  >('selection');
  const [adminLoginPass, setAdminLoginPass] = useState('');
  const [adminLoginError, setAdminLoginError] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('tansik_schools', JSON.stringify(schools));
  }, [schools]);

  useEffect(() => {
    localStorage.setItem('tansik_teachers', JSON.stringify(teachers));
  }, [teachers]);

  useEffect(() => {
    localStorage.setItem('tansik_subjects', JSON.stringify(stageSubjects));
  }, [stageSubjects]);

  useEffect(() => {
    localStorage.setItem('tansik_custom_reports', JSON.stringify(customReports));
  }, [customReports]);

  useEffect(() => {
    localStorage.setItem('tansik_leadership', JSON.stringify(leadership));
  }, [leadership]);

  useEffect(() => {
    localStorage.setItem('tansik_school_staff', JSON.stringify(schoolStaff));
  }, [schoolStaff]);

  // Handlers
  const handleAddSchool = (newSch: Omit<School, 'id' | 'createdAt'>) => {
    const password =
      newSch.password || Math.floor(1000 + Math.random() * 9000).toString();
    const created: School = {
      ...newSch,
      password,
      id: `school_${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setSchools((prev) => [...prev, created]);
  };

  const handleUpdateSchool = (id: string, updates: Partial<School>) => {
    setSchools((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
  };

  const handleDeleteSchool = (id: string) => {
    setSchools((prev) => prev.filter((s) => s.id !== id));
    setTeachers((prev) => prev.filter((t) => t.schoolId !== id));
    setLeadership((prev) => prev.filter((l) => l.schoolId !== id));
    setSchoolStaff((prev) => prev.filter((s) => s.schoolId !== id));
  };

  const handleAddTeacher = (newTeacher: Omit<Teacher, 'id' | 'updatedAt'>) => {
    const created: Teacher = {
      ...newTeacher,
      id: `teacher_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      updatedAt: new Date().toISOString(),
    };
    setTeachers((prev) => [...prev, created]);
  };

  const handleUpdateTeacher = (id: string, updates: Partial<Teacher>) => {
    setTeachers((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, ...updates, updatedAt: new Date().toISOString() } : t
      )
    );
  };

  const handleDeleteTeacher = (id: string) => {
    setTeachers((prev) => prev.filter((t) => t.id !== id));
  };

  const handleClearAllTeachers = () => {
    setTeachers([]);
  };

  const handleImportTeachers = (newTeachers: Omit<Teacher, 'id' | 'updatedAt'>[]) => {
    const created = newTeachers.map((t, idx) => ({
      ...t,
      id: `teacher_${Date.now()}_${idx}`,
      updatedAt: new Date().toISOString(),
    }));
    setTeachers((prev) => [...prev, ...created]);
  };

  const handleAddLeadership = (newMember: Omit<LeadershipMember, 'id'>) => {
    setLeadership((prev) => [
      ...prev,
      { ...newMember, id: `lead_${Date.now()}_${Math.random().toString(36).slice(2, 5)}` },
    ]);
  };

  const handleUpdateLeadership = (id: string, updates: Partial<LeadershipMember>) => {
    setLeadership((prev) => prev.map((l) => (l.id === id ? { ...l, ...updates } : l)));
  };

  const handleDeleteLeadership = (id: string) => {
    setLeadership((prev) => prev.filter((l) => l.id !== id));
  };

  const handleAddSchoolStaff = (newStaff: Omit<SchoolStaffMember, 'id' | 'updatedAt'>) => {
    setSchoolStaff((prev) => [
      ...prev,
      {
        ...newStaff,
        id: `staff_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        updatedAt: new Date().toISOString(),
      },
    ]);
  };

  const handleUpdateSchoolStaff = (updated: SchoolStaffMember) => {
    setSchoolStaff((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleDeleteSchoolStaff = (id: string) => {
    setSchoolStaff((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSaveCustomReport = (schoolId: string, report: any) => {
    setCustomReports((prev) => ({ ...prev, [schoolId]: report }));
  };

  const handleResetCustomReport = (schoolId: string) => {
    setCustomReports((prev) => {
      const next = { ...prev };
      delete next[schoolId];
      return next;
    });
  };

  const handleRestoreData = (data: any) => {
    if (data.schools) setSchools(data.schools);
    if (data.teachers) setTeachers(data.teachers);
    if (data.stageSubjects) setStageSubjects(data.stageSubjects);
    if (data.leadership) setLeadership(data.leadership);
    if (data.schoolStaff) setSchoolStaff(data.schoolStaff);
    if (data.customReports) setCustomReports(data.customReports);
  };

  const handleRestoreSchoolData = (
    schoolId: string,
    updatedSchool: School,
    newTeachers: Teacher[],
    newLeadership: LeadershipMember[],
    newSchoolStaff: SchoolStaffMember[]
  ) => {
    setSchools((prev) => prev.map((s) => (s.id === schoolId ? updatedSchool : s)));
    setTeachers((prev) => [...prev.filter((t) => t.schoolId !== schoolId), ...newTeachers]);
    setLeadership((prev) => [...prev.filter((l) => l.schoolId !== schoolId), ...newLeadership]);
    setSchoolStaff((prev) => [...prev.filter((s) => s.schoolId !== schoolId), ...newSchoolStaff]);
  };

  const handleResetDefaults = () => {
    localStorage.removeItem('tansik_schools');
    localStorage.removeItem('tansik_teachers');
    localStorage.removeItem('tansik_subjects');
    localStorage.removeItem('tansik_leadership');
    localStorage.removeItem('tansik_school_staff');
    localStorage.removeItem('tansik_custom_reports');
    setSchools(INITIAL_SCHOOLS);
    setTeachers(INITIAL_TEACHERS);
    setStageSubjects(INITIAL_SUBJECTS);
    setLeadership(INITIAL_LEADERSHIP);
    setSchoolStaff(INITIAL_SCHOOL_STAFF);
    setCustomReports({});
  };

  const menuItems = [
    { id: 'dashboard', label: 'لوحة المؤشرات', icon: LayoutDashboard },
    { id: 'census', label: 'حصر العجز والزيادة للمراحل', icon: BookOpen },
    { id: 'teachers', label: 'تقرير العاملين', icon: Users },
    { id: 'leadership', label: 'بيانات القيادة المدرسية', icon: Award },
    { id: 'schools', label: 'إدارة المدارس', icon: SchoolIcon },
    { id: 'import', label: 'استيراد Excel', icon: UploadCloud },
    { id: 'reports', label: 'التقارير الرسمية', icon: FileBarChart2 },
    { id: 'backup', label: 'النسخ الاحتياطي', icon: Database },
    { id: 'settings', label: 'الإعدادات والأمان', icon: Settings },
  ];

  // 1. Portal Selection Landing
  if (portalMode === 'selection') {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-right" dir="rtl">
        <div className="max-w-3xl w-full space-y-8">
          <div className="text-center space-y-2">
            <h1 className="text-2xl md:text-3xl font-black text-[#003366]">
              منصة تنسيق أبو حماد التعليمية
            </h1>
            <p className="text-sm text-slate-600">
              النظام المركزي لإدارة وحصر العجز والزيادة للمعلمين والكوادر المدرسية
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <button
              onClick={() => setPortalMode('admin_login')}
              className="bg-white hover:border-[#003366] border border-slate-200 rounded-3xl p-8 text-right shadow-sm hover:shadow-md transition-all space-y-4 cursor-pointer"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#003366] text-white flex items-center justify-center">
                <ShieldCheck size={24} />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">بوابة الإدارة العامة</h2>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  الدخول لمدير عام التنسيق ومسؤولي الإحصاء لإدارة المدارس، حساب العجز والزيادة، واستخراج التقارير.
                </p>
              </div>
              <div className="text-xs font-bold text-[#003366]">دخول الإدارة ←</div>
            </button>

            <button
              onClick={() => setPortalMode('principal_portal')}
              className="bg-white hover:border-amber-600 border border-slate-200 rounded-3xl p-8 text-right shadow-sm hover:shadow-md transition-all space-y-4 cursor-pointer"
            >
              <div className="w-12 h-12 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center">
                <SchoolIcon size={24} />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">بوابة مدير المدرسة</h2>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  تسجيل وتحديث بيانات المعلمين والإداريين ومشرفي النشاط والقيادات وطباعة تقرير المدرسة.
                </p>
              </div>
              <div className="text-xs font-bold text-amber-700">دخول المدرسة ←</div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. Admin Login Screen
  if (portalMode === 'admin_login') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-xs text-right" dir="rtl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden"
        >
          <div className="p-6 bg-[#003366] text-white text-center space-y-2">
            <div className="mx-auto w-12 h-12 bg-white/10 rounded-full border border-white/20 flex items-center justify-center text-amber-400">
              <Lock size={22} />
            </div>
            <h2 className="font-extrabold text-base md:text-lg">تسجيل الدخول لبوابة الإدارة العامة</h2>
            <p className="text-[11px] text-blue-100 opacity-80">مدير عام التنسيق • إدارة أبو حماد التعليمية</p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const savedAdminPass = localStorage.getItem('tansik_admin_password') || 'admin123';
              if (adminLoginPass === savedAdminPass) {
                setPortalMode('admin_dashboard');
                setAdminLoginError('');
              } else {
                setAdminLoginError('الرمز السري غير صحيح! يرجى إدخال الرقم الصحيح.');
              }
            }}
            className="p-6 space-y-4"
          >
            {adminLoginError && (
              <div className="p-3 bg-red-50 border border-red-100 text-red-600 rounded-xl font-bold">
                {adminLoginError}
              </div>
            )}

            <div>
              <label className="text-slate-600 block mb-1 font-bold">الرمز السري للإدارة العامة *</label>
              <input
                type="password"
                required
                placeholder="أدخل الرمز السري المعتمد"
                value={adminLoginPass}
                onChange={(e) => setAdminLoginPass(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-center font-mono text-lg tracking-widest focus:border-blue-500"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2.5 bg-[#003366] hover:bg-blue-950 text-white font-bold rounded-xl transition-all cursor-pointer"
              >
                دخول لوحة التحكم
              </button>
              <button
                type="button"
                onClick={() => {
                  setPortalMode('selection');
                  setAdminLoginPass('');
                  setAdminLoginError('');
                }}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl transition-all cursor-pointer"
              >
                رجوع
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    );
  }

  // 3. Principal Portal
  if (portalMode === 'principal_portal') {
    return (
      <SchoolPrincipalPortal
        schools={schools}
        teachers={teachers}
        leadership={leadership}
        schoolStaff={schoolStaff}
        stageSubjects={stageSubjects}
        customReports={customReports}
        onUpdateSchool={handleUpdateSchool}
        onAddTeacher={handleAddTeacher}
        onUpdateTeacher={(t) => handleUpdateTeacher(t.id, t)}
        onDeleteTeacher={handleDeleteTeacher}
        onAddLeadership={handleAddLeadership}
        onUpdateLeadership={handleUpdateLeadership}
        onDeleteLeadership={handleDeleteLeadership}
        onAddSchoolStaff={handleAddSchoolStaff}
        onUpdateSchoolStaff={handleUpdateSchoolStaff}
        onDeleteSchoolStaff={handleDeleteSchoolStaff}
        onLogout={() => setPortalMode('selection')}
        onRestoreSchoolData={handleRestoreSchoolData}
      />
    );
  }

  // 4. Admin Dashboard
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row text-right" dir="rtl">
      {/* Sidebar */}
      <aside className="w-full lg:w-72 bg-white border-b lg:border-b-0 lg:border-l border-slate-200 shrink-0 print:hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h1 className="font-black text-[#003366] text-base">تنسيق أبو حماد</h1>
            <p className="text-[11px] text-slate-500">إدارة أبو حماد التعليمية</p>
          </div>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-lg bg-slate-100 text-slate-700"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        <nav className={`p-3 space-y-1 ${mobileMenuOpen ? 'block' : 'hidden lg:block'}`}>
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-right px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-3 cursor-pointer ${
                  active
                    ? 'bg-[#003366] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-slate-100">
            <button
              onClick={() => {
                setPortalMode('selection');
                setAdminLoginPass('');
              }}
              className="w-full text-right px-4 py-2.5 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 flex items-center gap-3 cursor-pointer"
            >
              <LogOut size={16} />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
        {activeTab === 'dashboard' && (
          <Dashboard
            schools={schools}
            teachers={teachers}
            stageSubjects={stageSubjects}
            customReports={customReports}
            schoolStaff={schoolStaff}
            leadership={leadership}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'census' && (
          <UnifiedCensusForm
            schools={schools}
            teachers={teachers}
            stageSubjects={stageSubjects}
            customReports={customReports}
            schoolStaff={schoolStaff}
            onSaveCustomReport={handleSaveCustomReport}
            onResetCustomReport={handleResetCustomReport}
          />
        )}

        {activeTab === 'teachers' && (
          <TeachersManager
            teachers={teachers}
            schools={schools}
            schoolStaff={schoolStaff}
            onAddTeacher={handleAddTeacher}
            onUpdateTeacher={handleUpdateTeacher}
            onDeleteTeacher={handleDeleteTeacher}
            onClearAllTeachers={handleClearAllTeachers}
          />
        )}

        {activeTab === 'leadership' && (
          <LeadershipManager
            leadership={leadership}
            schools={schools}
            onAddLeadership={handleAddLeadership}
            onUpdateLeadership={handleUpdateLeadership}
            onDeleteLeadership={handleDeleteLeadership}
          />
        )}

        {activeTab === 'schools' && (
          <SchoolsManager
            schools={schools}
            onAddSchool={handleAddSchool}
            onUpdateSchool={handleUpdateSchool}
            onDeleteSchool={handleDeleteSchool}
          />
        )}

        {activeTab === 'import' && (
          <ExcelImporter schools={schools} onImportTeachers={handleImportTeachers} />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            schools={schools}
            teachers={teachers}
            stageSubjects={stageSubjects}
            customReports={customReports}
            schoolStaff={schoolStaff}
          />
        )}

        {activeTab === 'backup' && (
          <BackupRestore
            schools={schools}
            teachers={teachers}
            stageSubjects={stageSubjects}
            leadership={leadership}
            schoolStaff={schoolStaff}
            customReports={customReports}
            onRestoreData={handleRestoreData}
            onResetDefaults={handleResetDefaults}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            schools={schools}
            stageSubjects={stageSubjects}
            onUpdateStageSubjects={setStageSubjects}
            onAddSchool={handleAddSchool}
            onUpdateSchool={handleUpdateSchool}
            onDeleteSchool={handleDeleteSchool}
          />
        )}
      </main>
    </div>
  );
}
