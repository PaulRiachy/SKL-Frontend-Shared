// §6l Attendance handler (spec-attendance.md #68, spec-screens #25). Term rate, counts and recent days per
// student (seed/attendance.ts); `pendingAlerts` only for parents (spec rule: "pendingAlerts for parents
// only"), null for students and teachers (ADR-027). Teachers of the student's class may read it too
// (S P T). termId omitted = the active term; an unknown term → 404.
// excuse (#71, parents): a reason, a note and/or a file. Sent again it replaces the last one, until the office has
// reviewed it (409 EXCUSE_ALREADY_REVIEWED).
// Roll call (#69 GET / #70 PUT, teachers, C30, ADR-038): one class, date and period (bell 1–7). 403
// CLASS_NOT_ASSIGNED for a class the teacher doesn't teach; the PUT answers 422 ATTENDANCE_FUTURE_PERIOD before the
// period's bell. Not taken yet = every status null. A save sets today's roster status (#108), marks the
// home slot done (#16) and, for a student newly late or absent, adds the parents' pending alert (#68) and
// an `attendance` notification (spec: "Absent and late raise the parent alert").
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import {
  EXCUSE_NOTE_MAX,
  MINUTES_LATE_MAX,
  MINUTES_LATE_MIN,
  type AttendanceSummary,
  type ExcuseReason,
  type ExcuseResponse,
  type RollCallResponse,
  type RollCallStatus,
  type SaveRollCallResponse,
} from '../../api/types/attendance';
import type { SeedUser } from '../seed/types';
import { BELLS } from '../seed/timetable';
import { mockClock } from '../clock';
import { withCaller } from '../auth';
import { db, find, nextId } from '../db';
import { beirutDate } from './home';
import { isEmpty, listOrEmpty } from '../scenarios';
import { accessStudent, accessStudentOrTeacher } from './access';

const REASONS: readonly ExcuseReason[] = ['trafficTransportDelay', 'medicalAppointment', 'familyReason'];
const ROLL_STATUSES: readonly RollCallStatus[] = ['present', 'late', 'absent', 'excused'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** "HH:MM" now in Beirut (the mock clock). */
function beirutTime(): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Beirut', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(
    mockClock.now(),
  );
}

type RollCallTarget =
  | { ok: true; classId: string; date: string; period: number; subject: string }
  | { ok: false; error: ReturnType<typeof problem> };

/** Shared checks for #69/#70: a teacher of this class, a valid date and bell number. */
function rollCallTarget(user: SeedUser, path: Record<string, unknown>, query: Record<string, unknown>): RollCallTarget {
  if (!user.roles.includes('teacher')) {
    return { ok: false, error: problem(403, 'FORBIDDEN', 'Teachers only') };
  }
  const classId = String(path.classId ?? '');
  if (!find.class(classId)) {
    return { ok: false, error: problem(404, 'NOT_FOUND', 'Unknown class') };
  }
  const assignment = db.teachingAssignments.find(a => a.teacherId === user.id && a.classId === classId);
  if (!assignment) {
    return { ok: false, error: problem(403, 'CLASS_NOT_ASSIGNED', 'You do not teach this class') };
  }
  const date = String(query.date ?? '');
  const period = Number(query.period);
  if (!DATE.test(date) || !Number.isInteger(period) || period < 1 || period > MAX_PERIOD) {
    return { ok: false, error: problem(400, 'INVALID_FIELDS', 'date (YYYY-MM-DD) and period (1 to 8) are required') };
  }
  // Saturday and Sunday are not school days (ATTENDANCE_NON_SCHOOL_DAY, C43).
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
  if (weekday === 0 || weekday === 6) {
    return { ok: false, error: problem(422, 'ATTENDANCE_NON_SCHOOL_DAY', 'This is not a school day') };
  }
  return { ok: true, classId, date, period, subject: find.subject(assignment.subjectCode)?.name ?? assignment.subjectCode };
}

/** The backend accepts periods 1–8 (the seed's bell schedule has seven; an eighth counts as started). */
const MAX_PERIOD = 8;

function isFuture(date: string, period: number): boolean {
  const today = beirutDate();
  const start = BELLS.find(b => b.period === period)?.start ?? '00:00';
  return date > today || (date === today && start > beirutTime());
}

