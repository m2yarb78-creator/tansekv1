import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
} from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  ADMIN_PRIMARY_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from './firebase';
import {
  DefaultQuotasConfig,
  Instruction,
  LeadershipMember,
  School,
  SchoolDirectoryEntry,
  SchoolPrivateCredential,
  SchoolStaffMember,
  StageSubjectConfig,
  SyncStatus,
  Teacher,
} from './types';
import {
  INITIAL_SCHOOLS,
  INITIAL_TEACHERS,
  INITIAL_SUBJECTS,
  INITIAL_LEADERSHIP,
  INITIAL_SCHOOL_STAFF,
} from './utils/initialData';
import {
  clearPrincipalRole,
  ensureAdminDoc,
  fetchAdminSecurityPassword,
  fetchPublicSchoolDirectory,
  isFirebaseAdminUser,
  seedInitialDataIfNeeded,
  syncAddSchool,
  syncBatchImportTeachers,
  syncClearAllTeachers,
  syncDeleteCustomReport,
  syncDeleteInstruction,
  syncDeleteLeadership,
  syncDeleteSchool,
  syncDeleteStaff,
  syncDeleteTeacher,
  syncRestoreSchoolBackup,
  syncSaveCustomReport,
  syncSaveGlobalSettings,
  syncUpdateAdminPassword,
  syncUpdateSchool,
  syncUpsertInstruction,
  syncUpsertLeadership,
  syncUpsertStaff,
  syncUpsertTeacher,
  tsToIso,
  verifyAndBindPrincipalRole,
} from './utils/firestoreSync';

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
import InstructionsManager from './components/InstructionsManager';
import SyncStatusBadge from './components/SyncStatusBadge';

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
  Megaphone,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { motion } from 'motion/react';

