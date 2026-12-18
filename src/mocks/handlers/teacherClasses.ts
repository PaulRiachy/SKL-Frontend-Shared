// §6s Teacher classes handlers (spec #107 My classes, #108 Class detail; C29, ADR-037).
// Teachers only (403). The class list is built from teachingAssignments; "today" = the classes in the
// teacher's seeded Monday slots (the same source as home.teacher). Weekends have no "today" classes.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type { ClassDetail, TeacherClassRow, TeacherClassesResponse } from '../../api/types/teacherClasses';
import { mentionFor } from '../../utils/format';
import { withCaller } from '../auth';
import { db, find } from '../db';
import { listOrEmpty } from '../scenarios';
import { beirutDate } from './home';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function isWeekday(date: string): boolean {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return day >= 1 && day <= 5;
}

/** The mock id of a course (class + subject): stable, so routes and tests can name it. */
export const courseIdFor = (classId: string, subjectCode: string): string => `cc-${classId}-${subjectCode}`;
/** OUR mocked `subjectId` (ADR-052, Q3). */
export const subjectIdFor = (subjectCode: string): string => `subj-${subjectCode}`;

/** One row per class and subject the teacher teaches (C43): two subjects in one class = two rows. */
export function rowsFor(teacherId: string): TeacherClassRow[] {
  const slots = db.teacherStats[teacherId]?.today ?? [];
  return db.teachingAssignments
    .filter(a => a.teacherId === teacherId)
    .flatMap(a => {
      const cls = find.class(a.classId);
      if (!cls) {
        return [];
      }
      const slot = slots.find(s => s.classId === cls.id);
      const stats = db.classStats[cls.id];
      const classAvg = stats?.classAvg ?? null;
      return [
        {
          classId: cls.id,
          classCourseId: courseIdFor(cls.id, a.subjectCode),
          subjectId: subjectIdFor(a.subjectCode),
          subjectCode: a.subjectCode,
          subjectName: find.subject(a.subjectCode)?.name ?? a.subjectCode,
          group: cls.name,
          gradeCode: cls.grade,
          room: cls.room,
          nextTime: slot?.time ?? null,
          nextPeriod: slot?.period ?? null,
          studentsCount: cls.studentsCount,
          isHomeroom: cls.homeroomTeacherId === teacherId,
          publishedAssessments: stats?.publishedAssessments ?? 0,
          classAvg,
          mention: classAvg === null ? null : mentionFor(classAvg),
        },
      ];
    });
}

export function registerTeacherClassesHandlers(): void {
  registerMockHandler(endpoints.teacherClasses.list, req =>
    withCaller(req, user => {
      if (!user.roles.includes('teacher')) {
        return problem(403, 'FORBIDDEN', 'Teachers only');
      }
      const termId = req.query.termId ? String(req.query.termId) : db.school.activeTermId;
      const term = db.terms.find(t => t.termId === termId);
      if (!term) {
        return req.query.termId ? problem(404, 'NOT_FOUND', 'Unknown term') : problem(404, 'NO_ACTIVE_TERM', 'No active term');
      }
      const filter = req.query.filter ? String(req.query.filter) : 'all';
      const all = rowsFor(user.id);
      let classes: TeacherClassRow[];
      if (filter === 'all') {
        classes = all;
      } else if (filter === 'today') {
        const today = new Set(isWeekday(beirutDate()) ? (db.teacherStats[user.id]?.today ?? []).map(s => s.classId) : []);
        classes = all.filter(c => today.has(c.classId));
      } else if (all.some(c => c.gradeCode === filter) || db.classes.some(c => c.grade === filter)) {
        classes = all.filter(c => c.gradeCode === filter);
      } else {
        return problem(400, 'INVALID_FIELDS', 'filter must be today, all or a grade code');
      }
      const body: TeacherClassesResponse = {
        termLabel: `${term.label} ${db.school.academicYear}`,
        totalAssigned: all.length,
        classes: listOrEmpty(req, classes),
      };
      return { body };
    }),
  );

  registerMockHandler(endpoints.teacherClasses.detail, req =>
    withCaller(req, user => {
      if (!user.roles.includes('teacher')) {
        return problem(403, 'FORBIDDEN', 'Teachers only');
      }
      const classId = String(req.path.classId ?? '');
      const cls = find.class(classId);
      if (!cls) {
        return problem(404, 'NOT_FOUND', 'Unknown class');
      }
      const courseId = req.query.classCourseId ? String(req.query.classCourseId) : undefined;
      const mine = rowsFor(user.id).filter(c => c.classId === classId);
      const row = courseId ? mine.find(c => c.classCourseId === courseId) : mine[0];
      if (!row) {
        return problem(403, 'CLASS_NOT_ASSIGNED', 'You do not teach this class');
      }
      const date = req.query.date ? String(req.query.date) : beirutDate();
      if (!DATE.test(date)) {
        return problem(400, 'INVALID_FIELDS', 'date must be YYYY-MM-DD');
      }
      // The seeded statuses are today's; another day (or a weekend) has no attendance yet.
      const today = date === beirutDate() && isWeekday(date);
      const stats = db.classStats[classId];
      const body: ClassDetail = {
        classId,
        subjectName: row.subjectName,
        group: cls.name,
        room: cls.room,
        stats: {
          classAvg: stats?.classAvg ?? null,
          attendanceRate: stats?.attendanceRate ?? 0,
          assignmentsCount: stats?.assignmentsCount ?? 0,
        },
        students: listOrEmpty(
          req,
          (db.rosters[classId] ?? []).map((s, i) => ({
            studentId: s.studentId,
            fullName: s.fullName,
            rollNumber: i + 1,
            todayAttendance: today ? s.todayAttendance : null,
          })),
        ),
      };
      return { body };
    }),
  );
}
