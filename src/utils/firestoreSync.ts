import { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ADMIN_PRIMARY_EMAIL,
  OperationType,
  db,
  handleFirestoreError,
  sha256Hex,
} from '../firebase';
import {
  DefaultQuotasConfig,
  Instruction,
  InstructionPriority,
  LeadershipMember,
  School,
  SchoolDirectoryEntry,
  SchoolReport,
  SchoolStaffMember,
  SchoolStage,
  StageSubjectConfig,
  Teacher,
} from '../types';

export function tsToIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as any).toDate === 'function') {
    return (val as any).toDate().toISOString();
  }
  return new Date().toISOString();
}

export function sanitizeId(raw: string, prefix = 'id'): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_');
  const base = cleaned.length > 0 ? cleaned : `${prefix}_${Date.now()}`;
  return base.slice(0, 128);
}

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  const str = String(val ?? fallback).trim();
  return str.slice(0, maxLen);
}

function clampNum(val: unknown, min: number, max: number, fallback = 0): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function buildSchoolPayload(school: School, isCreate: boolean) {
  const type: 'بنين' | 'بنات' | 'مشترك' = ['بنين', 'بنات', 'مشترك'].includes(school.type)
    ? school.type
    : 'مشترك';
  const boys = clampNum(school.studentBoysCount ?? school.boysCount ?? 0, 0, 50000, 0);
  const girls = clampNum(school.studentGirlsCount ?? school.girlsCount ?? 0, 0, 50000, 0);
  const payload: Record<string, any> = {
    id: sanitizeId(school.id, 'school'),
    code: clampStr(school.code || '100000', 40, '100000') || '100000',
    name: clampStr(school.name || 'مدرسة', 200, 'مدرسة') || 'مدرسة',
    stage: clampStr(school.stage || 'primary', 40, 'primary') as SchoolStage,
    type,
    classesCount: clampNum(school.classesCount ?? 1, 0, 500, 1),
    classesPerGrade:
      school.classesPerGrade && typeof school.classesPerGrade === 'object'
        ? school.classesPerGrade
        : {},
    academicYear: clampStr(school.academicYear || '2025/2026', 40, '2025/2026') || '2025/2026',
    address: clampStr(school.address ?? '', 300, ''),
    boysCount: boys,
    girlsCount: girls,
    studentBoysCount: boys,
    studentGirlsCount: girls,
    studentTotalCount: clampNum(school.studentTotalCount ?? boys + girls, 0, 100000, boys + girls),
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

function buildDirectoryPayload(school: School) {
  const type: 'بنين' | 'بنات' | 'مشترك' = ['بنين', 'بنات', 'مشترك'].includes(school.type)
    ? school.type
    : 'مشترك';
  return {
    id: sanitizeId(school.id, 'school'),
    code: clampStr(school.code || '100000', 40, '100000') || '100000',
    name: clampStr(school.name || 'مدرسة', 200, 'مدرسة') || 'مدرسة',
    stage: clampStr(school.stage || 'primary', 40, 'primary'),
    type,
    isPublic: true,
    updatedAt: serverTimestamp(),
  };
}

function buildTeacherPayload(t: Teacher) {
  const status = (['أصلي', 'منتدب كلي', 'منتدب جزئي'].includes(t.status)
    ? t.status
    : 'أصلي') as 'أصلي' | 'منتدب كلي' | 'منتدب جزئي';
  const payload: Record<string, any> = {
    id: sanitizeId(t.id, 'teacher'),
    name: clampStr(t.name || 'معلم', 160, 'معلم') || 'معلم',
    nationalId: clampStr(t.nationalId ?? '', 20, ''),
    code: clampStr(t.code || `T_${Date.now()}`, 40, `T_${Date.now()}`) || `T_${Date.now()}`,
    subject: clampStr(t.subject || 'عام', 100, 'عام') || 'عام',
    schoolId: sanitizeId(t.schoolId, 'school'),
    schoolName: clampStr(t.schoolName || 'مدرسة', 200, 'مدرسة') || 'مدرسة',
    jobDegree: clampStr(t.jobDegree || 'معلم', 80, 'معلم') || 'معلم',
    legalQuota: clampNum(t.legalQuota, 0, 60, 18),
    actualHours: clampNum(t.actualHours, 0, 60, 18),
    status,
    phone: clampStr(t.phone ?? '', 30, ''),
    address: clampStr(t.address ?? '', 250, ''),
    qualification: clampStr(t.qualification ?? '', 160, ''),
    birthDate: clampStr(t.birthDate ?? '', 30, ''),
    notes: clampStr(t.notes ?? '', 500, ''),
    updatedAt: serverTimestamp(),
  };
  if (status !== 'أصلي' && t.targetSchoolName) {
    payload.targetSchoolName = clampStr(t.targetSchoolName, 200, '');
  } else {
    payload.targetSchoolName = '';
  }
  return payload;
}

function buildStaffPayload(s: SchoolStaffMember) {
  const allowedRoles = ['معلم', 'اخصائي', 'مشرف نشاط', 'إداري', 'عامل', 'مشرف نشاط وإداري'];
  const roleType = allowedRoles.includes(s.roleType) ? s.roleType : 'إداري';
  return {
    id: sanitizeId(s.id, 'staff'),
    schoolId: sanitizeId(s.schoolId, 'school'),
    schoolName: clampStr(s.schoolName || 'مدرسة', 200, 'مدرسة') || 'مدرسة',
    name: clampStr(s.name || 'موظف', 160, 'موظف') || 'موظف',
    nationalId: clampStr(s.nationalId ?? '', 20, ''),
    code: clampStr(s.code ?? '', 40, ''),
    roleType,
    jobTitle: clampStr(s.jobTitle || 'موظف', 120, 'موظف') || 'موظف',
    address: clampStr(s.address ?? '', 250, ''),
    phone: clampStr(s.phone ?? '', 30, ''),
    qualification: clampStr(s.qualification ?? '', 160, ''),
    birthDate: clampStr(s.birthDate ?? '', 30, ''),
    notes: clampStr(s.notes ?? '', 500, ''),
    updatedAt: serverTimestamp(),
  };
}

function buildLeadershipPayload(m: LeadershipMember) {
  const position = m.position === 'وكيل' ? 'وكيل' : 'مدير مدرسة';
  return {
    id: sanitizeId(m.id, 'lead'),
    schoolId: sanitizeId(m.schoolId, 'school'),
    schoolName: clampStr(m.schoolName || 'مدرسة', 200, 'مدرسة') || 'مدرسة',
    name: clampStr(m.name || 'قيادة مدرسية', 160, 'قيادة مدرسية') || 'قيادة مدرسية',
    position,
    nationalId: clampStr(m.nationalId ?? '', 20, ''),
    code: clampStr(m.code ?? '', 40, ''),
    phone: clampStr(m.phone ?? '', 30, ''),
    decisionNumber: clampStr(m.decisionNumber ?? '', 120, ''),
    notes: clampStr(m.notes ?? '', 500, ''),
    updatedAt: serverTimestamp(),
  };
}

export async function isFirebaseAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === ADMIN_PRIMARY_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function ensureAdminDoc(user: User): Promise<void> {
  if (!user.email) return;
  const path = `admins/${user.uid}`;
  try {
    const ref = doc(db, 'admins', user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        email: clampStr(user.email, 200),
        displayName: clampStr(user.displayName || 'مدير التنسيق', 150),
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPublicSchoolDirectory(): Promise<SchoolDirectoryEntry[]> {
  const path = 'schoolDirectory';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        code: String(data.code || ''),
        name: String(data.name || ''),
        stage: (data.stage || 'primary') as SchoolStage,
        type: (data.type || 'مشترك') as 'بنين' | 'بنات' | 'مشترك',
        isPublic: Boolean(data.isPublic),
        updatedAt: tsToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAdminSecurityPassword(): Promise<string | null> {
  const path = 'settings/admin_security';
  try {
    const snap = await getDoc(doc(db, 'settings', 'admin_security'));
    if (!snap.exists()) return null;
    return String(snap.data()?.adminPassword || '');
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function verifyAndBindPrincipalRole(
  schoolId: string,
  password: string,
  user: User
): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!user.emailVerified) {
    return { ok: false, reason: 'يرجى تأكيد البريد الإلكتروني لحساب جوجل أولاً.' };
  }
  const cleanSchoolId = sanitizeId(schoolId, 'school');
  const cleanPass = String(password || '').trim();
  if (!cleanPass) {
    return { ok: false, reason: 'يرجى إدخال الرقم السري للمدرسة.' };
  }
  const proofHash = await sha256Hex(`${cleanSchoolId}:${cleanPass}`);
  const roleRef = doc(db, 'userRoles', user.uid);
  const path = `userRoles/${user.uid}`;

  try {
    const existingSnap = await getDoc(roleRef);
    if (!existingSnap.exists()) {
      await setDoc(roleRef, {
        uid: user.uid,
        role: 'principal',
        schoolId: cleanSchoolId,
        proofHash,
        email: clampStr(user.email || 'principal@abuhammad.edu.eg', 200),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(roleRef, {
        schoolId: cleanSchoolId,
        proofHash,
        email: clampStr(user.email || 'principal@abuhammad.edu.eg', 200),
        updatedAt: serverTimestamp(),
      });
    }
    return { ok: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    if (msg.includes('permission') || msg.includes('insufficient')) {
      return {
        ok: false,
        reason: 'الرقم السري غير صحيح أو حساب المدرسة موقوف مؤقتاً من الإدارة!',
      };
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearPrincipalRole(uid: string): Promise<void> {
  const path = `userRoles/${uid}`;
  try {
    await deleteDoc(doc(db, 'userRoles', uid));
  } catch {
    // Non-fatal on logout if document doesn't exist
  }
}

async function commitOperationsInBatches(
  ops: Array<(batch: ReturnType<typeof writeBatch>) => void>
) {
  const CHUNK = 350;
  for (let i = 0; i < ops.length; i += CHUNK) {
    const batch = writeBatch(db);
    const slice = ops.slice(i, i + CHUNK);
    slice.forEach((fn) => fn(batch));
    await batch.commit();
  }
}

export async function seedInitialDataIfNeeded(params: {
  schools: School[];
  teachers: Teacher[];
  leadership: LeadershipMember[];
  schoolStaff: SchoolStaffMember[];
  stageSubjects: StageSubjectConfig;
  defaultQuotas: DefaultQuotasConfig;
  adminPassword: string;
  force?: boolean;
}): Promise<boolean> {
  const settingsRef = doc(db, 'settings', 'global');
  try {
    if (!params.force) {
      const snap = await getDoc(settingsRef);
      if (snap.exists() && snap.data()?.seeded === true) {
        return false;
      }
    }

    const existingSchoolsSnap = await getDocs(collection(db, 'schools'));
    const existingSchoolIds = new Set(existingSchoolsSnap.docs.map((d) => d.id));

    const existingInstSnap = await getDocs(collection(db, 'instructions'));
    const existingInstIds = new Set(existingInstSnap.docs.map((d) => d.id));

    const schoolOps: Array<(b: ReturnType<typeof writeBatch>) => void> = [];
    const dependentOps: Array<(b: ReturnType<typeof writeBatch>) => void> = [];

    for (const s of params.schools) {
      const schId = sanitizeId(s.id, 'school');
      const pass = clampStr(s.password || Math.floor(1000 + Math.random() * 9000).toString(), 64);
      const isActive = s.isActive !== false;
      const hash = await sha256Hex(`${schId}:${pass}`);

      if (existingSchoolIds.has(schId)) {
        const updatePayload = buildSchoolPayload({ ...s, id: schId }, false);
        schoolOps.push((b) => b.update(doc(db, 'schools', schId), updatePayload));
      } else {
        schoolOps.push((b) =>
          b.set(doc(db, 'schools', schId), buildSchoolPayload({ ...s, id: schId }, true))
        );
      }

      schoolOps.push((b) =>
        b.set(doc(db, 'schoolDirectory', schId), buildDirectoryPayload({ ...s, id: schId }))
      );
      schoolOps.push((b) =>
        b.set(doc(db, 'schools_private', schId), {
          schoolId: schId,
          password: pass,
          isActive,
          updatedAt: serverTimestamp(),
        })
      );
      schoolOps.push((b) =>
        b.set(doc(db, 'schoolAuthLookup', schId), {
          schoolId: schId,
          passwordHash: hash,
          isActive,
          updatedAt: serverTimestamp(),
        })
      );
    }

    // Phase 1: commit schools + directory + credentials first so dependent existence checks always succeed
    await commitOperationsInBatches(schoolOps);

    for (const t of params.teachers) {
      const tid = sanitizeId(t.id, 'teacher');
      dependentOps.push((b) => b.set(doc(db, 'teachers', tid), buildTeacherPayload({ ...t, id: tid })));
    }

    for (const st of params.schoolStaff) {
      const sid = sanitizeId(st.id, 'staff');
      dependentOps.push((b) => b.set(doc(db, 'schoolStaff', sid), buildStaffPayload({ ...st, id: sid })));
    }

    for (const ld of params.leadership) {
      const lid = sanitizeId(ld.id, 'lead');
      dependentOps.push((b) => b.set(doc(db, 'leadership', lid), buildLeadershipPayload({ ...ld, id: lid })));
    }

    dependentOps.push((b) =>
      b.set(settingsRef, {
        stageSubjects: params.stageSubjects,
        defaultQuotas: params.defaultQuotas,
        seeded: true,
        updatedAt: serverTimestamp(),
      })
    );

    dependentOps.push((b) =>
      b.set(doc(db, 'settings', 'admin_security'), {
        adminPassword: clampStr(params.adminPassword || 'admin123', 100),
        updatedAt: serverTimestamp(),
      })
    );

    const starterInstructions: Array<{
      id: string;
      title: string;
      body: string;
      priority: InstructionPriority;
      targetStage: string;
      isActive: boolean;
    }> = [
      {
        id: 'inst_welcome_1',
        title: 'تحديث بيانات المعلمين والأنصبة الفعلية للعام الدراسي',
        body: 'على السادة مديري المدارس مراجعة بيانات المعلمين والأنصبة الفعلية وحالات الندب الكلي والجزئي وتحديث أعداد الفصول والطلاب تمهيداً لاعتماد حركة التنسيق.',
        priority: 'هام',
        targetStage: 'all',
        isActive: true,
      },
      {
        id: 'inst_welcome_2',
        title: 'استكمال بيانات الإداريين ومشرفي النشاط والقيادات',
        body: 'يرجى التأكد من تسجيل الرقم القومي والكود المالي ورقم الهاتف والعنوان لجميع العاملين والقيادات المدرسية داخل بوابة المدرسة.',
        priority: 'عادي',
        targetStage: 'all',
        isActive: true,
      },
    ];

    for (const inst of starterInstructions) {
      if (existingInstIds.has(inst.id)) {
        dependentOps.push((b) =>
          b.update(doc(db, 'instructions', inst.id), {
            title: inst.title,
            body: inst.body,
            priority: inst.priority,
            targetStage: inst.targetStage,
            isActive: inst.isActive,
            updatedAt: serverTimestamp(),
          })
        );
      } else {
        dependentOps.push((b) =>
          b.set(doc(db, 'instructions', inst.id), {
            ...inst,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }
    }

    // Phase 2: commit dependent records, settings, and starter instructions
    await commitOperationsInBatches(dependentOps);
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/global');
  }
}

export async function syncAddSchool(
  school: School,
  password: string,
  isActive = true
): Promise<void> {
  const schId = sanitizeId(school.id, 'school');
  const cleanPass = clampStr(password || '123456', 64) || '123456';
  const hash = await sha256Hex(`${schId}:${cleanPass}`);
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'schools', schId), buildSchoolPayload({ ...school, id: schId }, true));
    batch.set(doc(db, 'schoolDirectory', schId), buildDirectoryPayload({ ...school, id: schId }));
    batch.set(doc(db, 'schools_private', schId), {
      schoolId: schId,
      password: cleanPass,
      isActive,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'schoolAuthLookup', schId), {
      schoolId: schId,
      passwordHash: hash,
      isActive,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `schools/${schId}`);
  }
}

export async function syncUpdateSchool(
  schoolId: string,
  updates: Partial<School>,
  options: {
    isAdmin: boolean;
    currentSchool?: School;
    newPassword?: string;
    isActive?: boolean;
  }
): Promise<void> {
  const schId = sanitizeId(schoolId, 'school');
  try {
    const batch = writeBatch(db);
    const schoolRef = doc(db, 'schools', schId);

    const schoolPatch: Record<string, any> = {
      updatedAt: serverTimestamp(),
    };

    if (updates.name !== undefined) schoolPatch.name = clampStr(updates.name, 200);
    if (updates.academicYear !== undefined)
      schoolPatch.academicYear = clampStr(updates.academicYear, 40) || '2025/2026';
    if (updates.address !== undefined) schoolPatch.address = clampStr(updates.address, 300);
    if (updates.classesCount !== undefined)
      schoolPatch.classesCount = clampNum(updates.classesCount, 0, 500, 1);

    const boys =
      updates.studentBoysCount ??
      updates.boysCount ??
      options.currentSchool?.studentBoysCount ??
      options.currentSchool?.boysCount;
    const girls =
      updates.studentGirlsCount ??
      updates.girlsCount ??
      options.currentSchool?.studentGirlsCount ??
      options.currentSchool?.girlsCount;

    if (
      updates.boysCount !== undefined ||
      updates.studentBoysCount !== undefined ||
      updates.girlsCount !== undefined ||
      updates.studentGirlsCount !== undefined
    ) {
      const bVal = clampNum(boys ?? 0, 0, 50000, 0);
      const gVal = clampNum(girls ?? 0, 0, 50000, 0);
      schoolPatch.boysCount = bVal;
      schoolPatch.girlsCount = gVal;
      schoolPatch.studentBoysCount = bVal;
      schoolPatch.studentGirlsCount = gVal;
      schoolPatch.studentTotalCount = clampNum(
        updates.studentTotalCount ?? bVal + gVal,
        0,
        100000,
        bVal + gVal
      );
    }

    if (options.isAdmin) {
      if (updates.code !== undefined)
        schoolPatch.code = clampStr(updates.code, 40) || '100000';
      if (updates.stage !== undefined)
        schoolPatch.stage = clampStr(updates.stage, 40) as SchoolStage;
      if (updates.type !== undefined && ['بنين', 'بنات', 'مشترك'].includes(updates.type)) {
        schoolPatch.type = updates.type;
      }
      if (updates.classesPerGrade !== undefined) {
        schoolPatch.classesPerGrade = updates.classesPerGrade;
      }

      if (options.currentSchool) {
        const merged: School = { ...options.currentSchool, ...updates, id: schId };
        batch.set(doc(db, 'schoolDirectory', schId), buildDirectoryPayload(merged));
      }

      const pass = options.newPassword ?? updates.password;
      const activeFlag = options.isActive ?? updates.isActive;
      if (pass !== undefined || activeFlag !== undefined) {
        const privSnap = await getDoc(doc(db, 'schools_private', schId));
        const prevPass = privSnap.exists() ? String(privSnap.data()?.password || '123456') : '123456';
        const prevActive = privSnap.exists() ? Boolean(privSnap.data()?.isActive) : true;
        const nextPass = clampStr(pass !== undefined ? pass : prevPass, 64) || '123456';
        const nextActive = activeFlag !== undefined ? Boolean(activeFlag) : prevActive;
        const nextHash = await sha256Hex(`${schId}:${nextPass}`);

        batch.set(doc(db, 'schools_private', schId), {
          schoolId: schId,
          password: nextPass,
          isActive: nextActive,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'schoolAuthLookup', schId), {
          schoolId: schId,
          passwordHash: nextHash,
          isActive: nextActive,
          updatedAt: serverTimestamp(),
        });
      }
    }

    batch.update(schoolRef, schoolPatch);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `schools/${schId}`);
  }
}

export async function syncDeleteSchool(
  schoolId: string,
  relatedIds: { teacherIds: string[]; staffIds: string[]; leadershipIds: string[] }
): Promise<void> {
  const schId = sanitizeId(schoolId, 'school');
  try {
    const ops: Array<(b: ReturnType<typeof writeBatch>) => void> = [
      (b) => b.delete(doc(db, 'schools', schId)),
      (b) => b.delete(doc(db, 'schoolDirectory', schId)),
      (b) => b.delete(doc(db, 'schools_private', schId)),
      (b) => b.delete(doc(db, 'schoolAuthLookup', schId)),
      (b) => b.delete(doc(db, 'customReports', schId)),
      ...relatedIds.teacherIds.map((id) => (b: any) => b.delete(doc(db, 'teachers', id))),
      ...relatedIds.staffIds.map((id) => (b: any) => b.delete(doc(db, 'schoolStaff', id))),
      ...relatedIds.leadershipIds.map((id) => (b: any) => b.delete(doc(db, 'leadership', id))),
    ];
    await commitOperationsInBatches(ops);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `schools/${schId}`);
  }
}

export async function syncUpsertTeacher(teacher: Teacher): Promise<void> {
  const id = sanitizeId(teacher.id, 'teacher');
  const path = `teachers/${id}`;
  try {
    await setDoc(doc(db, 'teachers', id), buildTeacherPayload({ ...teacher, id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncDeleteTeacher(id: string): Promise<void> {
  const path = `teachers/${id}`;
  try {
    await deleteDoc(doc(db, 'teachers', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncBatchImportTeachers(teachersList: Teacher[]): Promise<void> {
  try {
    const ops = teachersList.map((t) => {
      const id = sanitizeId(t.id, 'teacher');
      return (b: ReturnType<typeof writeBatch>) =>
        b.set(doc(db, 'teachers', id), buildTeacherPayload({ ...t, id }));
    });
    await commitOperationsInBatches(ops);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'teachers');
  }
}

export async function syncClearAllTeachers(teacherIds: string[]): Promise<void> {
  try {
    const ops = teacherIds.map(
      (id) => (b: ReturnType<typeof writeBatch>) => b.delete(doc(db, 'teachers', id))
    );
    await commitOperationsInBatches(ops);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'teachers');
  }
}

export async function syncUpsertStaff(staff: SchoolStaffMember): Promise<void> {
  const id = sanitizeId(staff.id, 'staff');
  const path = `schoolStaff/${id}`;
  try {
    await setDoc(doc(db, 'schoolStaff', id), buildStaffPayload({ ...staff, id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncDeleteStaff(id: string): Promise<void> {
  const path = `schoolStaff/${id}`;
  try {
    await deleteDoc(doc(db, 'schoolStaff', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncUpsertLeadership(member: LeadershipMember): Promise<void> {
  const id = sanitizeId(member.id, 'lead');
  const path = `leadership/${id}`;
  try {
    await setDoc(doc(db, 'leadership', id), buildLeadershipPayload({ ...member, id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncDeleteLeadership(id: string): Promise<void> {
  const path = `leadership/${id}`;
  try {
    await deleteDoc(doc(db, 'leadership', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncSaveGlobalSettings(
  stageSubjects: StageSubjectConfig,
  defaultQuotas: DefaultQuotasConfig
): Promise<void> {
  const path = 'settings/global';
  try {
    await setDoc(doc(db, 'settings', 'global'), {
      stageSubjects,
      defaultQuotas,
      seeded: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncUpdateAdminPassword(adminPassword: string): Promise<void> {
  const path = 'settings/admin_security';
  try {
    await setDoc(doc(db, 'settings', 'admin_security'), {
      adminPassword: clampStr(adminPassword, 100) || 'admin123',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncUpsertInstruction(
  instruction: Omit<Instruction, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const id = sanitizeId(instruction.id, 'inst');
  const path = `instructions/${id}`;
  const priority: InstructionPriority = ['عادي', 'هام', 'عاجل'].includes(instruction.priority)
    ? instruction.priority
    : 'عادي';
  try {
    if (isNew) {
      await setDoc(doc(db, 'instructions', id), {
        id,
        title: clampStr(instruction.title, 200),
        body: clampStr(instruction.body, 2000),
        priority,
        targetStage: clampStr(instruction.targetStage || 'all', 40) || 'all',
        isActive: Boolean(instruction.isActive),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'instructions', id), {
        title: clampStr(instruction.title, 200),
        body: clampStr(instruction.body, 2000),
        priority,
        targetStage: clampStr(instruction.targetStage || 'all', 40) || 'all',
        isActive: Boolean(instruction.isActive),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncDeleteInstruction(id: string): Promise<void> {
  const path = `instructions/${id}`;
  try {
    await deleteDoc(doc(db, 'instructions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncSaveCustomReport(
  schoolId: string,
  report: SchoolReport
): Promise<void> {
  const schId = sanitizeId(schoolId, 'school');
  const path = `customReports/${schId}`;
  try {
    await setDoc(doc(db, 'customReports', schId), {
      schoolId: schId,
      schoolName: clampStr(report.schoolName || 'مدرسة', 200),
      subjects: Array.isArray(report.subjects) ? report.subjects.slice(0, 60) : [],
      professionals: Array.isArray(report.professionals) ? report.professionals.slice(0, 30) : [],
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncDeleteCustomReport(schoolId: string): Promise<void> {
  const schId = sanitizeId(schoolId, 'school');
  const path = `customReports/${schId}`;
  try {
    await deleteDoc(doc(db, 'customReports', schId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncRestoreSchoolBackup(params: {
  school: School;
  teachers: Teacher[];
  leadership: LeadershipMember[];
  schoolStaff: SchoolStaffMember[];
  existingTeacherIds: string[];
  existingLeadershipIds: string[];
  existingStaffIds: string[];
}): Promise<void> {
  const schId = sanitizeId(params.school.id, 'school');
  try {
    const ops: Array<(b: ReturnType<typeof writeBatch>) => void> = [];

    const boys = clampNum(params.school.studentBoysCount ?? params.school.boysCount ?? 0, 0, 50000, 0);
    const girls = clampNum(params.school.studentGirlsCount ?? params.school.girlsCount ?? 0, 0, 50000, 0);
    ops.push((b) =>
      b.update(doc(db, 'schools', schId), {
        name: clampStr(params.school.name, 200),
        academicYear: clampStr(params.school.academicYear || '2025/2026', 40),
        address: clampStr(params.school.address ?? '', 300),
        classesCount: clampNum(params.school.classesCount, 0, 500, 1),
        boysCount: boys,
        girlsCount: girls,
        studentBoysCount: boys,
        studentGirlsCount: girls,
        studentTotalCount: clampNum(params.school.studentTotalCount ?? boys + girls, 0, 100000, boys + girls),
        updatedAt: serverTimestamp(),
      })
    );

    const nextTIds = new Set(params.teachers.map((t) => sanitizeId(t.id, 'teacher')));
    const nextLIds = new Set(params.leadership.map((l) => sanitizeId(l.id, 'lead')));
    const nextSIds = new Set(params.schoolStaff.map((s) => sanitizeId(s.id, 'staff')));

    params.existingTeacherIds
      .filter((id) => !nextTIds.has(id))
      .forEach((id) => ops.push((b) => b.delete(doc(db, 'teachers', id))));
    params.existingLeadershipIds
      .filter((id) => !nextLIds.has(id))
      .forEach((id) => ops.push((b) => b.delete(doc(db, 'leadership', id))));
    params.existingStaffIds
      .filter((id) => !nextSIds.has(id))
      .forEach((id) => ops.push((b) => b.delete(doc(db, 'schoolStaff', id))));

    params.teachers.forEach((t) => {
      const id = sanitizeId(t.id, 'teacher');
      ops.push((b) => b.set(doc(db, 'teachers', id), buildTeacherPayload({ ...t, id, schoolId: schId })));
    });
    params.leadership.forEach((l) => {
      const id = sanitizeId(l.id, 'lead');
      ops.push((b) => b.set(doc(db, 'leadership', id), buildLeadershipPayload({ ...l, id, schoolId: schId })));
    });
    params.schoolStaff.forEach((s) => {
      const id = sanitizeId(s.id, 'staff');
      ops.push((b) => b.set(doc(db, 'schoolStaff', id), buildStaffPayload({ ...s, id, schoolId: schId })));
    });

    await commitOperationsInBatches(ops);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `schools/${schId}`);
  }
}
