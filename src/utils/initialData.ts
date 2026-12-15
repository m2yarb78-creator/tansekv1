import {
  School,
  Teacher,
  StageSubjectConfig,
  SchoolStaffMember,
  LeadershipMember,
  SubjectRequirement,
  SchoolReport,
  getCoreStage,
} from '../types';

export const INITIAL_SUBJECTS: StageSubjectConfig = {
  primary: [
    { name: 'لغة عربية', quotaPerClass: 10, teacherLegalQuota: 20 },
    { name: 'رياضيات', quotaPerClass: 6, teacherLegalQuota: 20 },
    { name: 'لغة إنجليزية', quotaPerClass: 4, teacherLegalQuota: 20 },
    { name: 'علوم', quotaPerClass: 3, teacherLegalQuota: 20 },
    { name: 'دراسات اجتماعية', quotaPerClass: 3, teacherLegalQuota: 20 },
    { name: 'تربية دينية', quotaPerClass: 2, teacherLegalQuota: 20 },
    { name: 'حاسب آلي', quotaPerClass: 1, teacherLegalQuota: 20 },
  ],
  preparatory: [
    { name: 'لغة عربية', quotaPerClass: 6, teacherLegalQuota: 18 },
    { name: 'لغة إنجليزية', quotaPerClass: 5, teacherLegalQuota: 18 },
    { name: 'رياضيات', quotaPerClass: 5, teacherLegalQuota: 18 },
    { name: 'علوم', quotaPerClass: 4, teacherLegalQuota: 18 },
    { name: 'دراسات اجتماعية', quotaPerClass: 3, teacherLegalQuota: 18 },
    { name: 'تربية دينية', quotaPerClass: 2, teacherLegalQuota: 18 },
    { name: 'حاسب آلي', quotaPerClass: 2, teacherLegalQuota: 18 },
  ],
  secondary: [
    { name: 'لغة عربية', quotaPerClass: 5, teacherLegalQuota: 18 },
    { name: 'لغة إنجليزية', quotaPerClass: 5, teacherLegalQuota: 18 },
    { name: 'لغة ثانية', quotaPerClass: 3, teacherLegalQuota: 18 },
    { name: 'رياضيات', quotaPerClass: 5, teacherLegalQuota: 18 },
    { name: 'فيزياء', quotaPerClass: 3, teacherLegalQuota: 18 },
    { name: 'كيمياء', quotaPerClass: 3, teacherLegalQuota: 18 },
    { name: 'أحياء', quotaPerClass: 3, teacherLegalQuota: 18 },
    { name: 'تاريخ', quotaPerClass: 2, teacherLegalQuota: 18 },
    { name: 'جغرافيا', quotaPerClass: 2, teacherLegalQuota: 18 },
    { name: 'فلسفة ومنطق', quotaPerClass: 2, teacherLegalQuota: 18 },
  ],
  secondary_general: [
    { name: 'لغة عربية', quotaPerClass: 5, teacherLegalQuota: 18 },
    { name: 'لغة إنجليزية', quotaPerClass: 5, teacherLegalQuota: 18 },
    { name: 'لغة ثانية', quotaPerClass: 3, teacherLegalQuota: 18 },
    { name: 'رياضيات', quotaPerClass: 5, teacherLegalQuota: 18 },
    { name: 'فيزياء', quotaPerClass: 3, teacherLegalQuota: 18 },
    { name: 'كيمياء', quotaPerClass: 3, teacherLegalQuota: 18 },
    { name: 'أحياء', quotaPerClass: 3, teacherLegalQuota: 18 },
    { name: 'تاريخ', quotaPerClass: 2, teacherLegalQuota: 18 },
    { name: 'جغرافيا', quotaPerClass: 2, teacherLegalQuota: 18 },
    { name: 'فلسفة ومنطق', quotaPerClass: 2, teacherLegalQuota: 18 },
  ],
  basic_education: [
    { name: 'لغة عربية', quotaPerClass: 8, teacherLegalQuota: 18 },
    { name: 'رياضيات', quotaPerClass: 6, teacherLegalQuota: 18 },
    { name: 'لغة إنجليزية', quotaPerClass: 4, teacherLegalQuota: 18 },
    { name: 'علوم', quotaPerClass: 3, teacherLegalQuota: 18 },
    { name: 'دراسات اجتماعية', quotaPerClass: 3, teacherLegalQuota: 18 },
    { name: 'تربية دينية', quotaPerClass: 2, teacherLegalQuota: 18 },
  ],
  secondary_technical: [
    { name: 'لغة عربية', quotaPerClass: 3, teacherLegalQuota: 18 },
    { name: 'لغة إنجليزية', quotaPerClass: 3, teacherLegalQuota: 18 },
    { name: 'رياضيات عامة', quotaPerClass: 3, teacherLegalQuota: 18 },
    { name: 'مواد تخصصية فنية', quotaPerClass: 12, teacherLegalQuota: 18 },
    { name: 'تدريب عملي', quotaPerClass: 10, teacherLegalQuota: 18 },
  ],
  languages: [
    { name: 'لغة عربية', quotaPerClass: 8, teacherLegalQuota: 20 },
    { name: 'لغة إنجليزية مستوى رفيع', quotaPerClass: 6, teacherLegalQuota: 20 },
    { name: 'Mathematics', quotaPerClass: 6, teacherLegalQuota: 20 },
    { name: 'Science', quotaPerClass: 4, teacherLegalQuota: 20 },
    { name: 'دراسات اجتماعية', quotaPerClass: 3, teacherLegalQuota: 20 },
    { name: 'لغة فرنسية / ثانية', quotaPerClass: 2, teacherLegalQuota: 20 },
  ],
};

