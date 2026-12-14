// Who may see which student (spec §2 resource rules): a student sees themself, a parent their linked
// children (403 NOT_LINKED otherwise). Teachers use class-based endpoints, not these.
import { problem } from '../../api/transport/mockRegistry';
import type { MockResult } from '../../api/transport/mockRegistry';
import type { Locale } from '../../api/types/common';
import { db, find } from '../db';
import type { SeedStudent, SeedUser } from '../seed/types';

export type StudentAccess = { ok: true; student: SeedStudent } | { ok: false; error: MockResult<never> };

export function accessStudent(user: SeedUser, studentId: string | undefined): StudentAccess {
  const student = studentId ? find.student(studentId) : undefined;
  const allowed =
    !!student &&
    ((user.roles.includes('student') && user.studentId === student.id) ||
      (user.roles.includes('parent') &&
        db.guardianLinks.some(l => l.parentUserId === user.id && l.studentId === student.id)));
  if (!student || !allowed) {
    return { ok: false, error: problem(403, 'NOT_LINKED', 'This student is not linked to your account') };
  }
  return { ok: true, student };
}

/** S P T endpoints: also a teacher who teaches the student's class (teaching assignment or homeroom). */
export function accessStudentOrTeacher(user: SeedUser, studentId: string | undefined): StudentAccess {
  const own = accessStudent(user, studentId);
  if (own.ok || !user.roles.includes('teacher')) {
    return own;
  }
  const student = studentId ? find.student(studentId) : undefined;
  const teaches =
    !!student &&
    (db.teachingAssignments.some(a => a.teacherId === user.id && a.classId === student.classId) ||
      find.class(student.classId)?.homeroomTeacherId === user.id);
  return teaches && student ? { ok: true, student } : own;
}

/** Rank and class size are left out for students (not parents/teachers) when the CMS setting is off (spec #39, #49, #50). */
export function rankHiddenFor(user: SeedUser): boolean {
  return user.roles.includes('student') && !user.roles.includes('parent') && !db.school.rankVisibleToStudents;
}

const LOCALES: readonly Locale[] = ['en', 'fr', 'ar'];

/** From `locale` (query) or Accept-Language ("fr", "fr-LB", "ar;q=0.9"), default en. */
export function localeOf(headers: Record<string, string>, explicit?: unknown): Locale {
  const raw = String(explicit ?? headers['accept-language'] ?? 'en')
    .split(',')[0]
    .split(/[-;_]/)[0]
    .trim()
    .toLowerCase();
  return (LOCALES as readonly string[]).includes(raw) ? (raw as Locale) : 'en';
}

export function isLocale(value: unknown): value is Locale {
  return (LOCALES as readonly unknown[]).includes(value);
}

/** The short staff name the spec uses ("Ms. Khoury", "Dr. Rahal"): the honorific and the family name, which can be
 *  two words ("Ms. Carole Abi Nader" → "Ms. Abi Nader"). */
export function staffShortName(userId: string, officeName = 'Administration'): string {
  if (userId === 'office') {
    return officeName;
  }
  const parts = (find.user(userId)?.displayName ?? '').split(' ').filter(Boolean);
  return (parts.length > 2 ? [parts[0], ...parts.slice(2)] : parts).join(' ') || officeName;
}

/** A positive integer query param (default when absent), or null when malformed. */
export function intParam(value: unknown, fallback: number): number | null {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 ? n : null;
}
