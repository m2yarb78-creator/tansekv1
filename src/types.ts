export type SchoolStage =
  | 'primary'
  | 'preparatory'
  | 'secondary'
  | 'secondary_general'
  | 'basic_education'
  | 'secondary_technical'
  | 'languages';

export const STAGE_MAP: Record<SchoolStage, string> = {
  primary: 'ابتدائي',
  preparatory: 'إعدادي',
  secondary: 'ثانوي',
  secondary_general: 'ثانوي عام',
  basic_education: 'تعليم أساسي',
  secondary_technical: 'ثانوي فني',
  languages: 'رسمي لغات',
};

export function getStageLabel(stage: SchoolStage): string {
  return STAGE_MAP[stage] || stage;
}

export function getCoreStage(stage: SchoolStage): 'primary' | 'preparatory' | 'secondary' {
  if (stage === 'primary' || stage === 'basic_education' || stage === 'languages') {
    return 'primary';
  }
  if (stage === 'preparatory') {
    return 'preparatory';
  }
  return 'secondary';
}

export interface School {
  id: string;
  code: string;
  name: string;
  stage: SchoolStage;
  type: 'بنين' | 'بنات' | 'مشترك';
  classesCount: number;
  classesPerGrade: Record<string, number>;
  academicYear: string;
  address?: string;
  password?: string;
  isActive?: boolean;
  boysCount?: number;
  girlsCount?: number;
  studentBoysCount?: number;
  studentGirlsCount?: number;
  studentTotalCount?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface SchoolDirectoryEntry {
  id: string;
  code: string;
  name: string;
  stage: SchoolStage;
  type: 'بنين' | 'بنات' | 'مشترك';
  isPublic: boolean;
  updatedAt?: string;
}

export interface SchoolPrivateCredential {
  schoolId: string;
  password: string;
  isActive: boolean;
  updatedAt?: string;
}

export interface Teacher {
  id: string;
  name: string;
  nationalId: string;
  code: string;
  subject: string;
  schoolId: string;
  schoolName: string;
  jobDegree: string;
  legalQuota: number;
  actualHours: number;
  status: 'أصلي' | 'منتدب كلي' | 'منتدب جزئي';
  targetSchoolName?: string;
  notes?: string;
  phone?: string;
  address?: string;
  qualification?: string;
  birthDate?: string;
  updatedAt: string;
}

export interface SubjectRequirement {
  name: string;
  quotaPerClass: number;
  teacherLegalQuota?: number;
}

export type StageSubjectConfig = Record<SchoolStage, SubjectRequirement[]>;

export type DefaultQuotasConfig = Record<string, number>;

export interface LeadershipMember {
  id: string;
  schoolId: string;
  schoolName: string;
  name: string;
  position: 'مدير مدرسة' | 'وكيل';
  nationalId: string;
  code: string;
  phone: string;
  decisionNumber?: string;
  notes?: string;
  updatedAt?: string;
}

export type StaffRoleType = 'معلم' | 'اخصائي' | 'مشرف نشاط' | 'إداري' | 'عامل' | 'مشرف نشاط وإداري';

export interface SchoolStaffMember {
  id: string;
  schoolId: string;
  schoolName: string;
  name: string;
  nationalId: string;
  code: string;
  roleType: StaffRoleType;
  jobTitle: string;
  address?: string;
  phone?: string;
  qualification?: string;
  birthDate?: string;
  notes?: string;
  updatedAt: string;
}

export interface SubjectReportRow {
  subjectName: string;
  quotaPerClass: number;
  required: number;
  teachersCount: number;
  totalAvailable: number;
  deficit: number;
  surplus: number;
  deficitTeachers: number;
  surplusTeachers: number;
  status: 'عجز' | 'زيادة' | 'كفاية';
}

export interface ProfessionalReportRow {
  name: string;
  formula: string;
  required: number;
  available: number;
}

export interface SchoolReport {
  schoolId: string;
  schoolName: string;
  subjects: SubjectReportRow[];
  professionals: ProfessionalReportRow[];
  updatedAt?: string;
}

export type InstructionPriority = 'عادي' | 'هام' | 'عاجل';

export interface Instruction {
  id: string;
  title: string;
  body: string;
  priority: InstructionPriority;
  targetStage: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type SyncStatus = 'synced' | 'syncing' | 'offline' | 'error';