export const INITIAL_SCHOOLS: School[] = [
  {
    id: 'school_1',
    code: '120501',
    name: 'مدرسة أبو حماد البلد الابتدائية المشتركة',
    stage: 'primary',
    type: 'مشترك',
    classesCount: 18,
    classesPerGrade: { '1': 3, '2': 3, '3': 3, '4': 3, '5': 3, '6': 3 },
    academicYear: '2025/2026',
    address: 'بندر أبو حماد - الشرقية',
    boysCount: 410,
    girlsCount: 395,
    studentBoysCount: 410,
    studentGirlsCount: 395,
    studentTotalCount: 805,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'school_2',
    code: '120502',
    name: 'مدرسة صلاح سالم الابتدائية بنين',
    stage: 'primary',
    type: 'بنين',
    classesCount: 12,
    classesPerGrade: { '1': 2, '2': 2, '3': 2, '4': 2, '5': 2, '6': 2 },
    academicYear: '2025/2026',
    address: 'شارع الجيش - أبو حماد',
    boysCount: 540,
    girlsCount: 0,
    studentBoysCount: 540,
    studentGirlsCount: 0,
    studentTotalCount: 540,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'school_3',
    code: '120503',
    name: 'مدرسة الشهيد أحمد صبحى الإعدادية بنات',
    stage: 'preparatory',
    type: 'بنات',
    classesCount: 15,
    classesPerGrade: { '1': 5, '2': 5, '3': 5 },
    academicYear: '2025/2026',
    address: 'حي المنشية - أبو حماد',
    boysCount: 0,
    girlsCount: 675,
    studentBoysCount: 0,
    studentGirlsCount: 675,
    studentTotalCount: 675,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'school_4',
    code: '120504',
    name: 'مدرسة السادات الثانوية العسكرية بنين',
    stage: 'secondary_general',
    type: 'بنين',
    classesCount: 21,
    classesPerGrade: { '1': 7, '2': 7, '3': 7 },
    academicYear: '2025/2026',
    address: 'طريق أبو حماد - الزقازيق',
    boysCount: 920,
    girlsCount: 0,
    studentBoysCount: 920,
    studentGirlsCount: 0,
    studentTotalCount: 920,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'school_5',
    code: '120505',
    name: 'مدرسة أبو حماد الثانوية بنات',
    stage: 'secondary_general',
    type: 'بنات',
    classesCount: 18,
    classesPerGrade: { '1': 6, '2': 6, '3': 6 },
    academicYear: '2025/2026',
    address: 'وسط المدينة - أبو حماد',
    boysCount: 0,
    girlsCount: 810,
    studentBoysCount: 0,
    studentGirlsCount: 810,
    studentTotalCount: 810,
    createdAt: new Date().toISOString(),
  },
];

