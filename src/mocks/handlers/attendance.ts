// §6l Attendance handler (spec-attendance.md #68, spec-screens #25). Term rate, counts and recent days per
// student (seed/attendance.ts); `pendingAlerts` only for parents (spec rule: "pendingAlerts for parents
// only"), omitted, not null, for students and teachers. Teachers of the student's class may read it too
// (S P T). termId omitted = the active term; an unknown term → 404.
// Roll call (#69–#70, C30) and excuse (#71, C25) come with their cards.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type { AttendanceSummary } from '../../api/types/attendance';
import { withCaller } from '../auth';
import { db } from '../db';
import { isEmpty, listOrEmpty } from '../scenarios';
import { ATTENDANCE } from '../seed/attendance';
import { accessStudentOrTeacher } from './access';

export function registerAttendanceHandlers(): void {
  registerMockHandler(endpoints.attendance.forStudent, req =>
    withCaller<AttendanceSummary>(req, user => {
      const studentId = String(req.path.studentId ?? '');
      const access = accessStudentOrTeacher(user, studentId);
      if (!access.ok) {
        return access.error;
      }
      const termId = req.query.termId ? String(req.query.termId) : db.school.activeTermId;
      if (!db.terms.some(t => t.termId === termId)) {
        return problem(404, 'NOT_FOUND', 'Unknown term');
      }
      const asParent = user.roles.includes('parent') && user.studentId !== access.student.id;
      const term = ATTENDANCE[access.student.id]?.[termId];
      if (!term || isEmpty(req)) {
        // A term with no roll call yet: zeros, objects keep their shape.
        return {
          body: {
            daysAttended: 0,
            schoolDays: 0,
            rate: 0,
            late: 0,
            absent: 0,
            excused: 0,
            ...(asParent ? { pendingAlerts: [] } : {}),
            days: [],
          },
        };
      }
      return {
        body: {
          daysAttended: term.daysAttended,
          schoolDays: term.schoolDays,
          rate: term.rate,
          late: term.late,
          absent: term.absent,
          excused: term.excused,
          ...(asParent ? { pendingAlerts: listOrEmpty(req, term.pendingAlerts) } : {}),
          days: listOrEmpty(req, term.days),
        },
      };
    }),
  );
}
