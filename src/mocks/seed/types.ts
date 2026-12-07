// Seed row types: the mock "tables" (API-LAYER §4). They model the backend's data, not the wire
// shapes; handlers turn them into spec responses. IDs follow the spec examples (stu-1041, u-201…).
import type { Role } from '../../theme/roleThemes';
import type { NotifyKey } from '../../api/types/config';

export type AccountStatus = 'active' | 'locked' | 'disabled';

export interface SeedUser {
  id: string;
  email: string;
  /** Unset: any password of 6+ characters signs in. Set by change/reset password. */
  password?: string;
  status: AccountStatus;
  roles: Role[];
  fullName: string;
  displayName: string;
  /** E.164. */
  phone: string;
  /** Students: their student record. */
  studentId?: string;
  /** Teachers who are a homeroom teacher. */
  homeroomClassId?: string;
}

export interface SeedSubject {
  code: string;
  name: string;
  /** Server data (CMS subject colour), not a UI token. */
  color: string;
}

export interface SeedClass {
  id: string;
  name: string;
  grade: string;
  room: string;
  homeroomTeacherId: string;
  studentsCount: number;
}

export interface SeedStudent {
  id: string;
  userId: string;
  fullName: string;
  firstName: string;
  classId: string;
  studentNumber: string;
  avatarColor: string;
}

export interface GuardianLink {
  parentUserId: string;
  studentId: string;
  relationship: 'father' | 'mother' | 'guardian';
  isPrimary: boolean;
}

export interface TeachingAssignment {
  teacherId: string;
  classId: string;
  subjectCode: string;
}

export interface SeedTerm {
  termId: string;
  number: number;
  label: string;
  startDate: string;
  endDate: string;
  gradesDueAt: string;
  reportCardReleaseAt: string;
  isLocked: boolean;
}

export type NotifyPrefs = Partial<Record<NotifyKey, boolean>>;