export const INITIAL_TEACHERS: Teacher[] = [
  {
    id: 'teacher_1',
    name: 'أحمد محمود العباسي',
    nationalId: '28510151234567',
    code: '504101',
    subject: 'لغة عربية',
    schoolId: 'school_1',
    schoolName: 'مدرسة أبو حماد البلد الابتدائية المشتركة',
    jobDegree: 'معلم أول أ',
    legalQuota: 20,
    actualHours: 20,
    status: 'أصلي',
    phone: '01012345671',
    address: 'بندر أبو حماد',
    qualification: 'ليسانس آداب وتربية',
    birthDate: '1985-10-15',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'teacher_2',
    name: 'فاطمة السيد عبد الرحمن',
    nationalId: '29005081234568',
    code: '504102',
    subject: 'رياضيات',
    schoolId: 'school_1',
    schoolName: 'مدرسة أبو حماد البلد الابتدائية المشتركة',
    jobDegree: 'معلم أول',
    legalQuota: 20,
    actualHours: 20,
    status: 'أصلي',
    phone: '01012345672',
    address: 'أبو حماد البلد',
    qualification: 'بكالوريوس علوم وتربية',
    birthDate: '1990-05-08',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'teacher_3',
    name: 'محمود حسن إبراهيم',
    nationalId: '28212121234569',
    code: '504103',
    subject: 'لغة إنجليزية',
    schoolId: 'school_3',
    schoolName: 'مدرسة الشهيد أحمد صبحى الإعدادية بنات',
    jobDegree: 'معلم خبير',
    legalQuota: 18,
    actualHours: 18,
    status: 'أصلي',
    phone: '01012345673',
    address: 'المنشية - أبو حماد',
    qualification: 'ليسانس ألسن',
    birthDate: '1982-12-12',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'teacher_4',
    name: 'خالد عبد الله منصور',
    nationalId: '28703191234570',
    code: '504104',
    subject: 'فيزياء',
    schoolId: 'school_4',
    schoolName: 'مدرسة السادات الثانوية العسكرية بنين',
    jobDegree: 'معلم أول أ',
    legalQuota: 18,
    actualHours: 18,
    status: 'أصلي',
    phone: '01012345674',
    address: 'كفر العزازي - أبو حماد',
    qualification: 'بكالوريوس علوم فيزياء',
    birthDate: '1987-03-19',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'teacher_5',
    name: 'سمر محمد فتحي',
    nationalId: '29207221234571',
    code: '504105',
    subject: 'لغة عربية',
    schoolId: 'school_5',
    schoolName: 'مدرسة أبو حماد الثانوية بنات',
    jobDegree: 'معلم',
    legalQuota: 18,
    actualHours: 18,
    status: 'أصلي',
    phone: '01012345675',
    address: 'أبو حماد - الشرقية',
    qualification: 'ليسانس دار العلوم',
    birthDate: '1992-07-22',
    updatedAt: new Date().toISOString(),
  },
];

export const INITIAL_LEADERSHIP: LeadershipMember[] = [
  {
    id: 'lead_1',
    schoolId: 'school_1',
    schoolName: 'مدرسة أبو حماد البلد الابتدائية المشتركة',
    name: 'الأستاذ / عادل مصطفى كامل',
    position: 'مدير مدرسة',
    nationalId: '27204111300412',
    code: '401120',
    phone: '01005544331',
    decisionNumber: 'قرار 142 لسنة 2024',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'lead_2',
    schoolId: 'school_3',
    schoolName: 'مدرسة الشهيد أحمد صبحى الإعدادية بنات',
    name: 'الأستاذة / هدى عبد الفتاح سالم',
    position: 'مدير مدرسة',
    nationalId: '27509181300821',
    code: '401205',
    phone: '01006677882',
    decisionNumber: 'قرار 210 لسنة 2024',
    updatedAt: new Date().toISOString(),
  },
];

export const INITIAL_SCHOOL_STAFF: SchoolStaffMember[] = [
  {
    id: 'staff_1',
    schoolId: 'school_1',
    schoolName: 'مدرسة أبو حماد البلد الابتدائية المشتركة',
    name: 'سعيد عبد العزيز محمد',
    nationalId: '28406151300511',
    code: '601201',
    roleType: 'اخصائي',
    jobTitle: 'أخصائي اجتماعي أول',
    address: 'بندر أبو حماد',
    phone: '01122334455',
    qualification: 'بكالوريوس خدمة اجتماعية',
    birthDate: '1984-06-15',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'staff_2',
    schoolId: 'school_1',
    schoolName: 'مدرسة أبو حماد البلد الابتدائية المشتركة',
    name: 'نادية حسين أحمد',
    nationalId: '28608201300742',
    code: '601202',
    roleType: 'إداري',
    jobTitle: 'كاتب شؤون طلاب',
    address: 'المنشية - أبو حماد',
    phone: '01223344556',
    qualification: 'دبلوم تجارة',
    birthDate: '1986-08-20',
    updatedAt: new Date().toISOString(),
  },
];

