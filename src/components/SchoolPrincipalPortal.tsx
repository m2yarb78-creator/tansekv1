import React, { useState, useEffect, useRef } from 'react';
import {
  School,
  SchoolDirectoryEntry,
  Teacher,
  LeadershipMember,
  SchoolStaffMember,
  StaffRoleType,
  StageSubjectConfig,
  DefaultQuotasConfig,
  Instruction,
  SyncStatus,
  getStageLabel,
  getCoreStage,
} from '../types';
import {
  School as SchoolIcon,
  Users,
  Settings,
  Award,
  Save,
  Plus,
  Edit,
  Trash2,
  Search,
  ShieldCheck,
  LogOut,
  FileText,
  CheckCircle,
  AlertCircle,
  Info,
  Loader2,
  Printer,
  Download,
  Upload,
  Database,
  ShieldAlert,
  Megaphone,
  ArrowUpDown,
  Lock,
} from 'lucide-react';
import { motion } from 'motion/react';
import { generateSchoolReport } from '../utils/initialData';
import {
  exportElementToPDF,
  triggerPrintWithOrientation,
  PrintOrientation,
} from '../utils/pdfHelper';
import SyncStatusBadge from './SyncStatusBadge';

interface SchoolPrincipalPortalProps {
  schools: School[];
  directorySchools?: SchoolDirectoryEntry[];
  teachers: Teacher[];
  leadership: LeadershipMember[];
  schoolStaff: SchoolStaffMember[];
  stageSubjects?: StageSubjectConfig;
  defaultQuotas?: DefaultQuotasConfig;
  customReports?: Record<string, any>;
  instructions?: Instruction[];
  authenticatedSchoolId?: string | null;
  revocationNotice?: string;
  syncStatus?: SyncStatus;
  lastSyncedAt?: string | null;
  isOnline?: boolean;
  onSyncNow?: () => void;
  onAuthenticatePrincipal?: (
    schoolId: string,
    password: string
  ) => Promise<{ ok: true } | { ok: false; reason: string }>;
  onUpdateSchool: (id: string, school: Partial<School>) => void;
  onAddTeacher: (teacher: Omit<Teacher, 'id' | 'updatedAt'>) => void;
  onUpdateTeacher: (teacher: Teacher) => void;
  onDeleteTeacher: (id: string) => void;
  onAddLeadership: (member: Omit<LeadershipMember, 'id'>) => void;
  onUpdateLeadership: (id: string, member: Partial<LeadershipMember>) => void;
  onDeleteLeadership: (id: string) => void;
  onAddSchoolStaff: (newStaff: Omit<SchoolStaffMember, 'id' | 'updatedAt'>) => void;
  onUpdateSchoolStaff: (staff: SchoolStaffMember) => void;
  onDeleteSchoolStaff: (id: string) => void;
  onLogout: () => void;
  onRestoreSchoolData?: (
    schoolId: string,
    updatedSchool: School,
    newTeachers: Teacher[],
    newLeadership: LeadershipMember[],
    newSchoolStaff: SchoolStaffMember[]
  ) => void;
}

