// §6l Attendance handler (spec-attendance.md #68, spec-screens #25). Term rate, counts and recent days per
// student (seed/attendance.ts); `pendingAlerts` only for parents (spec rule: "pendingAlerts for parents
// only"), null for students and teachers (ADR-027). Teachers of the student's class may read it too
// (S P T). termId omitted = the active term; an unknown term → 404.
// excuse (#71, parents): a reason, a note and/or a file. Sent again it replaces the last one, until the office has
// reviewed it (409 EXCUSE_ALREADY_REVIEWED). Roll call (#69–#70) comes in C30.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import { EXCUSE_NOTE_MAX, type AttendanceSummary, type ExcuseReason, type ExcuseResponse } from '../../api/types/attendance';
import { withCaller } from '../auth';
import { db } from '../db';
import { isEmpty, listOrEmpty } from '../scenarios';
import { accessStudent, accessStudentOrTeacher } from './access';

const REASONS: readonly ExcuseReason[] = ['trafficTransportDelay', 'medicalAppointment', 'familyReason'];

function findAlert(recordId: string) {
  for (const [studentId, terms] of Object.entries(db.attendance)) {
    for (const term of Object.values(terms)) {
      const alert = term.pendingAlerts.find(a => a.attendanceRecordId === recordId);
      if (alert) {
        return { studentId, alert };
      }
    }
  }
  return undefined;
}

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
      const term = db.attendance[access.student.id]?.[termId];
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
            pendingAlerts: asParent ? [] : null,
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
          pendingAlerts: asParent ? listOrEmpty(req, term.pendingAlerts) : null,
          days: listOrEmpty(req, term.days),
        },
      };
    }),
  );

  registerMockHandler(
    endpoints.attendance.excuse,
    req =>
      withCaller<ExcuseResponse>(req, user => {
        if (!user.roles.includes('parent')) {
          return problem(403, 'FORBIDDEN', 'Parents only');
        }
        const found = findAlert(String(req.path.id ?? ''));
        if (!found) {
          return problem(404, 'NOT_FOUND', 'Unknown attendance record');
        }
        const access = accessStudent(user, found.studentId);
        if (!access.ok) {
          return access.error;
        }
        const { reasonCode, fileId } = req.body ?? {};
        const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';
        if (reasonCode && !REASONS.includes(reasonCode)) {
          return problem(400, 'VALIDATION', 'Unknown reason', { reasonCode: ['Unknown reason'] });
        }
        if (!reasonCode && !note && !fileId) {
          return problem(400, 'VALIDATION', 'Give a reason, a note or a file');
        }
        if (note.length > EXCUSE_NOTE_MAX) {
          return problem(400, 'VALIDATION', 'The note is too long', { note: [`At most ${EXCUSE_NOTE_MAX} characters`] });
        }
        const file = fileId ? db.files.find(f => f.fileId === fileId) : undefined;
        if (fileId && (!file || file.ownerId !== user.id || file.purpose !== 'excuse')) {
          return problem(400, 'VALIDATION', 'This file is not yours', { fileId: ['Unknown file'] });
        }
        if (found.alert.excuseStatus === 'accepted' || found.alert.excuseStatus === 'rejected') {
          return problem(409, 'EXCUSE_ALREADY_REVIEWED', 'The office has already reviewed this excuse');
        }
        found.alert.excuseStatus = 'submitted';
        return { body: { excuseStatus: 'submitted' } };
      }),
    { onErrorScenario: () => problem(409, 'EXCUSE_ALREADY_REVIEWED', 'The office has already reviewed this excuse') },
  );
}