export function generateSchoolReport(
  school: School,
  teachers: Teacher[],
  subjectsConfig: SubjectRequirement[],
  schoolStaff: SchoolStaffMember[] = [],
  defaultQuotas?: Record<string, number>
): SchoolReport {
  const schoolTeachers = teachers.filter(
    (t) => t.schoolId === school.id && t.status !== 'منتدب كلي'
  );
  const coreStage = getCoreStage(school.stage);
  const defaultLegalQuota =
    defaultQuotas?.[school.stage] ??
    defaultQuotas?.[coreStage] ??
    (coreStage === 'primary'
      ? Number(localStorage.getItem('default_quota_primary') || '20')
      : coreStage === 'preparatory'
      ? Number(localStorage.getItem('default_quota_preparatory') || '18')
      : Number(localStorage.getItem('default_quota_secondary') || '18'));

  const subjects = (subjectsConfig || []).map((sub) => {
    const matchingTeachers = schoolTeachers.filter(
      (t) => t.subject.trim() === sub.name.trim()
    );
    const required = school.classesCount * sub.quotaPerClass;
    const totalAvailable = matchingTeachers.reduce(
      (sum, t) => sum + (Number(t.actualHours) || Number(t.legalQuota) || 0),
      0
    );
    const teacherLegal = sub.teacherLegalQuota || defaultLegalQuota || 18;
    const diff = totalAvailable - required;
    const deficit = diff < 0 ? Math.abs(diff) : 0;
    const surplus = diff > 0 ? diff : 0;
    const deficitTeachers = deficit > 0 ? Math.ceil(deficit / teacherLegal) : 0;
    const surplusTeachers = surplus > 0 ? Math.floor(surplus / teacherLegal) : 0;

    let status: 'عجز' | 'زيادة' | 'كفاية' = 'كفاية';
    if (deficit > 0) status = 'عجز';
    else if (surplus >= teacherLegal) status = 'زيادة';

    return {
      subjectName: sub.name,
      quotaPerClass: sub.quotaPerClass,
      required,
      teachersCount: matchingTeachers.length,
      totalAvailable,
      deficit,
      surplus,
      deficitTeachers,
      surplusTeachers,
      status,
    };
  });

  const staffAtSchool = schoolStaff.filter((s) => s.schoolId === school.id);
  const countSpecialists = (keyword: string) =>
    staffAtSchool.filter(
      (s) => s.roleType === 'اخصائي' && s.jobTitle.includes(keyword)
    ).length;

  const classes = school.classesCount || 0;
  const professionals = [
    {
      name: 'أخصائي اجتماعي',
      formula: '1 لكل 12 فصل بحد أدنى 1',
      required: Math.max(1, Math.ceil(classes / 12)),
      available: countSpecialists('اجتماعي'),
    },
    {
      name: 'أخصائي نفسي',
      formula: '1 لكل مدرسة (أكثر من 10 فصول)',
      required: classes >= 10 ? 1 : 0,
      available: countSpecialists('نفسي'),
    },
    {
      name: 'أخصائي مكتبات',
      formula: '1 لكل مدرسة',
      required: 1,
      available: countSpecialists('مكتب'),
    },
    {
      name: 'أخصائي تطوير تكنولوجي',
      formula: '1 لكل مدرسة',
      required: 1,
      available:
        countSpecialists('تطوير') +
        schoolTeachers.filter((t) => t.subject.includes('تطوير')).length,
    },
    {
      name: 'تربية رياضية وفنية',
      formula: '1 لكل 10 فصول',
      required: Math.max(1, Math.ceil(classes / 10)),
      available:
        staffAtSchool.filter(
          (s) =>
            s.roleType === 'مشرف نشاط' ||
            s.jobTitle.includes('رياضية') ||
            s.jobTitle.includes('فنية')
        ).length +
        schoolTeachers.filter(
          (t) => t.subject.includes('رياضية') || t.subject.includes('فنية')
        ).length,
    },
  ];

  return {
    schoolId: school.id,
    schoolName: school.name,
    subjects,
    professionals,
  };
}