export default function SchoolPrincipalPortal({
  schools,
  directorySchools,
  teachers,
  leadership,
  schoolStaff,
  stageSubjects = {} as StageSubjectConfig,
  defaultQuotas,
  customReports = {},
  instructions = [],
  authenticatedSchoolId = null,
  revocationNotice = '',
  syncStatus = 'synced',
  lastSyncedAt = null,
  isOnline = true,
  onSyncNow,
  onAuthenticatePrincipal,
  onUpdateSchool,
  onAddTeacher,
  onUpdateTeacher,
  onDeleteTeacher,
  onAddLeadership,
  onUpdateLeadership,
  onDeleteLeadership,
  onAddSchoolStaff,
  onUpdateSchoolStaff,
  onDeleteSchoolStaff,
  onLogout,
  onRestoreSchoolData,
}: SchoolPrincipalPortalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectableSchools =
    directorySchools && directorySchools.length > 0 ? directorySchools : schools;

  // Login State
  const [isLoggedIn, setIsLoggedIn] = useState(Boolean(authenticatedSchoolId));
  const [selectedSchoolId, setSelectedSchoolId] = useState(authenticatedSchoolId || '');
  const [schoolSearch, setSchoolSearch] = useState('');
  const [showSchoolDropdown, setShowSchoolDropdown] = useState(false);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [activeSchool, setActiveSchool] = useState<School | null>(() =>
    authenticatedSchoolId
      ? schools.find((s) => s.id === authenticatedSchoolId) || null
      : null
  );

  // Dashboard tabs
  const [activeTab, setActiveTab] = useState<
    'settings' | 'staff' | 'leadership' | 'instructions' | 'reports' | 'backup'
  >('settings');
  const [staffRoleTab, setStaffRoleTab] = useState<StaffRoleType>('معلم');

  // Search/filter/sort in Principal tabs
  const [staffSearch, setStaffSearch] = useState('');
  const [teacherStatusFilter, setTeacherStatusFilter] = useState<string>('all');
  const [staffSortBy, setStaffSortBy] = useState<'name' | 'code' | 'hours'>('name');
  const [leadSearch, setLeadSearch] = useState('');
  const [leadPosFilter, setLeadPosFilter] = useState<string>('all');
  const [instSearch, setInstSearch] = useState('');
  const [instPriorityFilter, setInstPriorityFilter] = useState<string>('all');

  // Report controls
  const [reportSearch, setReportSearch] = useState('');
  const [reportStatusFilter, setReportStatusFilter] = useState('all');
  const [reportSortCol, setReportSortCol] = useState<'subjectName' | 'required' | 'deficitTeachers' | 'surplusTeachers'>('subjectName');
  const [reportSortDir, setReportSortDir] = useState<'asc' | 'desc'>('asc');
  const [printOrientation, setPrintOrientation] = useState<PrintOrientation>('portrait');

  // Toast
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  };

  // School settings fields
  const [academicYear, setAcademicYear] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [address, setAddress] = useState('');
  const [classesCount, setClassesCount] = useState(0);
  const [boysCount, setBoysCount] = useState(0);
  const [girlsCount, setGirlsCount] = useState(0);

  // Teacher Modal states
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [teacherName, setTeacherName] = useState('');
  const [teacherNationalId, setTeacherNationalId] = useState('');
  const [teacherCode, setTeacherCode] = useState('');
  const [teacherSubject, setTeacherSubject] = useState('');
  const [teacherJobDegree, setTeacherJobDegree] = useState('معلم');
  const [teacherLegalQuota, setTeacherLegalQuota] = useState(20);
  const [teacherActualHours, setTeacherActualHours] = useState(20);
  const [teacherStatus, setTeacherStatus] = useState<'أصلي' | 'منتدب كلي' | 'منتدب جزئي'>('أصلي');
  const [teacherTargetSchoolName, setTeacherTargetSchoolName] = useState('');
  const [teacherPhone, setTeacherPhone] = useState('');
  const [teacherAddress, setTeacherAddress] = useState('');
  const [teacherQualification, setTeacherQualification] = useState('');
  const [teacherBirthDate, setTeacherBirthDate] = useState('');
  const [teacherNotes, setTeacherNotes] = useState('');
  const [teacherFormError, setTeacherFormError] = useState('');

  // Staff Modal states
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [staffName, setStaffName] = useState('');
  const [staffNationalId, setStaffNationalId] = useState('');
  const [staffCode, setStaffCode] = useState('');
  const [staffJobTitle, setStaffJobTitle] = useState('');
  const [staffAddress, setStaffAddress] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffQualification, setStaffQualification] = useState('');
  const [staffBirthDate, setStaffBirthDate] = useState('');
  const [staffNotes, setStaffNotes] = useState('');
  const [staffFormError, setStaffFormError] = useState('');

  // Leadership Modal states
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [editingLeadId, setEditingLeadId] = useState<string | null>(null);
  const [leadName, setLeadName] = useState('');
  const [leadPosition, setLeadPosition] = useState<'مدير مدرسة' | 'وكيل'>('مدير مدرسة');
  const [leadNationalId, setLeadNationalId] = useState('');
  const [leadCode, setLeadCode] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadDecision, setLeadDecision] = useState('');

  const [pdfStatus, setPdfStatus] = useState<'idle' | 'rendering'>('idle');

  // Sync external authenticatedSchoolId / schools list updates
  useEffect(() => {
    if (authenticatedSchoolId) {
      setSelectedSchoolId(authenticatedSchoolId);
      setIsLoggedIn(true);
      const matched = schools.find((s) => s.id === authenticatedSchoolId);
      if (matched) {
        setActiveSchool(matched);
      } else {
        const dirEntry = selectableSchools.find((d) => d.id === authenticatedSchoolId);
        if (dirEntry) {
          setActiveSchool({
            id: dirEntry.id,
            code: dirEntry.code,
            name: dirEntry.name,
            stage: dirEntry.stage,
            type: dirEntry.type,
            classesCount: 1,
            classesPerGrade: {},
            academicYear: '2025/2026',
            createdAt: new Date().toISOString(),
          });
        }
      }
    } else if (revocationNotice) {
      setIsLoggedIn(false);
      setActiveSchool(null);
      setLoginError(revocationNotice);
    }
  }, [authenticatedSchoolId, revocationNotice, schools]);

  useEffect(() => {
    if (activeSchool) {
      const latest = schools.find((s) => s.id === activeSchool.id);
      if (latest) {
        setActiveSchool(latest);
        setSchoolName(latest.name);
        setAcademicYear(latest.academicYear || '2025/2026');
        setAddress(latest.address || '');
        setClassesCount(latest.classesCount || 0);
        setBoysCount(latest.studentBoysCount ?? latest.boysCount ?? 0);
        setGirlsCount(latest.studentGirlsCount ?? latest.girlsCount ?? 0);
      }
    }
  }, [schools, activeSchool?.id]);

  const filteredSchools = selectableSchools.filter(
    (s) =>
      s.name.toLowerCase().includes(schoolSearch.toLowerCase()) ||
      s.code.includes(schoolSearch)
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSchoolId) {
      setLoginError('يرجى اختيار المدرسة أولاً!');
      return;
    }

    if (onAuthenticatePrincipal) {
      setIsLoggingIn(true);
      setLoginError('');
      try {
        const res = await onAuthenticatePrincipal(selectedSchoolId, password);
        if (res.ok) {
          const sch =
            schools.find((s) => s.id === selectedSchoolId) ||
            (() => {
              const dir = selectableSchools.find((d) => d.id === selectedSchoolId);
              if (!dir) return null;
              return {
                id: dir.id,
                code: dir.code,
                name: dir.name,
                stage: dir.stage,
                type: dir.type,
                classesCount: 1,
                classesPerGrade: {},
                academicYear: '2025/2026',
                createdAt: new Date().toISOString(),
              } as School;
            })();
          if (sch) setActiveSchool(sch);
          setIsLoggedIn(true);
          showToast(`تم تسجيل الدخول بنجاح والمزامنة اللحظية لـ ${sch?.name || ''}`);
        } else {
          setLoginError('reason' in res ? res.reason : 'الرقم السري غير صحيح!');
        }
      } finally {
        setIsLoggingIn(false);
      }
      return;
    }

    // Local fallback if used standalone
    const school = schools.find((s) => s.id === selectedSchoolId);
    if (!school) {
      setLoginError('المدرسة المحددة غير موجودة!');
      return;
    }
    const correctPassword = school.password || '123456';
    if (password === correctPassword) {
      setActiveSchool(school);
      setIsLoggedIn(true);
      setLoginError('');
      showToast(`تم تسجيل الدخول بنجاح لـ ${school.name}`);
    } else {
      setLoginError('الرقم السري غير صحيح! يرجى مراجعة إدارة التنسيق.');
    }
  };

  const handleSaveSettings = () => {
    if (!activeSchool) return;
    if (!schoolName.trim()) {
      showToast('اسم المدرسة مطلوب!', 'error');
      return;
    }
    const boys = Number(boysCount) || 0;
    const girls = Number(girlsCount) || 0;
    onUpdateSchool(activeSchool.id, {
      name: schoolName.trim(),
      academicYear: academicYear.trim(),
      address: address.trim(),
      classesCount: Number(classesCount) || activeSchool.classesCount,
      boysCount: boys,
      girlsCount: girls,
      studentBoysCount: boys,
      studentGirlsCount: girls,
      studentTotalCount: boys + girls,
    });
    showToast('تم حفظ وإرسال الإعدادات بنجاح إلى الإدارة!');
  };

  const activeTeachers = teachers.filter((t) => t.schoolId === activeSchool?.id);
  const activeStaff = schoolStaff.filter((s) => s.schoolId === activeSchool?.id);
  const activeLeadership = leadership.filter((l) => l.schoolId === activeSchool?.id);

  const visibleInstructions = instructions.filter((inst) => {
    if (!inst.isActive) return false;
    if (!activeSchool) return true;
    return (
      inst.targetStage === 'all' ||
      inst.targetStage === activeSchool.stage ||
      inst.targetStage === getCoreStage(activeSchool.stage)
    );
  });

  const filteredInstructions = visibleInstructions.filter((inst) => {
    const q = instSearch.trim().toLowerCase();
    const matchesSearch =
      !q || inst.title.toLowerCase().includes(q) || inst.body.toLowerCase().includes(q);
    const matchesPriority =
      instPriorityFilter === 'all' || inst.priority === instPriorityFilter;
    return matchesSearch && matchesPriority;
  });

  const urgentInstructions = visibleInstructions.filter((i) => i.priority === 'عاجل');

  const getStaffCountByRole = (role: StaffRoleType) => {
    if (role === 'معلم') return activeTeachers.length;
    return activeStaff.filter((s) => {
      if (s.roleType === role) return true;
      if (s.roleType === 'مشرف نشاط وإداري' && (role === 'مشرف نشاط' || role === 'إداري'))
        return true;
      return false;
    }).length;
  };

  const filteredTeachersList = activeTeachers
    .filter((t) => {
      const q = staffSearch.trim().toLowerCase();
      const matchesQ =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.code.includes(q) ||
        (t.nationalId || '').includes(q) ||
        (t.phone || '').includes(q);
      const matchesStatus =
        teacherStatusFilter === 'all' || t.status === teacherStatusFilter;
      return matchesQ && matchesStatus;
    })
    .sort((a, b) => {
      if (staffSortBy === 'code') return a.code.localeCompare(b.code);
      if (staffSortBy === 'hours') return (b.actualHours || 0) - (a.actualHours || 0);
      return a.name.localeCompare(b.name, 'ar');
    });

  // Staff handlers
  const resetStaffForm = () => {
    setEditingStaffId(null);
    setStaffName('');
    setStaffNationalId('');
    setStaffCode('');
    setStaffJobTitle('');
    setStaffAddress('');
    setStaffPhone('');
    setStaffQualification('');
    setStaffBirthDate('');
    setStaffNotes('');
    setStaffFormError('');
  };

  const handleOpenEditStaff = (staff: SchoolStaffMember) => {
    setEditingStaffId(staff.id);
    setStaffName(staff.name);
    setStaffNationalId(staff.nationalId);
    setStaffCode(staff.code);
    setStaffJobTitle(staff.jobTitle);
    setStaffAddress(staff.address || '');
    setStaffPhone(staff.phone || '');
    setStaffQualification(staff.qualification || '');
    setStaffBirthDate(staff.birthDate || '');
    setStaffNotes(staff.notes || '');
    setStaffFormError('');
    setShowStaffModal(true);
  };

  const handleStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSchool) return;
    if (!staffName.trim() || !staffJobTitle.trim()) {
      setStaffFormError('يرجى إدخال الاسم والمسمى الوظيفي');
      return;
    }

    if (editingStaffId) {
      onUpdateSchoolStaff({
        id: editingStaffId,
        schoolId: activeSchool.id,
        schoolName: activeSchool.name,
        name: staffName.trim(),
        nationalId: staffNationalId.trim(),
        code: staffCode.trim(),
        jobTitle: staffJobTitle.trim(),
        roleType: staffRoleTab,
        address: staffAddress.trim(),
        phone: staffPhone.trim(),
        qualification: staffQualification.trim(),
        birthDate: staffBirthDate,
        notes: staffNotes.trim(),
        updatedAt: new Date().toISOString(),
      });
      showToast('تم تعديل بيانات الموظف ومزامنتها لحظياً!');
    } else {
      onAddSchoolStaff({
        schoolId: activeSchool.id,
        schoolName: activeSchool.name,
        name: staffName.trim(),
        nationalId: staffNationalId.trim(),
        code: staffCode.trim(),
        roleType: staffRoleTab,
        jobTitle: staffJobTitle.trim(),
        address: staffAddress.trim(),
        phone: staffPhone.trim(),
        qualification: staffQualification.trim(),
        birthDate: staffBirthDate,
        notes: staffNotes.trim(),
      });
      showToast('تمت إضافة الموظف الجديد وإرساله للإدارة!');
    }
    setShowStaffModal(false);
    resetStaffForm();
  };

  // Teacher handlers
  const resetTeacherForm = () => {
    setEditingTeacherId(null);
    setTeacherName('');
    setTeacherNationalId('');
    setTeacherCode('');
    setTeacherSubject('');
    setTeacherJobDegree('معلم');
    const core = activeSchool ? getCoreStage(activeSchool.stage) : 'primary';
    const defaultQuota = Number(
      (activeSchool && (defaultQuotas?.[activeSchool.stage] ?? defaultQuotas?.[core])) ??
        (core === 'primary' ? 20 : 18)
    );
    setTeacherLegalQuota(defaultQuota);
    setTeacherActualHours(defaultQuota);
    setTeacherStatus('أصلي');
    setTeacherTargetSchoolName('');
    setTeacherPhone('');
    setTeacherAddress('');
    setTeacherQualification('');
    setTeacherBirthDate('');
    setTeacherNotes('');
    setTeacherFormError('');
  };

  const handleOpenAddTeacher = () => {
    resetTeacherForm();
    setShowTeacherModal(true);
  };

  const handleOpenEditTeacher = (t: Teacher) => {
    setEditingTeacherId(t.id);
    setTeacherName(t.name);
    setTeacherNationalId(t.nationalId);
    setTeacherCode(t.code);
    setTeacherSubject(t.subject);
    setTeacherJobDegree(t.jobDegree);
    setTeacherLegalQuota(t.legalQuota);
    setTeacherActualHours(t.actualHours);
    setTeacherStatus(t.status);
    setTeacherTargetSchoolName(t.targetSchoolName || '');
    setTeacherPhone(t.phone || '');
    setTeacherAddress(t.address || '');
    setTeacherQualification(t.qualification || '');
    setTeacherBirthDate(t.birthDate || '');
    setTeacherNotes(t.notes || '');
    setTeacherFormError('');
    setShowTeacherModal(true);
  };

  const handleTeacherSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSchool) return;
    if (!teacherName.trim() || !teacherSubject.trim() || !teacherCode.trim()) {
      setTeacherFormError('يرجى ملء جميع الحقول الإلزامية مميزة بـ (*)');
      return;
    }

    const teacherData = {
      name: teacherName.trim(),
      nationalId: teacherNationalId.trim(),
      code: teacherCode.trim(),
      subject: teacherSubject.trim(),
      schoolId: activeSchool.id,
      schoolName: activeSchool.name,
      jobDegree: teacherJobDegree,
      legalQuota: Number(teacherLegalQuota),
      actualHours: Number(teacherActualHours),
      status: teacherStatus,
      targetSchoolName: teacherStatus !== 'أصلي' ? teacherTargetSchoolName.trim() : undefined,
      phone: teacherPhone.trim(),
      address: teacherAddress.trim(),
      qualification: teacherQualification.trim(),
      birthDate: teacherBirthDate,
      notes: teacherNotes.trim(),
    };

    if (editingTeacherId) {
      onUpdateTeacher({
        id: editingTeacherId,
        ...teacherData,
        updatedAt: new Date().toISOString(),
      });
      showToast('تم تعديل بيانات المعلم ومزامنتها بنجاح!');
    } else {
      if (teachers.some((t) => t.code === teacherData.code)) {
        setTeacherFormError('كود المعلم هذا مسجل بالفعل لمعلم آخر!');
        return;
      }
      onAddTeacher(teacherData);
      showToast('تمت إضافة المعلم الجديد وإرساله للإدارة!');
    }
    setShowTeacherModal(false);
    resetTeacherForm();
  };

  // Leadership handlers
  const handleOpenAddLead = () => {
    setEditingLeadId(null);
    setLeadName('');
    setLeadPosition('مدير مدرسة');
    setLeadNationalId('');
    setLeadCode('');
    setLeadPhone('');
    setLeadDecision('');
    setShowLeadModal(true);
  };

  const handleOpenEditLead = (lead: LeadershipMember) => {
    setEditingLeadId(lead.id);
    setLeadName(lead.name);
    setLeadPosition(lead.position);
    setLeadNationalId(lead.nationalId);
    setLeadCode(lead.code);
    setLeadPhone(lead.phone);
    setLeadDecision(lead.decisionNumber || '');
    setShowLeadModal(true);
  };

  const handleLeadershipSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSchool || !leadName.trim()) return;

    const payload = {
      schoolId: activeSchool.id,
      schoolName: activeSchool.name,
      name: leadName.trim(),
      position: leadPosition,
      nationalId: leadNationalId.trim(),
      code: leadCode.trim(),
      phone: leadPhone.trim(),
      decisionNumber: leadDecision.trim(),
      updatedAt: new Date().toISOString(),
    };

    if (editingLeadId) {
      onUpdateLeadership(editingLeadId, payload);
      showToast('تم تحديث بيانات القيادة ومزامنتها بنجاح!');
    } else {
      onAddLeadership(payload);
      showToast('تم تسجيل القيادة المدرسية الجديدة وإرسالها للإدارة!');
    }
    setShowLeadModal(false);
  };

  // Backup & Restore handlers
  const handleExportSchoolBackup = (format: 'abhm' | 'json') => {
    if (!activeSchool) return;
    const backupObj = {
      type: 'school_backup',
      school: activeSchool,
      teachers: activeTeachers,
      leadership: activeLeadership,
      schoolStaff: activeStaff,
      version: '1.2.0',
      date: new Date().toISOString(),
    };

    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backupObj, null, 2));
    const downloadAnchor = document.createElement('a');
    const dateFormatted = new Date().toISOString().split('T')[0];
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute(
      'download',
      `Tansik_School_${activeSchool.name.replace(/\s+/g, '_')}_${dateFormatted}.${format}`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast(`تم تصدير ملف النسخة الاحتياطية للمدرسة بصيغة (${format}) بنجاح!`);
  };

  const handleImportSchoolBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!activeSchool || !e.target.files?.length) return;
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(String(evt.target?.result || ''));
        let importedSchool: School | null = null;
        let importedTeachers: Teacher[] = [];
        let importedLeadership: LeadershipMember[] = [];
        let importedStaff: SchoolStaffMember[] = [];

        if (parsed.type === 'school_backup' && parsed.school) {
          importedSchool = parsed.school;
          importedTeachers = parsed.teachers || [];
          importedLeadership = parsed.leadership || [];
          importedStaff = parsed.schoolStaff || [];
        } else if (parsed.schools && parsed.teachers) {
          const matched = parsed.schools.find(
            (s: School) => s.id === activeSchool.id || s.code === activeSchool.code
          );
          if (matched) {
            importedSchool = matched;
            importedTeachers = (parsed.teachers || []).filter((t: Teacher) => t.schoolId === matched.id);
            importedLeadership = (parsed.leadership || []).filter((l: LeadershipMember) => l.schoolId === matched.id);
            importedStaff = (parsed.schoolStaff || []).filter((s: SchoolStaffMember) => s.schoolId === matched.id);
          } else {
            showToast('ملف النسخ الاحتياطي لا يحتوي على بيانات هذه المدرسة!', 'error');
            return;
          }
        } else {
          showToast('صيغة ملف غير مدعومة!', 'error');
          return;
        }

        if (importedSchool && onRestoreSchoolData) {
          const targetId = activeSchool.id;
          const normalizedSchool = { ...importedSchool, id: targetId };
          onRestoreSchoolData(
            targetId,
            normalizedSchool,
            importedTeachers.map((t) => ({ ...t, schoolId: targetId, schoolName: normalizedSchool.name })),
            importedLeadership.map((l) => ({ ...l, schoolId: targetId, schoolName: normalizedSchool.name })),
            importedStaff.map((s) => ({ ...s, schoolId: targetId, schoolName: normalizedSchool.name }))
          );
          showToast('تم استيراد واسترجاع كافة بيانات المدرسة ومزامنتها بنجاح!');
        }
      } catch {
        showToast('حدث خطأ أثناء قراءة ملف النسخ الاحتياطي.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const approvedStageSubjects = activeSchool
    ? stageSubjects[activeSchool.stage] || stageSubjects[getCoreStage(activeSchool.stage)] || []
    : [];

  return (
    <div className="min-h-screen bg-slate-50 text-right" dir="rtl">
      {toast && (
        <div
          className={`fixed bottom-5 left-5 z-50 px-4 py-3 rounded-xl shadow-lg text-xs font-bold flex items-center gap-2 ${
            toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'
          }`}
        >
          {toast.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle size={16} />}
          <span>{toast.text}</span>
        </div>
      )}

      {!isLoggedIn ? (
        <div className="min-h-screen flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-md w-full bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden"
          >
            <div className="p-6 bg-[#003366] text-white text-center space-y-2">
              <div className="mx-auto w-12 h-12 bg-white/10 rounded-full border border-white/20 flex items-center justify-center text-amber-400">
                <SchoolIcon size={22} />
              </div>
              <h2 className="font-extrabold text-lg">بوابة مدير المدرسة المعتمدة</h2>
              <p className="text-[11px] text-blue-100">إدارة أبو حماد التعليمية • وحدة التنسيق والإحصاء</p>
            </div>

            <form onSubmit={handleLogin} className="p-6 space-y-4 text-xs text-right">
              {loginError && (
                <div className="p-3 bg-red-50 border border-red-100 text-red-600 rounded-xl font-semibold flex items-center gap-1.5">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <div className="relative">
                <label className="text-slate-600 block mb-1 font-bold">اسم المدرسة الإداري *</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="ابحث عن اسم المدرسة للبدء..."
                    value={schoolSearch}
                    onChange={(e) => {
                      setSchoolSearch(e.target.value);
                      setShowSchoolDropdown(true);
                    }}
                    onFocus={() => setShowSchoolDropdown(true)}
                    className="w-full pl-3 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500 font-bold text-slate-800"
                  />
                  <Search size={16} className="absolute right-3 top-3 text-slate-400" />
                </div>

                {showSchoolDropdown && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto divide-y divide-slate-50">
                    {filteredSchools.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setSelectedSchoolId(s.id);
                          setSchoolSearch(s.name);
                          setShowSchoolDropdown(false);
                        }}
                        className={`w-full text-right px-4 py-2 text-xs font-bold block hover:bg-slate-50 ${
                          selectedSchoolId === s.id ? 'bg-[#003366]/5 text-[#003366]' : 'text-slate-700'
                        }`}
                      >
                        {s.name} <span className="text-[10px] text-slate-400 font-normal">({s.code})</span>
                      </button>
                    ))}
                    {filteredSchools.length === 0 && (
                      <span className="block text-center p-3 text-slate-400">لا توجد مدارس مطابقة للبحث</span>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="text-slate-600 block mb-1 font-bold">الرقم السري للمدرسة *</label>
                <input
                  type="password"
                  required
                  placeholder="أدخل الرقم السري الممنوح من التنسيق"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500 font-mono text-center tracking-widest text-sm"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  disabled={isLoggingIn}
                  className="flex-1 py-2.5 bg-[#003366] hover:bg-blue-950 text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isLoggingIn ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
                  <span>{isLoggingIn ? 'جاري التحقق...' : 'تسجيل الدخول الآمن'}</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl cursor-pointer"
                >
                  رجوع
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      ) : (
        <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-6">
          {/* Header Bar */}
          <header className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4 print:hidden">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#003366] text-white flex items-center justify-center">
                <SchoolIcon size={20} />
              </div>
              <div>
                <h1 className="font-extrabold text-slate-900 text-base">{activeSchool?.name}</h1>
                <p className="text-xs text-slate-500">
                  كود المدرسة: <span className="font-mono">{activeSchool?.code}</span> · المرحلة:{' '}
                  {activeSchool ? getStageLabel(activeSchool.stage) : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <SyncStatusBadge
                status={syncStatus}
                lastSyncedAt={lastSyncedAt}
                isOnline={isOnline}
                onSyncNow={onSyncNow}
              />

              <button
                onClick={() => {
                  setIsLoggedIn(false);
                  setActiveSchool(null);
                  setPassword('');
                  onLogout();
                }}
                className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut size={14} />
                <span>تسجيل الخروج</span>
              </button>
            </div>
          </header>

          {urgentInstructions.length > 0 && activeTab !== 'instructions' && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs print:hidden">
              <div className="flex items-center gap-2 text-amber-900 font-bold">
                <Megaphone size={16} className="text-amber-700 shrink-0" />
                <span>
                  تعميم عاجل من إدارة التنسيق: {urgentInstructions[0].title}
                </span>
              </div>
              <button
                onClick={() => setActiveTab('instructions')}
                className="px-3 py-1 bg-amber-600 text-white rounded-lg font-bold cursor-pointer"
              >
                قراءة التعليمات ({visibleInstructions.length})
              </button>
            </div>
          )}

          {/* Main Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Sidebar */}
            <aside className="space-y-4 print:hidden">
              <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-1.5">
                <button
                  onClick={() => setActiveTab('settings')}
                  className={`w-full text-right px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-3 cursor-pointer ${
                    activeTab === 'settings'
                      ? 'bg-[#003366] text-white shadow-md'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Settings size={15} />
                  <span>بيانات وإعدادات المدرسة</span>
                </button>

                <button
                  onClick={() => setActiveTab('staff')}
                  className={`w-full text-right px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-3 cursor-pointer ${
                    activeTab === 'staff'
                      ? 'bg-[#003366] text-white shadow-md'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Users size={15} />
                  <span>العاملين والمدرسين</span>
                </button>

                <button
                  onClick={() => setActiveTab('leadership')}
                  className={`w-full text-right px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-3 cursor-pointer ${
                    activeTab === 'leadership'
                      ? 'bg-[#003366] text-white shadow-md'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Award size={15} />
                  <span>قيادات المدرسة (مدير/وكيل)</span>
                </button>

                <button
                  onClick={() => setActiveTab('instructions')}
                  className={`w-full text-right px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-between gap-2 cursor-pointer ${
                    activeTab === 'instructions'
                      ? 'bg-[#003366] text-white shadow-md'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Megaphone size={15} />
                    <span>تعليمات الإدارة</span>
                  </span>
                  {visibleInstructions.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-500 text-slate-950 font-black">
                      {visibleInstructions.length}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setActiveTab('reports')}
                  className={`w-full text-right px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-3 cursor-pointer ${
                    activeTab === 'reports'
                      ? 'bg-[#003366] text-white shadow-md'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <FileText size={15} />
                  <span>تقارير إحصائية وعجز وزيادة</span>
                </button>

                <button
                  onClick={() => setActiveTab('backup')}
                  className={`w-full text-right px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-3 cursor-pointer ${
                    activeTab === 'backup'
                      ? 'bg-[#003366] text-white shadow-md'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Database size={15} />
                  <span>النسخ الاحتياطي للأرشيف</span>
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 text-xs">
                <div className="font-extrabold text-slate-800 border-b border-slate-100 pb-2">إحصائية القوة الحالية</div>
                <div className="flex justify-between"><span>المعلمون:</span><strong className="font-mono text-[#003366]">{getStaffCountByRole('معلم')}</strong></div>
                <div className="flex justify-between"><span>الأخصائيون:</span><strong className="font-mono text-amber-700">{getStaffCountByRole('اخصائي')}</strong></div>
                <div className="flex justify-between"><span>مشرفو النشاط:</span><strong className="font-mono text-teal-700">{getStaffCountByRole('مشرف نشاط')}</strong></div>
                <div className="flex justify-between"><span>الإداريون:</span><strong className="font-mono text-purple-700">{getStaffCountByRole('إداري')}</strong></div>
                <div className="flex justify-between"><span>عمال الخدمات:</span><strong className="font-mono text-rose-700">{getStaffCountByRole('عامل')}</strong></div>
              </div>
            </aside>

            {/* Content Area */}
            <main className="lg:col-span-3 space-y-6">
              {activeTab === 'settings' && activeSchool && (
                <div className="space-y-6">
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 text-xs">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <h2 className="font-extrabold text-slate-800 text-sm">بيانات المدرسة الأساسية وإحصاء الطلاب</h2>
                      <button
                        onClick={handleSaveSettings}
                        className="px-4 py-2 bg-[#003366] hover:bg-blue-950 text-white font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
                      >
                        <Save size={14} />
                        <span>حفظ وإرسال للإدارة</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-bold text-slate-600 mb-1">اسم المدرسة *</label>
                        <input
                          type="text"
                          value={schoolName}
                          onChange={(e) => setSchoolName(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-600 mb-1">العام الدراسي</label>
                        <input
                          type="text"
                          value={academicYear}
                          onChange={(e) => setAcademicYear(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-600 mb-1">العنوان التفصيلي</label>
                        <input
                          type="text"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-600 mb-1">إجمالي الفصول الدراسية</label>
                        <input
                          type="number"
                          min={1}
                          value={classesCount}
                          onChange={(e) => setClassesCount(Number(e.target.value))}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-600 mb-1">عدد الطلاب (بنين)</label>
                        <input
                          type="number"
                          min={0}
                          value={boysCount}
                          onChange={(e) => setBoysCount(Number(e.target.value))}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-600 mb-1">عدد الطالبات (بنات)</label>
                        <input
                          type="number"
                          min={0}
                          value={girlsCount}
                          onChange={(e) => setGirlsCount(Number(e.target.value))}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Read-only Admin Synced Subjects & Quotas */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                          <Lock size={15} className="text-[#003366]" />
                          <span>المقررات والأنصبة المعتمدة من الإدارة لمرحلة ({getStageLabel(activeSchool.stage)})</span>
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          تُحدّث تلقائياً ولحظياً من إدارة التنسيق العام (للعرض والقراءة فقط)
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-bold text-[10px]">
                        مقفل ضد التعديل من المدرسة
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-right divide-y divide-slate-100 border border-slate-100">
                        <thead className="bg-slate-50 text-slate-600 font-bold">
                          <tr>
                            <th className="p-2.5">المادة الدراسية</th>
                            <th className="p-2.5 text-center">حصص الفصل</th>
                            <th className="p-2.5 text-center">النصاب القانوني للمعلم</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {approvedStageSubjects.map((sub, i) => (
                            <tr key={i}>
                              <td className="p-2.5 font-bold text-slate-800">{sub.name}</td>
                              <td className="p-2.5 text-center font-mono">{sub.quotaPerClass}</td>
                              <td className="p-2.5 text-center font-mono">
                                {sub.teacherLegalQuota ||
                                  defaultQuotas?.[activeSchool.stage] ||
                                  defaultQuotas?.[getCoreStage(activeSchool.stage)] ||
                                  (getCoreStage(activeSchool.stage) === 'primary' ? 20 : 18)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'staff' && activeSchool && (
                <div className="space-y-4">
                  <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm flex flex-wrap justify-between items-center gap-3">
                    <div className="flex flex-wrap bg-slate-100 p-1 rounded-xl text-xs font-bold border border-slate-200 gap-1">
                      {(['معلم', 'اخصائي', 'مشرف نشاط', 'إداري', 'عامل'] as StaffRoleType[]).map((role) => (
                        <button
                          key={role}
                          onClick={() => setStaffRoleTab(role)}
                          className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                            staffRoleTab === role
                              ? 'bg-[#003366] text-white shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {role === 'معلم'
                            ? 'معلمين المنهج'
                            : role === 'اخصائي'
                            ? 'أخصائيين ومكتبة'
                            : role === 'مشرف نشاط'
                            ? 'مشرفين نشاط'
                            : role === 'إداري'
                            ? 'إداريين وكتبة'
                            : 'عمال وعاملات خدمات'}
                          <span className="mr-1.5 text-[10px] bg-black/10 px-1.5 py-0.5 rounded-full">
                            {getStaffCountByRole(role)}
                          </span>
                        </button>
                      ))}
                    </div>

                    {staffRoleTab === 'معلم' ? (
                      <button
                        onClick={handleOpenAddTeacher}
                        className="px-4 py-2 bg-[#003366] hover:bg-blue-950 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                      >
                        <Plus size={14} />
                        <span>إضافة جديد (معلم)</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          resetStaffForm();
                          setShowStaffModal(true);
                        }}
                        className="px-4 py-2 bg-[#003366] hover:bg-blue-950 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                      >
                        <Plus size={14} />
                        <span>إضافة جديد ({staffRoleTab})</span>
                      </button>
                    )}
                  </div>

                  {/* Fast Search & Filter Strip */}
                  <div className="bg-white rounded-2xl border border-slate-100 p-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="relative">
                      <Search size={14} className="absolute right-3 top-2.5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="بحث بالاسم، المادة، المسمى، الكود، الرقم القومي، الهاتف..."
                        value={staffSearch}
                        onChange={(e) => setStaffSearch(e.target.value)}
                        className="w-full pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                      />
                    </div>
                    {staffRoleTab === 'معلم' ? (
                      <select
                        value={teacherStatusFilter}
                        onChange={(e) => setTeacherStatusFilter(e.target.value)}
                        className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-bold outline-none"
                      >
                        <option value="all">كل حالات الانتداب</option>
                        <option value="أصلي">أصلي</option>
                        <option value="منتدب كلي">منتدب كلي</option>
                        <option value="منتدب جزئي">منتدب جزئي</option>
                      </select>
                    ) : (
                      <div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-500">
                        القسم: {staffRoleTab}
                      </div>
                    )}
                    <select
                      value={staffSortBy}
                      onChange={(e) => setStaffSortBy(e.target.value as any)}
                      className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-bold outline-none"
                    >
                      <option value="name">فرز حسب: الاسم</option>
                      <option value="code">فرز حسب: الكود</option>
                      {staffRoleTab === 'معلم' && <option value="hours">فرز حسب: الحصص الفعلية</option>}
                    </select>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
                    <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                      <h3 className="font-extrabold text-slate-800 text-sm">
                        كشف{' '}
                        {staffRoleTab === 'معلم'
                          ? 'معلمين المدرسة والأنصبة'
                          : staffRoleTab === 'اخصائي'
                          ? 'أخصائيين بالمبنى'
                          : staffRoleTab === 'مشرف نشاط'
                          ? 'مشرفي الأنشطة بالمدرسة'
                          : staffRoleTab === 'إداري'
                          ? 'الكادر الإداري والكتبة'
                          : 'عمال الخدمات والمعاونين'}
                      </h3>
                      <span className="text-xs text-slate-400">
                        العدد المعروض: {staffRoleTab === 'معلم' ? filteredTeachersList.length : getStaffCountByRole(staffRoleTab)}
                      </span>
                    </div>

                    {staffRoleTab === 'معلم' ? (
                      <div className="overflow-x-auto text-xs">
                        <table className="w-full text-right divide-y divide-slate-100">
                          <thead className="bg-slate-50 text-slate-600 font-bold">
                            <tr>
                              <th className="p-3">الاسم</th>
                              <th className="p-3">التخصص</th>
                              <th className="p-3">الرقم القومي</th>
                              <th className="p-3 text-center">كود المعلم</th>
                              <th className="p-3">الدرجة</th>
                              <th className="p-3 text-center">تاريخ الميلاد</th>
                              <th className="p-3">المؤهل الدراسي</th>
                              <th className="p-3">رقم الهاتف</th>
                              <th className="p-3">العنوان</th>
                              <th className="p-3 text-center">النصاب</th>
                              <th className="p-3 text-center">الحصص</th>
                              <th className="p-3">الحالة</th>
                              <th className="p-3 text-center">خيارات</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredTeachersList.map((t) => (
                              <tr key={t.id} className="hover:bg-slate-50/50">
                                <td className="p-3 font-bold text-slate-800">{t.name}</td>
                                <td className="p-3 text-[#003366] font-semibold">{t.subject}</td>
                                <td className="p-3 font-mono">{t.nationalId}</td>
                                <td className="p-3 font-mono text-center">{t.code}</td>
                                <td className="p-3">{t.jobDegree}</td>
                                <td className="p-3 text-center font-mono">{t.birthDate || '-'}</td>
                                <td className="p-3">{t.qualification || '-'}</td>
                                <td className="p-3 font-mono">{t.phone || '-'}</td>
                                <td className="p-3 max-w-[120px] truncate" title={t.address}>{t.address || '-'}</td>
                                <td className="p-3 text-center font-bold">{t.legalQuota}</td>
                                <td className="p-3 text-center font-bold">{t.actualHours}</td>
                                <td className="p-3">{t.status}</td>
                                <td className="p-3 text-center flex items-center justify-center gap-1.5">
                                  <button
                                    onClick={() => handleOpenEditTeacher(t)}
                                    className="p-1 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded border border-slate-200 cursor-pointer"
                                  >
                                    <Edit size={12} />
                                  </button>
                                  <button
                                    onClick={() => {
                                      onDeleteTeacher(t.id);
                                      showToast('تم حذف المعلم بنجاح!');
                                    }}
                                    className="p-1 bg-red-50 hover:bg-red-100 text-red-500 rounded border border-red-100 cursor-pointer"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </td>
                              </tr>
                            ))}
                            {filteredTeachersList.length === 0 && (
                              <tr>
                                <td colSpan={13} className="text-center p-6 text-slate-400">
                                  لا يوجد معلمون مطابقون لنتائج البحث
                                </td>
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
                              <th className="p-3">المسمى الوظيفي</th>
                              <th className="p-3">الرقم القومي</th>
                              <th className="p-3 text-center">الكود المالي</th>
                              <th className="p-3 text-center">تاريخ الميلاد</th>
                              <th className="p-3">المؤهل الدراسي</th>
                              <th className="p-3 text-center">التليفون</th>
                              <th className="p-3">العنوان</th>
                              <th className="p-3">ملاحظات</th>
                              <th className="p-3 text-center">خيارات</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {(() => {
                              const q = staffSearch.trim().toLowerCase();
                              const filteredStaffList = activeStaff
                                .filter((s) => {
                                  const matchRole =
                                    s.roleType === staffRoleTab ||
                                    (s.roleType === 'مشرف نشاط وإداري' &&
                                      (staffRoleTab === 'مشرف نشاط' || staffRoleTab === 'إداري'));
                                  if (!matchRole) return false;
                                  if (!q) return true;
                                  return (
                                    s.name.toLowerCase().includes(q) ||
                                    s.jobTitle.toLowerCase().includes(q) ||
                                    (s.code || '').includes(q) ||
                                    (s.nationalId || '').includes(q) ||
                                    (s.phone || '').includes(q)
                                  );
                                })
                                .sort((a, b) =>
                                  staffSortBy === 'code'
                                    ? (a.code || '').localeCompare(b.code || '')
                                    : a.name.localeCompare(b.name, 'ar')
                                );

                              return (
                                <>
                                  {filteredStaffList.map((s) => (
                                    <tr key={s.id} className="hover:bg-slate-50/50">
                                      <td className="p-3 font-bold text-slate-800">{s.name}</td>
                                      <td className="p-3 font-semibold text-[#003366]">{s.jobTitle}</td>
                                      <td className="p-3 font-mono">{s.nationalId || '-'}</td>
                                      <td className="p-3 font-mono text-center">{s.code || '-'}</td>
                                      <td className="p-3 font-mono text-center">{s.birthDate || '-'}</td>
                                      <td className="p-3">{s.qualification || '-'}</td>
                                      <td className="p-3 font-mono text-center">{s.phone || '-'}</td>
                                      <td className="p-3 max-w-[120px] truncate">{s.address || '-'}</td>
                                      <td className="p-3 text-slate-400 max-w-[140px] truncate">{s.notes || '-'}</td>
                                      <td className="p-3 text-center flex items-center justify-center gap-1.5">
                                        <button
                                          onClick={() => handleOpenEditStaff(s)}
                                          className="p-1 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded border border-slate-200 cursor-pointer"
                                        >
                                          <Edit size={12} />
                                        </button>
                                        <button
                                          onClick={() => {
                                            onDeleteSchoolStaff(s.id);
                                            showToast('تم حذف الموظف بنجاح!');
                                          }}
                                          className="p-1 bg-red-50 hover:bg-red-100 text-red-500 rounded border border-red-100 cursor-pointer"
                                        >
                                          <Trash2 size={12} />
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                  {filteredStaffList.length === 0 && (
                                    <tr>
                                      <td colSpan={10} className="text-center p-6 text-slate-400">
                                        لا يوجد موظفون مطابقون في هذا القسم.
                                      </td>
                                    </tr>
                                  )}
                                </>
                              );
                            })()}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'leadership' && activeSchool && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                  <div className="flex flex-wrap justify-between items-center gap-3 border-b border-slate-100 pb-3">
                    <h3 className="font-extrabold text-slate-800 text-sm">قيادات المدرسة (مدير ووكلاء)</h3>
                    <button
                      onClick={handleOpenAddLead}
                      className="px-4 py-2 bg-[#003366] text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus size={14} />
                      <span>إضافة قيادة</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="relative">
                      <Search size={14} className="absolute right-3 top-2.5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="بحث بالاسم أو الكود أو الرقم القومي..."
                        value={leadSearch}
                        onChange={(e) => setLeadSearch(e.target.value)}
                        className="w-full pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                      />
                    </div>
                    <select
                      value={leadPosFilter}
                      onChange={(e) => setLeadPosFilter(e.target.value)}
                      className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-bold outline-none"
                    >
                      <option value="all">كل المناصب القيادية</option>
                      <option value="مدير مدرسة">مدير مدرسة</option>
                      <option value="وكيل">وكيل</option>
                    </select>
                  </div>

                  <div className="overflow-x-auto text-xs">
                    <table className="w-full text-right divide-y divide-slate-100">
                      <thead className="bg-slate-50 text-slate-600 font-bold">
                        <tr>
                          <th className="p-3">الاسم</th>
                          <th className="p-3">المنصب</th>
                          <th className="p-3 text-center">الكود</th>
                          <th className="p-3 text-center">الرقم القومي</th>
                          <th className="p-3 text-center">الهاتف</th>
                          <th className="p-3">القرار</th>
                          <th className="p-3 text-center">خيارات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {activeLeadership
                          .filter((lead) => {
                            const q = leadSearch.trim().toLowerCase();
                            const matchQ =
                              !q ||
                              lead.name.toLowerCase().includes(q) ||
                              (lead.code || '').includes(q) ||
                              (lead.nationalId || '').includes(q);
                            const matchPos = leadPosFilter === 'all' || lead.position === leadPosFilter;
                            return matchQ && matchPos;
                          })
                          .map((lead) => (
                          <tr key={lead.id}>
                            <td className="p-3 font-bold">{lead.name}</td>
                            <td className="p-3 font-semibold text-[#003366]">{lead.position}</td>
                            <td className="p-3 font-mono text-center">{lead.code}</td>
                            <td className="p-3 font-mono text-center">{lead.nationalId}</td>
                            <td className="p-3 font-mono text-center">{lead.phone}</td>
                            <td className="p-3">{lead.decisionNumber || '-'}</td>
                            <td className="p-3 text-center flex justify-center gap-1.5">
                              <button
                                onClick={() => handleOpenEditLead(lead)}
                                className="p-1 bg-slate-50 rounded border border-slate-200 cursor-pointer"
                              >
                                <Edit size={12} />
                              </button>
                              <button
                                onClick={() => {
                                  onDeleteLeadership(lead.id);
                                  showToast('تم حذف القيادة بنجاح!');
                                }}
                                className="p-1 bg-red-50 text-red-600 rounded border border-red-100 cursor-pointer"
                              >
                                <Trash2 size={12} />
                              </button>
                            </td>
                          </tr>
                        ))}
                        {activeLeadership.length === 0 && (
                          <tr>
                            <td colSpan={7} className="text-center p-6 text-slate-400">
                              لا توجد قيادات مسجلة لهذه المدرسة.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeTab === 'instructions' && activeSchool && (
                <div className="space-y-4">
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                        <Megaphone size={18} className="text-[#003366]" />
                        <span>التعليمات والتوجيهات الواردة من الإدارة</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        صندوق التعليمات الرسمية الموجهة للمدرسة (للقراءة فقط — تصل لحظياً عند إصدارها من الإدارة)
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                      {filteredInstructions.length} تعميم
                    </span>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="relative">
                      <Search size={14} className="absolute right-3 top-2.5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="بحث في نص التعليمات..."
                        value={instSearch}
                        onChange={(e) => setInstSearch(e.target.value)}
                        className="w-full pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                      />
                    </div>
                    <select
                      value={instPriorityFilter}
                      onChange={(e) => setInstPriorityFilter(e.target.value)}
                      className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-bold outline-none"
                    >
                      <option value="all">كل درجات الأهمية</option>
                      <option value="عاجل">عاجل</option>
                      <option value="هام">هام</option>
                      <option value="عادي">عادي</option>
                    </select>
                  </div>

                  <div className="space-y-3">
                    {filteredInstructions.map((inst) => (
                      <div key={inst.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              inst.priority === 'عاجل'
                                ? 'bg-red-100 text-red-700'
                                : inst.priority === 'هام'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-blue-50 text-[#003366]'
                            }`}
                          >
                            {inst.priority}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(inst.updatedAt).toLocaleString('ar-EG')}
                          </span>
                        </div>
                        <h4 className="font-extrabold text-slate-900 text-sm">{inst.title}</h4>
                        <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                          {inst.body}
                        </p>
                      </div>
                    ))}
                    {filteredInstructions.length === 0 && (
                      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400">
                        لا توجد تعليمات نشطة حالياً.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'reports' && activeSchool && (() => {
                const report =
                  (customReports && customReports[activeSchool.id]) ||
                  generateSchoolReport(
                    activeSchool,
                    teachers,
                    stageSubjects[activeSchool.stage] ||
                      stageSubjects[getCoreStage(activeSchool.stage)] ||
                      [],
                    schoolStaff,
                    defaultQuotas
                  );

                const totalDeficitTeachers =
                  report.subjects.reduce((acc: number, s: any) => acc + (s.deficitTeachers || 0), 0) +
                  report.professionals.reduce(
                    (acc: number, p: any) => acc + (p.required > p.available ? p.required - p.available : 0),
                    0
                  );
                const totalSurplusTeachers =
                  report.subjects.reduce((acc: number, s: any) => acc + (s.surplusTeachers || 0), 0) +
                  report.professionals.reduce(
                    (acc: number, p: any) => acc + (p.available > p.required ? p.available - p.required : 0),
                    0
                  );

                const displayedSubjects = (report.subjects || [])
                  .filter((sub: any) => {
                    const q = reportSearch.trim().toLowerCase();
                    const matchesQ = !q || sub.subjectName.toLowerCase().includes(q);
                    const matchesStatus =
                      reportStatusFilter === 'all' || sub.status === reportStatusFilter;
                    return matchesQ && matchesStatus;
                  })
                  .sort((a: any, b: any) => {
                    let cmp = 0;
                    if (reportSortCol === 'subjectName') {
                      cmp = String(a.subjectName).localeCompare(String(b.subjectName), 'ar');
                    } else {
                      cmp = (Number(a[reportSortCol]) || 0) - (Number(b[reportSortCol]) || 0);
                    }
                    return reportSortDir === 'asc' ? cmp : -cmp;
                  });

                const reportTotals = displayedSubjects.reduce(
                  (acc: any, s: any) => ({
                    required: acc.required + (Number(s.required) || 0),
                    teachersCount: acc.teachersCount + (Number(s.teachersCount) || 0),
                    totalAvailable: acc.totalAvailable + (Number(s.totalAvailable) || 0),
                    deficitTeachers: acc.deficitTeachers + (Number(s.deficitTeachers) || 0),
                    surplusTeachers: acc.surplusTeachers + (Number(s.surplusTeachers) || 0),
                  }),
                  { required: 0, teachersCount: 0, totalAvailable: 0, deficitTeachers: 0, surplusTeachers: 0 }
                );
                const coveragePct =
                  reportTotals.required > 0
                    ? Math.round((reportTotals.totalAvailable / reportTotals.required) * 100)
                    : 100;

                const toggleReportSort = (col: typeof reportSortCol) => {
                  if (reportSortCol === col) {
                    setReportSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
                  } else {
                    setReportSortCol(col);
                    setReportSortDir(col === 'subjectName' ? 'asc' : 'desc');
                  }
                };

                const handleDownloadPDF = async () => {
                  setPdfStatus('rendering');
                  try {
                    await exportElementToPDF(
                      'principal-school-report-container',
                      `تقرير_عجز_زيادة_${activeSchool.name}`,
                      printOrientation
                    );
                    showToast('تم تصدير ملف PDF بنجاح!');
                  } catch {
                    showToast('حدث خطأ أثناء تصدير الـ PDF', 'error');
                  } finally {
                    setPdfStatus('idle');
                  }
                };

                return (
                  <div className="space-y-6">
                    <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm space-y-3 print:hidden">
                      <div className="flex flex-wrap justify-between items-center gap-3">
                        <div>
                          <h3 className="font-extrabold text-slate-800 text-sm">تحميل وطباعة تقرير العجز والزيادة</h3>
                          <p className="text-xs text-slate-500">تقرير إحصائي فوري بالإجماليات والنسب يدعم الطباعة الرأسية والأفقية</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <div className="flex bg-slate-100 p-1 rounded-lg text-xs font-bold">
                            <button
                              type="button"
                              onClick={() => setPrintOrientation('portrait')}
                              className={`px-2.5 py-1 rounded cursor-pointer ${
                                printOrientation === 'portrait'
                                  ? 'bg-white text-[#003366] shadow-sm'
                                  : 'text-slate-600'
                              }`}
                            >
                              رأسي
                            </button>
                            <button
                              type="button"
                              onClick={() => setPrintOrientation('landscape')}
                              className={`px-2.5 py-1 rounded cursor-pointer ${
                                printOrientation === 'landscape'
                                  ? 'bg-white text-[#003366] shadow-sm'
                                  : 'text-slate-600'
                              }`}
                            >
                              أفقي
                            </button>
                          </div>

                          <button
                            onClick={handleDownloadPDF}
                            disabled={pdfStatus !== 'idle'}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            {pdfStatus === 'rendering' ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Download size={14} />
                            )}
                            <span>تصدير PDF</span>
                          </button>
                          <button
                            onClick={() => triggerPrintWithOrientation(printOrientation)}
                            className="px-4 py-2 bg-[#003366] hover:bg-blue-950 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
                          >
                            <Printer size={14} />
                            <span>طباعة التقرير</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100">
                        <div className="relative">
                          <Search size={14} className="absolute right-3 top-2.5 text-slate-400" />
                          <input
                            type="text"
                            placeholder="بحث باسم المادة..."
                            value={reportSearch}
                            onChange={(e) => setReportSearch(e.target.value)}
                            className="w-full pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                          />
                        </div>
                        <select
                          value={reportStatusFilter}
                          onChange={(e) => setReportStatusFilter(e.target.value)}
                          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-bold outline-none"
                        >
                          <option value="all">كل الحالات (عجز / زيادة / كفاية)</option>
                          <option value="عجز">حالات العجز</option>
                          <option value="زيادة">حالات الزيادة</option>
                          <option value="كفاية">الكفاية</option>
                        </select>
                      </div>
                    </div>

                    <div
                      id="principal-school-report-container"
                      className="bg-white rounded-2xl border border-slate-100 p-8 shadow-sm space-y-6 text-right print:border-0 print:shadow-none print:p-0"
                    >
                      <div className="border-b-4 border-[#003366] pb-4 flex flex-col md:flex-row justify-between items-center gap-4">
                        <div className="text-xs font-bold space-y-0.5 text-slate-700">
                          <p>جمهورية مصر العربية • وزارة التربية والتعليم</p>
                          <p className="text-[#003366]">مديرية التربية والتعليم بالشرقية</p>
                          <p className="text-amber-600">إدارة أبو حماد التعليمية</p>
                        </div>
                        <div className="text-center">
                          <h2 className="font-black text-slate-800 text-lg">تقرير الإحصاء والأنصبة والاحتياج</h2>
                          <p className="text-[11px] text-slate-500 font-bold">للعام الدراسي {activeSchool.academicYear}</p>
                        </div>
                        <div className="text-xs font-bold text-slate-700 space-y-0.5">
                          <p>المدرسة: <span className="text-[#003366]">{activeSchool.name}</span></p>
                          <p>الكود: {activeSchool.code} · المرحلة: {getStageLabel(activeSchool.stage)}</p>
                          <p className="font-mono text-[10px] text-slate-500">التاريخ: {new Date().toLocaleDateString('ar-EG')}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center text-xs">
                        <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                          <span className="text-slate-400 font-bold block">الفصول</span>
                          <strong className="font-mono text-sm text-[#003366]">{activeSchool.classesCount}</strong>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                          <span className="text-slate-400 font-bold block">الطلاب</span>
                          <strong className="font-mono text-sm text-[#003366]">
                            {(activeSchool.boysCount || 0) + (activeSchool.girlsCount || 0)}
                          </strong>
                        </div>
                        <div className="p-3 bg-red-50 rounded-xl border border-red-100">
                          <span className="text-red-600 font-bold block">العجز (معلمين)</span>
                          <strong className="font-mono text-sm text-red-700">{totalDeficitTeachers}</strong>
                        </div>
                        <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                          <span className="text-emerald-600 font-bold block">الزيادة (معلمين)</span>
                          <strong className="font-mono text-sm text-emerald-700">{totalSurplusTeachers}</strong>
                        </div>
                      </div>

                      <div className="overflow-x-auto text-xs">
                        <table className="w-full text-right divide-y divide-slate-100 border border-slate-100">
                          <thead className="bg-slate-50 text-slate-600 font-bold">
                            <tr>
                              <th className="p-3 cursor-pointer" onClick={() => toggleReportSort('subjectName')}>
                                <span className="inline-flex items-center gap-1">المادة <ArrowUpDown size={11} className="print:hidden" /></span>
                              </th>
                              <th className="p-3 text-center">النصاب للفصل</th>
                              <th className="p-3 text-center cursor-pointer" onClick={() => toggleReportSort('required')}>
                                <span className="inline-flex items-center gap-1">المطلوب <ArrowUpDown size={11} className="print:hidden" /></span>
                              </th>
                              <th className="p-3 text-center">المعلمين</th>
                              <th className="p-3 text-center">المتاح</th>
                              <th className="p-3 text-center">التغطية</th>
                              <th className="p-3 text-center cursor-pointer" onClick={() => toggleReportSort('deficitTeachers')}>
                                <span className="inline-flex items-center gap-1">عجز (معلم) <ArrowUpDown size={11} className="print:hidden" /></span>
                              </th>
                              <th className="p-3 text-center cursor-pointer" onClick={() => toggleReportSort('surplusTeachers')}>
                                <span className="inline-flex items-center gap-1">زيادة (معلم) <ArrowUpDown size={11} className="print:hidden" /></span>
                              </th>
                              <th className="p-3 text-center">الموقف</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {displayedSubjects.map((sub: any, i: number) => {
                              const pct = sub.required > 0 ? Math.round((sub.totalAvailable / sub.required) * 100) : 100;
                              return (
                                <tr key={i}>
                                  <td className="p-3 font-bold">{sub.subjectName}</td>
                                  <td className="p-3 text-center font-mono">{sub.quotaPerClass}</td>
                                  <td className="p-3 text-center font-mono">{sub.required}</td>
                                  <td className="p-3 text-center font-mono">{sub.teachersCount}</td>
                                  <td className="p-3 text-center font-mono">{sub.totalAvailable}</td>
                                  <td className="p-3 text-center font-mono font-bold text-[#003366]">{pct}%</td>
                                  <td className="p-3 text-center font-mono text-red-600 font-bold">{sub.deficitTeachers}</td>
                                  <td className="p-3 text-center font-mono text-emerald-600 font-bold">{sub.surplusTeachers}</td>
                                  <td className="p-3 text-center font-bold">{sub.status}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                          <tfoot className="bg-slate-100 font-extrabold text-slate-900 border-t-2 border-slate-300">
                            <tr>
                              <td className="p-3">الإجمالي العام</td>
                              <td className="p-3 text-center">-</td>
                              <td className="p-3 text-center font-mono">{reportTotals.required}</td>
                              <td className="p-3 text-center font-mono">{reportTotals.teachersCount}</td>
                              <td className="p-3 text-center font-mono">{reportTotals.totalAvailable}</td>
                              <td className="p-3 text-center font-mono text-[#003366]">{coveragePct}%</td>
                              <td className="p-3 text-center font-mono text-red-700">{reportTotals.deficitTeachers}</td>
                              <td className="p-3 text-center font-mono text-emerald-700">{reportTotals.surplusTeachers}</td>
                              <td className="p-3 text-center">إجمالي المدرسة</td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>

                      <div className="pt-6 border-t border-slate-200 grid grid-cols-3 gap-4 text-center text-[11px] font-bold text-slate-700">
                        <div className="space-y-6">
                          <div>مسؤول الإحصاء بالمدرسة</div>
                          <div className="text-slate-400">........................</div>
                        </div>
                        <div className="space-y-6">
                          <div>وكيل المدرسة لشؤون العاملين</div>
                          <div className="text-slate-400">........................</div>
                        </div>
                        <div className="space-y-6">
                          <div>مدير المدرسة</div>
                          <div className="text-slate-400">........................</div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {activeTab === 'backup' && activeSchool && (
                <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-6 text-right">
                  <div className="border-b border-slate-100 pb-4 space-y-1">
                    <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
                      <Database className="text-[#003366]" size={22} />
                      <span>مركز النسخ الاحتياطي والأرشيف الذاتي</span>
                    </h2>
                    <p className="text-xs text-slate-500">
                      قم بتأمين وحفظ بيانات مدرستك محلياً واسترجاعها في أي وقت لحمايتها من الفقدان.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
                    <div className="border border-slate-100 rounded-2xl p-5 space-y-4 bg-slate-50/50">
                      <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                        <Download size={16} className="text-[#003366]" />
                        <span>تصدير النسخة الاحتياطية للمدرسة</span>
                      </h3>
                      <div className="bg-white rounded-xl p-4 border border-slate-100 space-y-2">
                        <div className="font-bold text-slate-800 border-b border-slate-100 pb-1.5 flex items-center gap-1">
                          <Info size={14} className="text-blue-500" />
                          <span>محتويات النسخة الحالية:</span>
                        </div>
                        <div className="flex justify-between"><span>المعلمون:</span><strong className="font-mono">{activeTeachers.length}</strong></div>
                        <div className="flex justify-between"><span>القيادات:</span><strong className="font-mono">{activeLeadership.length}</strong></div>
                        <div className="flex justify-between"><span>الإداريون والعمال:</span><strong className="font-mono">{activeStaff.length}</strong></div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleExportSchoolBackup('abhm')}
                          className="flex-1 px-4 py-2.5 bg-[#003366] text-white font-bold rounded-xl cursor-pointer"
                        >
                          تصدير (.abhm)
                        </button>
                        <button
                          onClick={() => handleExportSchoolBackup('json')}
                          className="flex-1 px-4 py-2.5 bg-slate-100 text-slate-700 font-bold rounded-xl cursor-pointer"
                        >
                          تصدير (.json)
                        </button>
                      </div>
                    </div>

                    <div className="border border-slate-100 rounded-2xl p-5 space-y-4 bg-slate-50/50">
                      <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                        <Upload size={16} className="text-amber-600" />
                        <span>استيراد واسترجاع ملف البيانات</span>
                      </h3>
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleImportSchoolBackup}
                        accept=".json,.abhm"
                        className="hidden"
                      />
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full p-6 border-2 border-dashed border-slate-300 hover:border-[#003366] bg-white rounded-2xl flex flex-col items-center gap-2 cursor-pointer"
                      >
                        <Upload size={20} className="text-[#003366]" />
                        <span className="font-bold text-slate-700">اختيار ملف النسخة الاحتياطية (.abhm / .json)</span>
                      </button>
                      <div className="bg-amber-50 rounded-xl p-3 border border-amber-200/50 text-amber-800 flex items-center gap-2">
                        <ShieldAlert size={14} />
                        <span>سيتم استبدال بيانات المدرسة الحالية ببيانات الملف المستورد ومزامنتها سحابياً.</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </main>
          </div>
        </div>
      )}

      {/* Teacher Modal */}
      {showTeacherModal && activeSchool && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-lg w-full overflow-hidden">
            <div className="p-5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-extrabold text-slate-800 text-sm">
                {editingTeacherId ? 'تعديل بيانات المعلم' : 'إضافة معلم جديد'}
              </h3>
              <button onClick={() => setShowTeacherModal(false)} className="text-slate-400 font-bold cursor-pointer">✕</button>
            </div>
            <form onSubmit={handleTeacherSubmit} className="p-5 space-y-3 text-xs overflow-y-auto max-h-[82vh]">
              {teacherFormError && (
                <div className="p-2.5 bg-red-50 text-red-600 rounded-lg font-bold">{teacherFormError}</div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">الاسم بالكامل *</label>
                  <input type="text" required value={teacherName} onChange={(e) => setTeacherName(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none" />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">كود المعلم *</label>
                  <input type="text" required value={teacherCode} onChange={(e) => setTeacherCode(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">الرقم القومي</label>
                  <input type="text" maxLength={14} value={teacherNationalId} onChange={(e) => setTeacherNationalId(e.target.value.replace(/\D/g, ''))} className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono outline-none" />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">التخصص / المادة *</label>
                  <input type="text" required value={teacherSubject} onChange={(e) => setTeacherSubject(e.target.value)} placeholder="لغة عربية، رياضيات..." className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">الدرجة</label>
                  <select value={teacherJobDegree} onChange={(e) => setTeacherJobDegree(e.target.value)} className="w-full px-2 py-2 border border-slate-200 rounded-lg outline-none">
                    <option value="معلم مساعد">معلم مساعد</option>
                    <option value="معلم">معلم</option>
                    <option value="معلم أول">معلم أول</option>
                    <option value="معلم أول أ">معلم أول أ</option>
                    <option value="معلم خبير">معلم خبير</option>
                    <option value="معلم كبير">معلم كبير</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">النصاب *</label>
                  <input type="number" min={0} value={teacherLegalQuota} onChange={(e) => setTeacherLegalQuota(Number(e.target.value))} className="w-full px-2 py-2 border border-slate-200 rounded-lg font-mono outline-none" />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">الفعلي *</label>
                  <input type="number" min={0} value={teacherActualHours} onChange={(e) => setTeacherActualHours(Number(e.target.value))} className="w-full px-2 py-2 border border-slate-200 rounded-lg font-mono outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">الحالة</label>
                  <select value={teacherStatus} onChange={(e) => setTeacherStatus(e.target.value as any)} className="w-full px-2 py-2 border border-slate-200 rounded-lg outline-none">
                    <option value="أصلي">أصلي</option>
                    <option value="منتدب كلي">منتدب كلي</option>
                    <option value="منتدب جزئي">منتدب جزئي</option>
                  </select>
                </div>
                {teacherStatus !== 'أصلي' && (
                  <div>
                    <label className="font-bold text-slate-600 block mb-1">المدرسة المنتدب إليها</label>
                    <input type="text" value={teacherTargetSchoolName} onChange={(e) => setTeacherTargetSchoolName(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none" />
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">تاريخ الميلاد</label>
                  <input type="date" value={teacherBirthDate} onChange={(e) => setTeacherBirthDate(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none" />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">المؤهل الدراسي</label>
                  <input type="text" value={teacherQualification} onChange={(e) => setTeacherQualification(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none" />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">رقم الهاتف</label>
                  <input type="tel" value={teacherPhone} onChange={(e) => setTeacherPhone(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono outline-none" />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">العنوان</label>
                  <input type="text" value={teacherAddress} onChange={(e) => setTeacherAddress(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none" />
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">ملاحظات</label>
                <textarea rows={2} value={teacherNotes} onChange={(e) => setTeacherNotes(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none" />
              </div>
              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button type="button" onClick={() => setShowTeacherModal(false)} className="px-4 py-2 bg-slate-100 font-bold rounded-lg cursor-pointer">إلغاء</button>
                <button type="submit" className="px-5 py-2 bg-[#003366] text-white font-bold rounded-lg cursor-pointer">حفظ</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Staff Modal */}
      {showStaffModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-xl w-full overflow-hidden">
            <div className="p-5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-extrabold text-slate-800 text-sm">
                {editingStaffId ? 'تعديل بيانات الموظف' : `إضافة موظف جديد بقسم (${staffRoleTab})`}
              </h3>
              <button onClick={() => setShowStaffModal(false)} className="text-slate-400 font-bold cursor-pointer">✕</button>
            </div>
            <form onSubmit={handleStaffSubmit} className="p-5 space-y-3 text-xs overflow-y-auto max-h-[82vh]">
              {staffFormError && <div className="p-2.5 bg-red-50 text-red-600 rounded-lg font-bold">{staffFormError}</div>}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">الاسم بالكامل *</label>
                  <input type="text" required value={staffName} onChange={(e) => setStaffName(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none" />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">المسمى الوظيفي *</label>
                  <input type="text" required value={staffJobTitle} onChange={(e) => setStaffJobTitle(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">الرقم القومي</label>
                  <input type="text" maxLength={14} value={staffNationalId} onChange={(e) => setStaffNationalId(e.target.value.replace(/\D/g, ''))} className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono outline-none" />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">الكود المالي</label>
                  <input type="text" value={staffCode} onChange={(e) => setStaffCode(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">المؤهل الدراسي</label>
                  <input type="text" value={staffQualification} onChange={(e) => setStaffQualification(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none" />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">تاريخ الميلاد</label>
                  <input type="date" value={staffBirthDate} onChange={(e) => setStaffBirthDate(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">التليفون</label>
                  <input type="text" value={staffPhone} onChange={(e) => setStaffPhone(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono outline-none" />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">العنوان</label>
                  <input type="text" value={staffAddress} onChange={(e) => setStaffAddress(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none" />
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">ملاحظات</label>
                <textarea rows={2} value={staffNotes} onChange={(e) => setStaffNotes(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none" />
              </div>
              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button type="button" onClick={() => setShowStaffModal(false)} className="px-4 py-2 bg-slate-100 font-bold rounded-lg cursor-pointer">إلغاء</button>
                <button type="submit" className="px-5 py-2 bg-[#003366] text-white font-bold rounded-lg cursor-pointer">حفظ</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Leadership Modal */}
      {showLeadModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-md w-full overflow-hidden">
            <div className="p-5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-extrabold text-slate-800 text-sm">
                {editingLeadId ? 'تعديل القيادة' : 'إضافة قيادة مدرسية'}
              </h3>
              <button onClick={() => setShowLeadModal(false)} className="text-slate-400 font-bold cursor-pointer">✕</button>
            </div>
            <form onSubmit={handleLeadershipSubmit} className="p-5 space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-600 block mb-1">الاسم بالكامل *</label>
                <input type="text" required value={leadName} onChange={(e) => setLeadName(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">المنصب</label>
                  <select value={leadPosition} onChange={(e) => setLeadPosition(e.target.value as 'مدير مدرسة' | 'وكيل')} className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none">
                    <option value="مدير مدرسة">مدير مدرسة</option>
                    <option value="وكيل">وكيل</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">كود المعلم</label>
                  <input type="text" value={leadCode} onChange={(e) => setLeadCode(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">الرقم القومي</label>
                  <input type="text" maxLength={14} value={leadNationalId} onChange={(e) => setLeadNationalId(e.target.value.replace(/\D/g, ''))} className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono outline-none" />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">الهاتف</label>
                  <input type="text" value={leadPhone} onChange={(e) => setLeadPhone(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono outline-none" />
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">رقم قرار التكليف</label>
                <input type="text" value={leadDecision} onChange={(e) => setLeadDecision(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none" />
              </div>
              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button type="button" onClick={() => setShowLeadModal(false)} className="px-4 py-2 bg-slate-100 font-bold rounded-lg cursor-pointer">إلغاء</button>
                <button type="submit" className="px-5 py-2 bg-[#003366] text-white font-bold rounded-lg cursor-pointer">حفظ</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