const rollKey = (classId: string, date: string, period: number) => `${classId}|${date}|${period}`;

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
          return problem(400, 'INVALID_FIELDS', 'Unknown reason', { reasonCode: ['Unknown reason'] });
        }
        if (!reasonCode && !note && !fileId) {
          return problem(400, 'INVALID_FIELDS', 'Give a reason, a note or a file');
        }
        if (note.length > EXCUSE_NOTE_MAX) {
          return problem(400, 'INVALID_FIELDS', 'The note is too long', { note: [`At most ${EXCUSE_NOTE_MAX} characters`] });
        }
        const file = fileId ? db.files.find(f => f.fileId === fileId) : undefined;
        if (fileId && (!file || file.ownerId !== user.id || file.purpose !== 'excuse')) {
          return problem(400, 'INVALID_FIELDS', 'This file is not yours', { fileId: ['Unknown file'] });
        }
        if (found.alert.excuseStatus === 'approved') {
          return problem(409, 'EXCUSE_ALREADY_REVIEWED', 'The office has already reviewed this excuse');
        }
        found.alert.excuseStatus = 'submitted';
        return { body: { attendanceRecordId: found.alert.attendanceRecordId, excuseStatus: 'submitted' } };
      }),
    { onErrorScenario: () => problem(409, 'EXCUSE_ALREADY_REVIEWED', 'The office has already reviewed this excuse') },
  );

  registerMockHandler(endpoints.attendance.rollCall, req =>
    withCaller<RollCallResponse>(req, user => {
      const target = rollCallTarget(user, req.path, req.query);
      if (!target.ok) {
        return target.error;
      }
      const saved = db.rollCalls[rollKey(target.classId, target.date, target.period)];
      const roster = db.rosters[target.classId] ?? [];
      return {
        body: {
          alreadySubmitted: !!saved,
          entries: listOrEmpty(
            req,
            roster.map((s, i) => ({
              studentId: s.studentId,
              fullName: s.fullName,
              rollNumber: i + 1,
              status: saved?.[s.studentId]?.status ?? null,
              minutesLate: saved?.[s.studentId]?.minutesLate ?? null,
            })),
          ),
        },
      };
    }),
  );

  registerMockHandler(
    endpoints.attendance.saveRollCall,
    req =>
      withCaller<SaveRollCallResponse>(req, user => {
        const target = rollCallTarget(user, req.path, req.query);
        if (!target.ok) {
          return target.error;
        }
        if (isFuture(target.date, target.period)) {
          return problem(422, 'ATTENDANCE_FUTURE_PERIOD', 'This period has not started yet');
        }
        const entries = Array.isArray(req.body?.entries) ? req.body.entries : [];
        const roster = db.rosters[target.classId] ?? [];
        const known = new Set(roster.map(s => s.studentId));
        if (new Set(entries.map(e => e.studentId)).size !== entries.length) {
          return problem(400, 'INVALID_FIELDS', 'A student is listed twice', { entries: ['Duplicate studentId'] });
        }
        // The whole roster must be sent, once each (ATTENDANCE_ROSTER_MISMATCH).
        if (entries.length !== known.size || entries.some(e => !known.has(e.studentId))) {
          return problem(422, 'ATTENDANCE_ROSTER_MISMATCH', 'Send every student of the class, once each');
        }
        for (const e of entries) {
          if (!known.has(e.studentId) || !ROLL_STATUSES.includes(e.status)) {
            return problem(400, 'INVALID_FIELDS', 'Unknown student or status', { entries: ['Unknown student or status'] });
          }
          if (
            e.minutesLate !== undefined &&
            (e.status !== 'late' || !Number.isInteger(e.minutesLate) || e.minutesLate < MINUTES_LATE_MIN || e.minutesLate > MINUTES_LATE_MAX)
          ) {
            return problem(400, 'INVALID_FIELDS', 'minutesLate is for late only, 1–60', { entries: ['minutesLate out of range'] });
          }
        }
        const key = rollKey(target.classId, target.date, target.period);
        const before = db.rollCalls[key] ?? {};
        const after = { ...before };
        for (const e of entries) {
          after[e.studentId] = { status: e.status, minutesLate: e.status === 'late' ? (e.minutesLate ?? null) : null };
        }
        db.rollCalls[key] = after;

        const today = target.date === beirutDate();
        // The day status follows the first period of the day that has a roll call (spec: "late = late in
        // period 1"; seed comment in rosters.ts): a later period never changes it.
        const earlier = Object.keys(db.rollCalls).some(k => {
          const [c, dt, p] = k.split('|');
          return c === target.classId && dt === target.date && Number(p) < target.period;
        });
        if (today && !earlier) {
          for (const row of roster) {
            if (after[row.studentId]) {
              row.todayAttendance = after[row.studentId].status;
            }
          }
          const slot = db.teacherStats[user.id]?.today.find(t => t.classId === target.classId && t.period === `P${target.period}`);
          if (slot) {
            slot.attendanceSubmitted = true;
          }
        }

        const at = mockClock.now().toISOString();
        let alertsSent = 0;
        for (const e of entries) {
          const newly = (e.status === 'late' || e.status === 'absent') && before[e.studentId]?.status !== e.status;
          const student = newly ? find.student(e.studentId) : undefined;
          if (!student) {
            continue; // roster-only rows have no parents in the mock
          }
          const term = db.attendance[student.id]?.[db.school.activeTermId];
          term?.pendingAlerts.unshift({
            attendanceRecordId: nextId('att'),
            date: target.date,
            status: e.status,
            period: target.period,
            subject: target.subject,
            minutesLate: e.status === 'late' ? (e.minutesLate ?? null) : null,
            excuseStatus: 'pending',
          });
          alertsSent += 1;
          const first = student.fullName.split(' ')[0];
          for (const link of db.guardianLinks.filter(l => l.studentId === student.id)) {
            db.notifications.unshift({
              id: nextId('ntf'),
              userId: link.parentUserId,
              type: 'attendance',
              title: e.status === 'late' ? 'Late arrival' : 'Absence',
              text:
                e.status === 'late'
                  ? `${first} was late to ${target.subject} (period ${target.period})`
                  : `${first} was absent from ${target.subject} (period ${target.period})`,
              studentId: student.id,
              target: { screen: 'Attendance', params: null },
              read: false,
              at,
            });
          }
        }
        return { body: { saved: entries.length, alertsSent } };
      }),
    { onErrorScenario: () => problem(422, 'ATTENDANCE_FUTURE_PERIOD', 'This period has not started yet') },
  );
}
