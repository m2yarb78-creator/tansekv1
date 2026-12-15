# Security Specification — Abu Hammad Educational Coordination Platform

## 1. Data Invariants
1. **Master Source of Truth**: Only Administration (`isAdmin()`) can create/delete schools, manage school passwords (`schools_private`, `schoolAuthLookup`), modify `settings/global` (subjects/quotas), manage `instructions`, or approve `customReports`.
2. **Principal Isolation**: A school principal (`isPrincipalOf(schoolId)`) must possess a verified Google account AND a `/userRoles/{uid}` document whose `proofHash` equals the current `schoolAuthLookup/{schoolId}.passwordHash` while `isActive == true`.
3. **No Cross-School Leakage**: Principals cannot read, list, create, update, or delete teachers, staff, leadership, or school profiles belonging to any other `schoolId`.
4. **No PII Leakage**: `schoolDirectory` stores only `{ id, code, name, stage, type, isPublic, updatedAt }` with zero PII or passwords. `schools_private` and `schoolAuthLookup` are completely unreadable by principals.
5. **Immutable Audit & Parent Binding**: `schoolId` on teachers/staff/leadership cannot be reassigned by a principal; `createdAt` is immutable; timestamps must equal `request.time`.

## 2. Dirty Dozen Attack Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read on `/teachers/teacher_1`.
2. Unauthenticated read on `/schools_private/school_1`.
3. Authenticated non-admin attempting to list `/schools_private`.
4. Authenticated non-admin attempting to read `/schoolAuthLookup/school_1`.
5. Principal of `school_1` creating `/userRoles/{uid}` for `school_2` with wrong `proofHash`.
6. Principal of `school_1` attempting to update `/settings/global`.
7. Principal of `school_1` attempting to create/edit `/instructions/inst_1`.
8. Principal of `school_1` attempting to read `/teachers` with `schoolId == 'school_2'`.
9. Principal of `school_1` attempting to create a teacher in `school_2` (`schoolId: 'school_2'`).
10. Principal of `school_1` attempting a shadow update on `/schools/school_1` with an unallowed key (`isAdmin: true`).
11. Principal of `school_1` attempting to spoof `updatedAt` with a client timestamp instead of `request.time`.
12. Any user attempting to self-grant admin privileges by writing `/admins/{uid}`.
