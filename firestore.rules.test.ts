// Security rule verification specification for Abu Hammad Coordination Platform
// Covers the 12 adversarial "Dirty Dozen" payloads defined in security_spec.md

export const DIRTY_DOZEN_CASES = [
  { id: 1, path: '/teachers/teacher_1', op: 'get', actor: 'unauthenticated', expected: 'PERMISSION_DENIED' },
  { id: 2, path: '/schools_private/school_1', op: 'get', actor: 'unauthenticated', expected: 'PERMISSION_DENIED' },
  { id: 3, path: '/schools_private', op: 'list', actor: 'principal_school_1', expected: 'PERMISSION_DENIED' },
  { id: 4, path: '/schoolAuthLookup/school_1', op: 'get', actor: 'principal_school_1', expected: 'PERMISSION_DENIED' },
  { id: 5, path: '/userRoles/uid_attacker', op: 'create', actor: 'verified_user', payload: { role: 'principal', schoolId: 'school_2', proofHash: 'invalid' }, expected: 'PERMISSION_DENIED' },
  { id: 6, path: '/settings/global', op: 'update', actor: 'principal_school_1', expected: 'PERMISSION_DENIED' },
  { id: 7, path: '/instructions/inst_1', op: 'create', actor: 'principal_school_1', expected: 'PERMISSION_DENIED' },
  { id: 8, path: '/teachers', op: 'list', actor: 'principal_school_1', query: 'schoolId == school_2', expected: 'PERMISSION_DENIED' },
  { id: 9, path: '/teachers/t_evil', op: 'create', actor: 'principal_school_1', payload: { schoolId: 'school_2' }, expected: 'PERMISSION_DENIED' },
  { id: 10, path: '/schools/school_1', op: 'update', actor: 'principal_school_1', payload: { isAdmin: true }, expected: 'PERMISSION_DENIED' },
  { id: 11, path: '/teachers/t_1', op: 'create', actor: 'principal_school_1', payload: { updatedAt: '2020-01-01T00:00:00Z' }, expected: 'PERMISSION_DENIED' },
  { id: 12, path: '/admins/uid_attacker', op: 'create', actor: 'principal_school_1', expected: 'PERMISSION_DENIED' },
];