const DEFAULT_QUOTAS_FALLBACK: DefaultQuotasConfig = {
  primary: Number(localStorage.getItem('default_quota_primary')) || 20,
  preparatory: Number(localStorage.getItem('default_quota_preparatory')) || 18,
  secondary: Number(localStorage.getItem('default_quota_secondary')) || 18,
  basic_education: 20,
  languages: 20,
  secondary_general: 18,
  secondary_technical: 18,
};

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

  const [directorySchools, setDirectorySchools] = useState<SchoolDirectoryEntry[]>(() => {
    const saved = localStorage.getItem('tansik_school_directory');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }
    return [];
  });

  const [schoolCredentials, setSchoolCredentials] = useState<Record<string, SchoolPrivateCredential>>({});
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

  const [defaultQuotas, setDefaultQuotas] = useState<DefaultQuotasConfig>(() => {
    const saved = localStorage.getItem('tansik_default_quotas');
    if (saved) {
      try {
        return { ...DEFAULT_QUOTAS_FALLBACK, ...JSON.parse(saved) };
      } catch {
        return DEFAULT_QUOTAS_FALLBACK;
      }
    }
    return DEFAULT_QUOTAS_FALLBACK;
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

  const [instructions, setInstructions] = useState<Instruction[]>(() => {
    const saved = localStorage.getItem('tansik_instructions');
    return saved ? JSON.parse(saved) : [];
  });

  const [adminPasswordValue, setAdminPasswordValue] = useState<string>(
    () => localStorage.getItem('tansik_admin_password') || 'admin123'
  );

  // Portal & Auth States
  const [portalMode, setPortalMode] = useState<
    'selection' | 'admin_login' | 'admin_dashboard' | 'principal_portal'
  >('selection');
  const [adminLoginPass, setAdminLoginPass] = useState('');
  const [adminLoginError, setAdminLoginError] = useState('');
  const [isAdminLoggingIn, setIsAdminLoggingIn] = useState(false);
  const [isAdminVerified, setIsAdminVerified] = useState(false);
  const [authenticatedSchoolId, setAuthenticatedSchoolId] = useState<string | null>(null);
  const [revocationNotice, setRevocationNotice] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'synced'
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() =>
    localStorage.getItem('tansik_last_synced_at')
  );

  const principalPassRef = useRef<string>('');

  const markSynced = useCallback(() => {
    const now = new Date().toISOString();
    setLastSyncedAt(now);
    localStorage.setItem('tansik_last_synced_at', now);
    setSyncStatus(navigator.onLine ? 'synced' : 'offline');
  }, []);

  // LocalStorage fallback mirrors
  useEffect(() => {
    localStorage.setItem('tansik_schools', JSON.stringify(schools));
  }, [schools]);

  useEffect(() => {
    localStorage.setItem('tansik_school_directory', JSON.stringify(directorySchools));
  }, [directorySchools]);

  useEffect(() => {
    localStorage.setItem('tansik_teachers', JSON.stringify(teachers));
  }, [teachers]);

  useEffect(() => {
    localStorage.setItem('tansik_subjects', JSON.stringify(stageSubjects));
  }, [stageSubjects]);

  useEffect(() => {
    localStorage.setItem('tansik_default_quotas', JSON.stringify(defaultQuotas));
  }, [defaultQuotas]);

  useEffect(() => {
    localStorage.setItem('tansik_custom_reports', JSON.stringify(customReports));
  }, [customReports]);

  useEffect(() => {
    localStorage.setItem('tansik_leadership', JSON.stringify(leadership));
  }, [leadership]);

  useEffect(() => {
    localStorage.setItem('tansik_school_staff', JSON.stringify(schoolStaff));
  }, [schoolStaff]);

  useEffect(() => {
    localStorage.setItem('tansik_instructions', JSON.stringify(instructions));
  }, [instructions]);

  // Firebase Auth listener + initial connection check + public school directory
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        const adminOk = await isFirebaseAdminUser(user);
        setIsAdminVerified(adminOk);
      } else {
        setIsAdminVerified(false);
      }
    });

    testConnection().then((ok) => {
      if (!ok) {
        setSyncStatus('offline');
      }
    });

    fetchPublicSchoolDirectory()
      .then((dir) => {
        if (dir && dir.length > 0) {
          setDirectorySchools(dir);
          markSynced();
        }
      })
      .catch(() => {
        // Offline or directory empty prior to initial admin seed
      });

    return () => unsub();
  }, [markSynced]);

  // Network online/offline & automatic reconnection sync
  const handleSyncNow = useCallback(async () => {
    if (!navigator.onLine) {
      setIsOnline(false);
      setSyncStatus('offline');
      return;
    }

    setSyncStatus('syncing');
    try {
      const ok = await testConnection();
      if (!ok) {
        setSyncStatus('offline');
        return;
      }
      const dir = await fetchPublicSchoolDirectory();
      if (dir && dir.length > 0) {
        setDirectorySchools(dir);
      }
      if (
        portalMode === 'principal_portal' &&
        authenticatedSchoolId &&
        auth.currentUser &&
        principalPassRef.current
      ) {
        const res = await verifyAndBindPrincipalRole(
          authenticatedSchoolId,
          principalPassRef.current,
          auth.currentUser
        );
        if ('reason' in res) {
          setAuthenticatedSchoolId(null);
          setRevocationNotice(res.reason);
        }
      }
      markSynced();
    } catch {
      setSyncStatus('error');
    }
  }, [authenticatedSchoolId, markSynced, portalMode]);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      handleSyncNow();
    };
    const onOffline = () => {
      setIsOnline(false);
      setSyncStatus('offline');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [handleSyncNow]);

  // Scoped Real-Time Firestore Listeners — Admin Mode
  useEffect(() => {
    if (!authReady || !firebaseUser || portalMode !== 'admin_dashboard' || !isAdminVerified) {
      return;
    }

    setSyncStatus('syncing');

    const unsubs = [
      onSnapshot(
        collection(db, 'schools'),
        (snap) => {
          const list: School[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: data.id || d.id,
              code: String(data.code || ''),
              name: String(data.name || ''),
              stage: data.stage || 'primary',
              type: data.type || 'مشترك',
              classesCount: Number(data.classesCount ?? 0),
              classesPerGrade: data.classesPerGrade || {},
              academicYear: String(data.academicYear || '2025/2026'),
              address: data.address || '',
              boysCount: Number(data.boysCount ?? data.studentBoysCount ?? 0),
              girlsCount: Number(data.girlsCount ?? data.studentGirlsCount ?? 0),
              studentBoysCount: Number(data.studentBoysCount ?? data.boysCount ?? 0),
              studentGirlsCount: Number(data.studentGirlsCount ?? data.girlsCount ?? 0),
              studentTotalCount: Number(data.studentTotalCount ?? 0),
              createdAt: tsToIso(data.createdAt),
              updatedAt: tsToIso(data.updatedAt),
            };
          });
          setSchools(list);
          markSynced();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'schools')
      ),

      onSnapshot(
        collection(db, 'schoolDirectory'),
        (snap) => {
          const dir: SchoolDirectoryEntry[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: data.id || d.id,
              code: String(data.code || ''),
              name: String(data.name || ''),
              stage: data.stage || 'primary',
              type: data.type || 'مشترك',
              isPublic: Boolean(data.isPublic),
              updatedAt: tsToIso(data.updatedAt),
            };
          });
          setDirectorySchools(dir);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'schoolDirectory')
      ),

      onSnapshot(
        collection(db, 'schools_private'),
        (snap) => {
          const creds: Record<string, SchoolPrivateCredential> = {};
          snap.docs.forEach((d) => {
            const data = d.data();
            creds[d.id] = {
              schoolId: String(data.schoolId || d.id),
              password: String(data.password || '123456'),
              isActive: data.isActive !== false,
              updatedAt: tsToIso(data.updatedAt),
            };
          });
          setSchoolCredentials(creds);
          markSynced();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'schools_private')
      ),

      onSnapshot(
        collection(db, 'teachers'),
        (snap) => {
          const list: Teacher[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: data.id || d.id,
              name: String(data.name || ''),
              nationalId: String(data.nationalId || ''),
              code: String(data.code || ''),
              subject: String(data.subject || ''),
              schoolId: String(data.schoolId || ''),
              schoolName: String(data.schoolName || ''),
              jobDegree: String(data.jobDegree || 'معلم'),
              legalQuota: Number(data.legalQuota ?? 18),
              actualHours: Number(data.actualHours ?? 18),
              status: data.status || 'أصلي',
              targetSchoolName: data.targetSchoolName || '',
              phone: data.phone || '',
              address: data.address || '',
              qualification: data.qualification || '',
              birthDate: data.birthDate || '',
              notes: data.notes || '',
              updatedAt: tsToIso(data.updatedAt),
            };
          });
          setTeachers(list);
          markSynced();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'teachers')
      ),

      onSnapshot(
        collection(db, 'schoolStaff'),
        (snap) => {
          const list: SchoolStaffMember[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: data.id || d.id,
              schoolId: String(data.schoolId || ''),
              schoolName: String(data.schoolName || ''),
              name: String(data.name || ''),
              nationalId: String(data.nationalId || ''),
              code: String(data.code || ''),
              roleType: data.roleType || 'إداري',
              jobTitle: String(data.jobTitle || ''),
              address: data.address || '',
              phone: data.phone || '',
              qualification: data.qualification || '',
              birthDate: data.birthDate || '',
              notes: data.notes || '',
              updatedAt: tsToIso(data.updatedAt),
            };
          });
          setSchoolStaff(list);
          markSynced();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'schoolStaff')
      ),

      onSnapshot(
        collection(db, 'leadership'),
        (snap) => {
          const list: LeadershipMember[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: data.id || d.id,
              schoolId: String(data.schoolId || ''),
              schoolName: String(data.schoolName || ''),
              name: String(data.name || ''),
              position: data.position === 'وكيل' ? 'وكيل' : 'مدير مدرسة',
              nationalId: String(data.nationalId || ''),
              code: String(data.code || ''),
              phone: String(data.phone || ''),
              decisionNumber: data.decisionNumber || '',
              notes: data.notes || '',
              updatedAt: tsToIso(data.updatedAt),
            };
          });
          setLeadership(list);
          markSynced();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'leadership')
      ),

      onSnapshot(
        collection(db, 'instructions'),
        (snap) => {
          const list: Instruction[] = snap.docs
            .map((d) => {
              const data = d.data();
              return {
                id: data.id || d.id,
                title: String(data.title || ''),
                body: String(data.body || ''),
                priority: data.priority || 'عادي',
                targetStage: String(data.targetStage || 'all'),
                isActive: Boolean(data.isActive),
                createdAt: tsToIso(data.createdAt),
                updatedAt: tsToIso(data.updatedAt),
              };
            })
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
          setInstructions(list);
          markSynced();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'instructions')
      ),

      onSnapshot(
        collection(db, 'customReports'),
        (snap) => {
          const map: Record<string, any> = {};
          snap.docs.forEach((d) => {
            const data = d.data();
            map[d.id] = {
              ...data,
              updatedAt: tsToIso(data.updatedAt),
            };
          });
          setCustomReports(map);
          markSynced();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'customReports')
      ),

      onSnapshot(
        doc(db, 'settings', 'global'),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            if (data.stageSubjects) {
              setStageSubjects(data.stageSubjects as StageSubjectConfig);
            }
            if (data.defaultQuotas) {
              setDefaultQuotas({
                ...DEFAULT_QUOTAS_FALLBACK,
                ...(data.defaultQuotas as DefaultQuotasConfig),
              });
            }
            markSynced();
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'settings/global')
      ),

      onSnapshot(
        doc(db, 'settings', 'admin_security'),
        (snap) => {
          if (snap.exists()) {
            const pwd = String(snap.data()?.adminPassword || 'admin123');
            setAdminPasswordValue(pwd);
            localStorage.setItem('tansik_admin_password', pwd);
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'settings/admin_security')
      ),
    ];

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, firebaseUser, portalMode, isAdminVerified, markSynced]);

  // Scoped Real-Time Firestore Listeners — Principal Mode
  useEffect(() => {
    if (!authReady || !firebaseUser || portalMode !== 'principal_portal' || !authenticatedSchoolId) {
      return;
    }

    setSyncStatus('syncing');

    const handlePrincipalListenerError = (err: any, op: OperationType, path: string) => {
      const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
      if (msg.includes('permission') || msg.includes('insufficient')) {
        console.error('Principal access revoked or credentials changed:', path, msg);
        setAuthenticatedSchoolId(null);
        setRevocationNotice(
          'تم تغيير كلمة مرور المدرسة أو إيقاف الحساب من الإدارة. يرجى إعادة تسجيل الدخول.'
        );
        return;
      }
      handleFirestoreError(err, op, path);
    };

    const unsubs = [
      onSnapshot(
        query(collection(db, 'schools'), where('id', '==', authenticatedSchoolId)),
        (snap) => {
          if (!snap.empty) {
            const d = snap.docs[0];
            const data = d.data();
            const liveSchool: School = {
              id: data.id || d.id,
              code: String(data.code || ''),
              name: String(data.name || ''),
              stage: data.stage || 'primary',
              type: data.type || 'مشترك',
              classesCount: Number(data.classesCount ?? 0),
              classesPerGrade: data.classesPerGrade || {},
              academicYear: String(data.academicYear || '2025/2026'),
              address: data.address || '',
              boysCount: Number(data.boysCount ?? data.studentBoysCount ?? 0),
              girlsCount: Number(data.girlsCount ?? data.studentGirlsCount ?? 0),
              studentBoysCount: Number(data.studentBoysCount ?? data.boysCount ?? 0),
              studentGirlsCount: Number(data.studentGirlsCount ?? data.girlsCount ?? 0),
              studentTotalCount: Number(data.studentTotalCount ?? 0),
              createdAt: tsToIso(data.createdAt),
              updatedAt: tsToIso(data.updatedAt),
            };
            setSchools((prev) => {
              const exists = prev.some((s) => s.id === liveSchool.id);
              return exists
                ? prev.map((s) => (s.id === liveSchool.id ? { ...s, ...liveSchool } : s))
                : [...prev, liveSchool];
            });
          }
          markSynced();
        },
        (err) => handlePrincipalListenerError(err, OperationType.LIST, `schools/${authenticatedSchoolId}`)
      ),

      onSnapshot(
        query(collection(db, 'teachers'), where('schoolId', '==', authenticatedSchoolId)),
        (snap) => {
          const list: Teacher[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: data.id || d.id,
              name: String(data.name || ''),
              nationalId: String(data.nationalId || ''),
              code: String(data.code || ''),
              subject: String(data.subject || ''),
              schoolId: String(data.schoolId || ''),
              schoolName: String(data.schoolName || ''),
              jobDegree: String(data.jobDegree || 'معلم'),
              legalQuota: Number(data.legalQuota ?? 18),
              actualHours: Number(data.actualHours ?? 18),
              status: data.status || 'أصلي',
              targetSchoolName: data.targetSchoolName || '',
              phone: data.phone || '',
              address: data.address || '',
              qualification: data.qualification || '',
              birthDate: data.birthDate || '',
              notes: data.notes || '',
              updatedAt: tsToIso(data.updatedAt),
            };
          });
          setTeachers((prev) => [
            ...prev.filter((t) => t.schoolId !== authenticatedSchoolId),
            ...list,
          ]);
          markSynced();
        },
        (err) => handlePrincipalListenerError(err, OperationType.LIST, 'teachers')
      ),

      onSnapshot(
        query(collection(db, 'schoolStaff'), where('schoolId', '==', authenticatedSchoolId)),
        (snap) => {
          const list: SchoolStaffMember[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: data.id || d.id,
              schoolId: String(data.schoolId || ''),
              schoolName: String(data.schoolName || ''),
              name: String(data.name || ''),
              nationalId: String(data.nationalId || ''),
              code: String(data.code || ''),
              roleType: data.roleType || 'إداري',
              jobTitle: String(data.jobTitle || ''),
              address: data.address || '',
              phone: data.phone || '',
              qualification: data.qualification || '',
              birthDate: data.birthDate || '',
              notes: data.notes || '',
              updatedAt: tsToIso(data.updatedAt),
            };
          });
          setSchoolStaff((prev) => [
            ...prev.filter((s) => s.schoolId !== authenticatedSchoolId),
            ...list,
          ]);
          markSynced();
        },
        (err) => handlePrincipalListenerError(err, OperationType.LIST, 'schoolStaff')
      ),

      onSnapshot(
        query(collection(db, 'leadership'), where('schoolId', '==', authenticatedSchoolId)),
        (snap) => {
          const list: LeadershipMember[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: data.id || d.id,
              schoolId: String(data.schoolId || ''),
              schoolName: String(data.schoolName || ''),
              name: String(data.name || ''),
              position: data.position === 'وكيل' ? 'وكيل' : 'مدير مدرسة',
              nationalId: String(data.nationalId || ''),
              code: String(data.code || ''),
              phone: String(data.phone || ''),
              decisionNumber: data.decisionNumber || '',
              notes: data.notes || '',
              updatedAt: tsToIso(data.updatedAt),
            };
          });
          setLeadership((prev) => [
            ...prev.filter((l) => l.schoolId !== authenticatedSchoolId),
            ...list,
          ]);
          markSynced();
        },
        (err) => handlePrincipalListenerError(err, OperationType.LIST, 'leadership')
      ),

      onSnapshot(
        doc(db, 'customReports', authenticatedSchoolId),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            setCustomReports((prev) => ({
              ...prev,
              [authenticatedSchoolId]: {
                ...data,
                updatedAt: tsToIso(data.updatedAt),
              },
            }));
          } else {
            setCustomReports((prev) => {
              const next = { ...prev };
              delete next[authenticatedSchoolId];
              return next;
            });
          }
          markSynced();
        },
        (err) =>
          handlePrincipalListenerError(err, OperationType.GET, `customReports/${authenticatedSchoolId}`)
      ),

      onSnapshot(
        doc(db, 'settings', 'global'),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            if (data.stageSubjects) {
              setStageSubjects(data.stageSubjects as StageSubjectConfig);
            }
            if (data.defaultQuotas) {
              setDefaultQuotas({
                ...DEFAULT_QUOTAS_FALLBACK,
                ...(data.defaultQuotas as DefaultQuotasConfig),
              });
            }
            markSynced();
          }
        },
        (err) => handlePrincipalListenerError(err, OperationType.GET, 'settings/global')
      ),

      onSnapshot(
        query(collection(db, 'instructions'), where('isActive', '==', true)),
        (snap) => {
          const list: Instruction[] = snap.docs
            .map((d) => {
              const data = d.data();
              return {
                id: data.id || d.id,
                title: String(data.title || ''),
                body: String(data.body || ''),
                priority: data.priority || 'عادي',
                targetStage: String(data.targetStage || 'all'),
                isActive: Boolean(data.isActive),
                createdAt: tsToIso(data.createdAt),
                updatedAt: tsToIso(data.updatedAt),
              };
            })
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
          setInstructions(list);
          markSynced();
        },
        (err) => handlePrincipalListenerError(err, OperationType.LIST, 'instructions')
      ),
    ];

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, firebaseUser, portalMode, authenticatedSchoolId, markSynced]);

  const runSyncTask = useCallback(
    async (task: () => Promise<void>) => {
      setSyncStatus(navigator.onLine ? 'syncing' : 'offline');
      try {
        await task();
        markSynced();
      } catch (err) {
        setSyncStatus(navigator.onLine ? 'error' : 'offline');
        throw err;
      }
    },
    [markSynced]
  );

  // Merge private school passwords + active flags ONLY for Admin views
  const schoolsForAdmin = useMemo(
    () =>
      schools.map((s) => ({
        ...s,
        password: schoolCredentials[s.id]?.password ?? s.password,
        isActive: schoolCredentials[s.id]?.isActive ?? (s.isActive !== false),
      })),
    [schools, schoolCredentials]
  );

  // Handlers
  const handleAddSchool = (newSch: Omit<School, 'id' | 'createdAt'>) => {
    const password =
      newSch.password || Math.floor(100000 + Math.random() * 900000).toString();
    const isActive = newSch.isActive !== false;
    const created: School = {
      ...newSch,
      password,
      isActive,
      id: `school_${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setSchools((prev) => [...prev, created]);
    setDirectorySchools((prev) => [
      ...prev.filter((d) => d.id !== created.id),
      {
        id: created.id,
        code: created.code,
        name: created.name,
        stage: created.stage,
        type: created.type,
        isPublic: true,
        updatedAt: created.updatedAt,
      },
    ]);
    if (firebaseUser && isAdminVerified) {
      runSyncTask(() => syncAddSchool(created, password, isActive));
    }
  };

  const handleUpdateSchool = (
    id: string,
    updates: Partial<School>,
    asAdmin = portalMode === 'admin_dashboard'
  ) => {
    const currentSchool = schools.find((s) => s.id === id);
    setSchools((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, ...updates, updatedAt: new Date().toISOString() } : s
      )
    );
    if (asAdmin && currentSchool) {
      setDirectorySchools((prev) =>
        prev.map((d) =>
          d.id === id
            ? {
                ...d,
                name: updates.name ?? d.name,
                code: updates.code ?? d.code,
                stage: updates.stage ?? d.stage,
                type: updates.type ?? d.type,
              }
            : d
        )
      );
    }
    if (firebaseUser) {
      runSyncTask(() =>
        syncUpdateSchool(id, updates, {
          isAdmin: asAdmin && isAdminVerified,
          currentSchool,
          newPassword: updates.password,
          isActive: updates.isActive,
        })
      );
    }
  };

  const handleDeleteSchool = (id: string) => {
    const teacherIds = teachers.filter((t) => t.schoolId === id).map((t) => t.id);
    const staffIds = schoolStaff.filter((s) => s.schoolId === id).map((s) => s.id);
    const leadershipIds = leadership.filter((l) => l.schoolId === id).map((l) => l.id);

    setSchools((prev) => prev.filter((s) => s.id !== id));
    setDirectorySchools((prev) => prev.filter((d) => d.id !== id));
    setTeachers((prev) => prev.filter((t) => t.schoolId !== id));
    setLeadership((prev) => prev.filter((l) => l.schoolId !== id));
    setSchoolStaff((prev) => prev.filter((s) => s.schoolId !== id));

    if (firebaseUser && isAdminVerified) {
      runSyncTask(() => syncDeleteSchool(id, { teacherIds, staffIds, leadershipIds }));
    }
  };

  const handleAddTeacher = (newTeacher: Omit<Teacher, 'id' | 'updatedAt'>) => {
    const created: Teacher = {
      ...newTeacher,
      id: `teacher_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      updatedAt: new Date().toISOString(),
    };
    setTeachers((prev) => [...prev, created]);
    if (firebaseUser) {
      runSyncTask(() => syncUpsertTeacher(created));
    }
  };

  const handleUpdateTeacher = (id: string, updates: Partial<Teacher>) => {
    let nextTeacher: Teacher | null = null;
    setTeachers((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          nextTeacher = { ...t, ...updates, updatedAt: new Date().toISOString() };
          return nextTeacher;
        }
        return t;
      })
    );
    if (firebaseUser && nextTeacher) {
      const target = nextTeacher;
      runSyncTask(() => syncUpsertTeacher(target));
    }
  };

  const handleDeleteTeacher = (id: string) => {
    setTeachers((prev) => prev.filter((t) => t.id !== id));
    if (firebaseUser) {
      runSyncTask(() => syncDeleteTeacher(id));
    }
  };

  const handleClearAllTeachers = () => {
    const ids = teachers.map((t) => t.id);
    setTeachers([]);
    if (firebaseUser && isAdminVerified && ids.length > 0) {
      runSyncTask(() => syncClearAllTeachers(ids));
    }
  };

  const handleImportTeachers = (newTeachers: Omit<Teacher, 'id' | 'updatedAt'>[]) => {
    const created: Teacher[] = newTeachers.map((t, idx) => ({
      ...t,
      id: `teacher_${Date.now()}_${idx}`,
      updatedAt: new Date().toISOString(),
    }));
    setTeachers((prev) => [...prev, ...created]);
    if (firebaseUser && isAdminVerified && created.length > 0) {
      runSyncTask(() => syncBatchImportTeachers(created));
    }
  };

  const handleAddLeadership = (newMember: Omit<LeadershipMember, 'id'>) => {
    const created: LeadershipMember = {
      ...newMember,
      id: `lead_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      updatedAt: new Date().toISOString(),
    };
    setLeadership((prev) => [...prev, created]);
    if (firebaseUser) {
      runSyncTask(() => syncUpsertLeadership(created));
    }
  };

  const handleUpdateLeadership = (id: string, updates: Partial<LeadershipMember>) => {
    let nextMember: LeadershipMember | null = null;
    setLeadership((prev) =>
      prev.map((l) => {
        if (l.id === id) {
          nextMember = { ...l, ...updates, updatedAt: new Date().toISOString() };
          return nextMember;
        }
        return l;
      })
    );
    if (firebaseUser && nextMember) {
      const target = nextMember;
      runSyncTask(() => syncUpsertLeadership(target));
    }
  };

  const handleDeleteLeadership = (id: string) => {
    setLeadership((prev) => prev.filter((l) => l.id !== id));
    if (firebaseUser) {
      runSyncTask(() => syncDeleteLeadership(id));
    }
  };

  const handleAddSchoolStaff = (newStaff: Omit<SchoolStaffMember, 'id' | 'updatedAt'>) => {
    const created: SchoolStaffMember = {
      ...newStaff,
      id: `staff_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      updatedAt: new Date().toISOString(),
    };
    setSchoolStaff((prev) => [...prev, created]);
    if (firebaseUser) {
      runSyncTask(() => syncUpsertStaff(created));
    }
  };

  const handleUpdateSchoolStaff = (updated: SchoolStaffMember) => {
    const stamped: SchoolStaffMember = { ...updated, updatedAt: new Date().toISOString() };
    setSchoolStaff((prev) => prev.map((s) => (s.id === stamped.id ? stamped : s)));
    if (firebaseUser) {
      runSyncTask(() => syncUpsertStaff(stamped));
    }
  };

  const handleDeleteSchoolStaff = (id: string) => {
    setSchoolStaff((prev) => prev.filter((s) => s.id !== id));
    if (firebaseUser) {
      runSyncTask(() => syncDeleteStaff(id));
    }
  };

  const handleUpdateStageSubjects = (nextSubjects: StageSubjectConfig) => {
    setStageSubjects(nextSubjects);
    if (firebaseUser && isAdminVerified) {
      runSyncTask(() => syncSaveGlobalSettings(nextSubjects, defaultQuotas));
    }
  };

  const handleUpdateDefaultQuotas = (nextQuotas: DefaultQuotasConfig) => {
    setDefaultQuotas(nextQuotas);
    if (firebaseUser && isAdminVerified) {
      runSyncTask(() => syncSaveGlobalSettings(stageSubjects, nextQuotas));
    }
  };

  const handleUpdateAdminPassword = (newPass: string) => {
    setAdminPasswordValue(newPass);
    localStorage.setItem('tansik_admin_password', newPass);
    if (firebaseUser && isAdminVerified) {
      runSyncTask(() => syncUpdateAdminPassword(newPass));
    }
  };

  const handleSaveInstruction = (
    item: Omit<Instruction, 'createdAt' | 'updatedAt'>,
    isNew: boolean
  ) => {
    const now = new Date().toISOString();
    setInstructions((prev) => {
      if (isNew) {
        return [{ ...item, createdAt: now, updatedAt: now }, ...prev];
      }
      return prev.map((inst) =>
        inst.id === item.id ? { ...inst, ...item, updatedAt: now } : inst
      );
    });
    if (firebaseUser && isAdminVerified) {
      runSyncTask(() => syncUpsertInstruction(item, isNew));
    }
  };

  const handleDeleteInstruction = (id: string) => {
    setInstructions((prev) => prev.filter((inst) => inst.id !== id));
    if (firebaseUser && isAdminVerified) {
      runSyncTask(() => syncDeleteInstruction(id));
    }
  };

  const handleSaveCustomReport = (schoolId: string, report: any) => {
    setCustomReports((prev) => ({ ...prev, [schoolId]: report }));
    if (firebaseUser && isAdminVerified) {
      runSyncTask(() => syncSaveCustomReport(schoolId, report));
    }
  };

  const handleResetCustomReport = (schoolId: string) => {
    setCustomReports((prev) => {
      const next = { ...prev };
      delete next[schoolId];
      return next;
    });
    if (firebaseUser && isAdminVerified) {
      runSyncTask(() => syncDeleteCustomReport(schoolId));
    }
  };

  const handleRestoreData = (data: any) => {
    const nextSchools: School[] = data.schools || schools;
    const nextTeachers: Teacher[] = data.teachers || teachers;
    const nextSubjects: StageSubjectConfig = data.stageSubjects || stageSubjects;
    const nextLeadership: LeadershipMember[] = data.leadership || leadership;
    const nextStaff: SchoolStaffMember[] = data.schoolStaff || schoolStaff;
    const nextCustomReports = data.customReports || customReports;

    setSchools(nextSchools);
    setTeachers(nextTeachers);
    setStageSubjects(nextSubjects);
    setLeadership(nextLeadership);
    setSchoolStaff(nextStaff);
    setCustomReports(nextCustomReports);

    if (firebaseUser && isAdminVerified) {
      runSyncTask(async () => {
        await seedInitialDataIfNeeded({
          schools: nextSchools,
          teachers: nextTeachers,
          leadership: nextLeadership,
          schoolStaff: nextStaff,
          stageSubjects: nextSubjects,
          defaultQuotas,
          adminPassword: adminPasswordValue,
          force: true,
        });
      });
    }
  };

  const handleRestoreSchoolData = (
    schoolId: string,
    updatedSchool: School,
    newTeachers: Teacher[],
    newLeadership: LeadershipMember[],
    newSchoolStaff: SchoolStaffMember[]
  ) => {
    const existingTeacherIds = teachers.filter((t) => t.schoolId === schoolId).map((t) => t.id);
    const existingLeadershipIds = leadership.filter((l) => l.schoolId === schoolId).map((l) => l.id);
    const existingStaffIds = schoolStaff.filter((s) => s.schoolId === schoolId).map((s) => s.id);

    setSchools((prev) => prev.map((s) => (s.id === schoolId ? updatedSchool : s)));
    setTeachers((prev) => [...prev.filter((t) => t.schoolId !== schoolId), ...newTeachers]);
    setLeadership((prev) => [...prev.filter((l) => l.schoolId !== schoolId), ...newLeadership]);
    setSchoolStaff((prev) => [...prev.filter((s) => s.schoolId !== schoolId), ...newSchoolStaff]);

    if (firebaseUser) {
      runSyncTask(() =>
        syncRestoreSchoolBackup({
          school: updatedSchool,
          teachers: newTeachers,
          leadership: newLeadership,
          schoolStaff: newSchoolStaff,
          existingTeacherIds,
          existingLeadershipIds,
          existingStaffIds,
        })
      );
    }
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

    if (firebaseUser && isAdminVerified) {
      runSyncTask(async () => {
        await seedInitialDataIfNeeded({
          schools: INITIAL_SCHOOLS,
          teachers: INITIAL_TEACHERS,
          leadership: INITIAL_LEADERSHIP,
          schoolStaff: INITIAL_SCHOOL_STAFF,
          stageSubjects: INITIAL_SUBJECTS,
          defaultQuotas: DEFAULT_QUOTAS_FALLBACK,
          adminPassword: adminPasswordValue,
          force: true,
        });
      });
    }
  };

  const handleSwitchGoogleAccount = async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      setFirebaseUser(cred.user);
      const adminOk = await isFirebaseAdminUser(cred.user);
      setIsAdminVerified(adminOk);
    } catch {
      // User closed popup
    }
  };

  const handleAdminLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminLoginError('');
    setIsAdminLoggingIn(true);

    try {
      if (!navigator.onLine) {
        const localPass = localStorage.getItem('tansik_admin_password') || 'admin123';
        if (adminLoginPass === localPass) {
          setPortalMode('admin_dashboard');
          setSyncStatus('offline');
        } else {
          setAdminLoginError('الرمز السري غير صحيح! يرجى إدخال الرقم الصحيح.');
        }
        return;
      }

      let activeUser = auth.currentUser;
      if (!activeUser) {
        const cred = await signInWithPopup(auth, googleProvider);
        activeUser = cred.user;
        setFirebaseUser(activeUser);
      }

      const adminOk = await isFirebaseAdminUser(activeUser);
      if (!adminOk) {
        setAdminLoginError(
          `حساب جوجل الحالي (${activeUser.email || 'غير معروف'}) غير مصرح له بإدارة التنسيق. يرجى اختيار حساب الإدارة (${ADMIN_PRIMARY_EMAIL}).`
        );
        return;
      }

      setIsAdminVerified(true);
      await ensureAdminDoc(activeUser);

      const remotePass = await fetchAdminSecurityPassword();
      const expectedPass = remotePass || localStorage.getItem('tansik_admin_password') || 'admin123';

      if (adminLoginPass !== expectedPass) {
        setAdminLoginError('الرمز السري غير صحيح! يرجى إدخال الرقم الصحيح.');
        return;
      }

      setAdminPasswordValue(expectedPass);
      localStorage.setItem('tansik_admin_password', expectedPass);

      await seedInitialDataIfNeeded({
        schools: schoolsForAdmin,
        teachers,
        leadership,
        schoolStaff,
        stageSubjects,
        defaultQuotas,
        adminPassword: expectedPass,
      });

      setPortalMode('admin_dashboard');
      markSynced();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes('popup')) {
        setAdminLoginError('تم إلغاء نافذة تسجيل الدخول بحساب جوجل. يرجى المحاولة مرة أخرى.');
      } else {
        setAdminLoginError('تعذر إتمام التحقق السحابي. تأكد من الاتصال بالإنترنت وحساب الإدارة.');
      }
    } finally {
      setIsAdminLoggingIn(false);
    }
  };

  const handleAuthenticatePrincipal = async (
    schoolId: string,
    password: string
  ): Promise<{ ok: true } | { ok: false; reason: string }> => {
    principalPassRef.current = password;

    if (!navigator.onLine) {
      const cached = schools.find((s) => s.id === schoolId);
      if (cached && cached.password && cached.password === password && cached.isActive !== false) {
        setAuthenticatedSchoolId(schoolId);
        setRevocationNotice('');
        setSyncStatus('offline');
        return { ok: true };
      }
      return {
        ok: false,
        reason: 'لا يوجد اتصال بالإنترنت حالياً. يرجى الاتصال لتسجيل الدخول ومزامنة المدرسة.',
      };
    }

    try {
      let activeUser = auth.currentUser;
      if (!activeUser) {
        const cred = await signInWithPopup(auth, googleProvider);
        activeUser = cred.user;
        setFirebaseUser(activeUser);
      }

      const result = await verifyAndBindPrincipalRole(schoolId, password, activeUser);
      if (result.ok) {
        setAuthenticatedSchoolId(schoolId);
        setRevocationNotice('');
        markSynced();
      }
      return result;
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
      if (msg.includes('popup')) {
        return { ok: false, reason: 'يرجى إتمام اختيار حساب جوجل للتحقق من هوية مدير المدرسة.' };
      }
      return { ok: false, reason: 'تعذر التحقق من بيانات المدرسة. يرجى المحاولة مجدداً.' };
    }
  };

  const menuItems = [
    { id: 'dashboard', label: 'لوحة المؤشرات', icon: LayoutDashboard },
    { id: 'census', label: 'حصر العجز والزيادة للمراحل', icon: BookOpen },
    { id: 'teachers', label: 'تقرير العاملين', icon: Users },
    { id: 'leadership', label: 'بيانات القيادة المدرسية', icon: Award },
    { id: 'schools', label: 'إدارة المدارس', icon: SchoolIcon },
    { id: 'import', label: 'استيراد Excel', icon: UploadCloud },
    { id: 'reports', label: 'التقارير الرسمية', icon: FileBarChart2 },
    { id: 'instructions', label: 'التعليمات والتوجيهات', icon: Megaphone },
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
            <div className="flex justify-center pt-1">
              <SyncStatusBadge
                status={syncStatus}
                lastSyncedAt={lastSyncedAt}
                isOnline={isOnline}
                onSyncNow={handleSyncNow}
              />
            </div>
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

          <form onSubmit={handleAdminLoginSubmit} className="p-6 space-y-4">
            {adminLoginError && (
              <div className="p-3 bg-red-50 border border-red-100 text-red-600 rounded-xl font-bold leading-relaxed">
                {adminLoginError}
              </div>
            )}

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-2">
              <div className="truncate">
                <span className="text-[10px] text-slate-500 block">الحساب المتصل:</span>
                <span className="font-mono font-bold text-slate-800">
                  {firebaseUser?.email || 'سيتم الربط عبر Google عند الدخول'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleSwitchGoogleAccount}
                className="px-2.5 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-[11px] font-bold text-[#003366] flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <RefreshCw size={12} />
                <span>{firebaseUser ? 'تبديل الحساب' : 'ربط الحساب'}</span>
              </button>
            </div>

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
                disabled={isAdminLoggingIn}
                className="flex-1 py-2.5 bg-[#003366] hover:bg-blue-950 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {isAdminLoggingIn && <Loader2 size={15} className="animate-spin" />}
                <span>{isAdminLoggingIn ? 'جاري التحقق والمزامنة...' : 'دخول لوحة التحكم'}</span>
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
        directorySchools={directorySchools}
        teachers={teachers}
        leadership={leadership}
        schoolStaff={schoolStaff}
        stageSubjects={stageSubjects}
        defaultQuotas={defaultQuotas}
        customReports={customReports}
        instructions={instructions}
        authenticatedSchoolId={authenticatedSchoolId}
        revocationNotice={revocationNotice}
        syncStatus={syncStatus}
        lastSyncedAt={lastSyncedAt}
        isOnline={isOnline}
        onSyncNow={handleSyncNow}
        onAuthenticatePrincipal={handleAuthenticatePrincipal}
        onUpdateSchool={(id, updates) => handleUpdateSchool(id, updates, false)}
        onAddTeacher={handleAddTeacher}
        onUpdateTeacher={(t) => handleUpdateTeacher(t.id, t)}
        onDeleteTeacher={handleDeleteTeacher}
        onAddLeadership={handleAddLeadership}
        onUpdateLeadership={handleUpdateLeadership}
        onDeleteLeadership={handleDeleteLeadership}
        onAddSchoolStaff={handleAddSchoolStaff}
        onUpdateSchoolStaff={handleUpdateSchoolStaff}
        onDeleteSchoolStaff={handleDeleteSchoolStaff}
        onLogout={() => {
          principalPassRef.current = '';
          setAuthenticatedSchoolId(null);
          setRevocationNotice('');
          if (auth.currentUser) {
            clearPrincipalRole(auth.currentUser.uid);
          }
          setPortalMode('selection');
        }}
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
      <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl px-4 py-3 print:hidden">
          <div className="text-xs text-slate-600 font-semibold">
            مرحباً، مدير التنسيق العام —{' '}
            <span className="font-mono text-[#003366] font-bold">
              {firebaseUser?.email || ADMIN_PRIMARY_EMAIL}
            </span>
          </div>
          <SyncStatusBadge
            status={syncStatus}
            lastSyncedAt={lastSyncedAt}
            isOnline={isOnline}
            onSyncNow={handleSyncNow}
          />
        </div>

        {activeTab === 'dashboard' && (
          <Dashboard
            schools={schoolsForAdmin}
            teachers={teachers}
            stageSubjects={stageSubjects}
            defaultQuotas={defaultQuotas}
            customReports={customReports}
            schoolStaff={schoolStaff}
            leadership={leadership}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'census' && (
          <UnifiedCensusForm
            schools={schoolsForAdmin}
            teachers={teachers}
            stageSubjects={stageSubjects}
            defaultQuotas={defaultQuotas}
            customReports={customReports}
            schoolStaff={schoolStaff}
            onSaveCustomReport={handleSaveCustomReport}
            onResetCustomReport={handleResetCustomReport}
          />
        )}

        {activeTab === 'teachers' && (
          <TeachersManager
            teachers={teachers}
            schools={schoolsForAdmin}
            schoolStaff={schoolStaff}
            defaultQuotas={defaultQuotas}
            onAddTeacher={handleAddTeacher}
            onUpdateTeacher={handleUpdateTeacher}
            onDeleteTeacher={handleDeleteTeacher}
            onClearAllTeachers={handleClearAllTeachers}
          />
        )}

        {activeTab === 'leadership' && (
          <LeadershipManager
            leadership={leadership}
            schools={schoolsForAdmin}
            onAddLeadership={handleAddLeadership}
            onUpdateLeadership={handleUpdateLeadership}
            onDeleteLeadership={handleDeleteLeadership}
          />
        )}

        {activeTab === 'schools' && (
          <SchoolsManager
            schools={schoolsForAdmin}
            onAddSchool={handleAddSchool}
            onUpdateSchool={(id, upd) => handleUpdateSchool(id, upd, true)}
            onDeleteSchool={handleDeleteSchool}
          />
        )}

        {activeTab === 'import' && (
          <ExcelImporter schools={schoolsForAdmin} onImportTeachers={handleImportTeachers} />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            schools={schoolsForAdmin}
            teachers={teachers}
            stageSubjects={stageSubjects}
            defaultQuotas={defaultQuotas}
            customReports={customReports}
            schoolStaff={schoolStaff}
          />
        )}

        {activeTab === 'instructions' && (
          <InstructionsManager
            instructions={instructions}
            onSaveInstruction={handleSaveInstruction}
            onDeleteInstruction={handleDeleteInstruction}
          />
        )}

        {activeTab === 'backup' && (
          <BackupRestore
            schools={schoolsForAdmin}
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
            schools={schoolsForAdmin}
            stageSubjects={stageSubjects}
            defaultQuotas={defaultQuotas}
            schoolCredentials={schoolCredentials}
            adminPasswordValue={adminPasswordValue}
            onUpdateStageSubjects={handleUpdateStageSubjects}
            onUpdateDefaultQuotas={handleUpdateDefaultQuotas}
            onUpdateAdminPassword={handleUpdateAdminPassword}
            onAddSchool={handleAddSchool}
            onUpdateSchool={(id, upd) => handleUpdateSchool(id, upd, true)}
            onDeleteSchool={handleDeleteSchool}
          />
        )}
      </main>
    </div>
  );
}
