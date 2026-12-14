// Whose data a shared screen shows (C24, ADR-032): the signed-in student, or the parent's active child.
// Shared S/P screens take `studentId` from here, never from `user.studentId` (a parent has none).
// Teachers have no student scope: their screens pass no studentId.
import { useMemo } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { isoLTR } from '../i18n/isoLTR';
import { useLanguage } from '../i18n/I18nProvider';
import { useActiveChild } from './useActiveChild';
import { useRole } from './useRole';

export interface StudentScope {
  studentId: string | undefined;
  /** Undefined for a moment on a parent's cold start: the id is stored, the child's details are not. */
  fullName: string | undefined;
  firstName: string | undefined;
  /** Parents only: the child's class ("EB9 B"). A student's comes with the home response. */
  className: string | undefined;
  /** Parents only: "Maya Haddad · EB6 A", the line that says which child a screen is about. */
  childLine: string | undefined;
}

const NONE: StudentScope = {
  studentId: undefined,
  fullName: undefined,
  firstName: undefined,
  className: undefined,
  childLine: undefined,
};

export function useStudentScope(): StudentScope {
  const role = useRole();
  const { user } = useAuth();
  const { language } = useLanguage();
  const { studentId, child } = useActiveChild();
  return useMemo(() => {
    if (role === 'parent') {
      return {
        studentId,
        fullName: child?.fullName,
        firstName: child?.firstName,
        className: child?.className,
        childLine: child ? [child.fullName, language === 'ar' ? isoLTR(child.className) : child.className].join(' · ') : undefined,
      };
    }
    if (role === 'student' && user) {
      return { ...NONE, studentId: user.studentId ?? undefined, fullName: user.fullName, firstName: user.fullName.split(/\s+/)[0] };
    }
    return NONE;
  }, [role, user, language, studentId, child]);
}

/** A header subtitle that names the parent's child first ("Maya · This term"). Students: the text as it is. */
export function withChildName(scope: StudentScope, text?: string): string | undefined {
  if (!scope.childLine) {
    return text;
  }
  return text ? `${scope.firstName} · ${text}` : scope.childLine;
}
