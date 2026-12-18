// §6k Exam timetable handler (spec-exams.md #56, spec-screens #19). S/P (studentId required): the student's
// grade session with their seat, completed tests, rules and official exams; `nextExam` is the first item
// from today on (Asia/Beirut), null once the session is over. T (no studentId): the exams of the classes
// they teach, with `classes` and `isInvigilator`. Session names, rules and official exams follow
// Accept-Language (server text, ADR-020); the syllabus stays as written. Teacher exams (#58, #62–#67) and
// invigilation (#57, #59–#61) land in C37.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type { ExamItem, ExamTimetable, StudentExamTimetable, TeacherExamItem } from '../../api/types/exams';
import { withCaller } from '../auth';
import { db, find } from '../db';
import { isEmpty, listOrEmpty } from '../scenarios';
import { COMPLETED_EXAMS, EXAM_ITEMS, EXAM_RULES, EXAM_SEATS, EXAM_SESSIONS, OFFICIAL_EXAMS } from '../seed/exams';
import { accessStudentOrTeacher, localeOf } from './access';
import { beirutDate } from './home';

const byDateTime = <T extends { date: string; start: string }>(a: T, b: T) =>
  a.date === b.date ? a.start.localeCompare(b.start) : a.date.localeCompare(b.date);

export function registerExamsHandlers(): void {
  registerMockHandler(endpoints.exams.timetable, req =>
    withCaller<ExamTimetable>(req, user => {
      const termId = req.query.termId ? String(req.query.termId) : db.school.activeTermId;
      const term = db.terms.find(t => t.termId === termId);
      const studentId = req.query.studentId ? String(req.query.studentId) : undefined;
      const locale = localeOf(req.headers);
      const subjectName = (code: string) => find.subject(code)?.name ?? code;

      if (user.roles.includes('teacher') && !studentId) {
        if (!term) {
          return problem(404, 'NOT_FOUND', 'Unknown term');
        }
        const myClasses = new Set(db.teachingAssignments.filter(a => a.teacherId === user.id).map(a => a.classId));
        const items: TeacherExamItem[] = EXAM_ITEMS.filter(e => e.termId === termId && e.classIds.some(c => myClasses.has(c)))
          .sort(byDateTime)
          .map(e => ({
            id: e.id,
            subject: subjectName(e.subjectCode),
            date: e.date,
            start: e.start,
            end: e.end,
            classes: e.classIds.map(c => find.class(c)?.name ?? c),
            room: e.room,
            isInvigilator: e.invigilatorIds.includes(user.id),
          }));
        return { body: { items: listOrEmpty(req, items) } };
      }

      const access = accessStudentOrTeacher(user, studentId);
      if (!access.ok) {
        return studentId ? access.error : problem(400, 'INVALID_FIELDS', 'studentId is required');
      }
      if (!term) {
        return problem(404, 'NOT_FOUND', 'Unknown term');
      }
      const student = access.student;
      const grade = find.class(student.classId)?.grade ?? '';
      const session = EXAM_SESSIONS.find(s => s.termId === termId && s.grade === grade);
      const seat = EXAM_SEATS[student.id] ?? '—';
      const items: ExamItem[] = isEmpty(req)
        ? []
        : EXAM_ITEMS.filter(e => e.termId === termId && e.classIds.includes(student.classId))
            .sort(byDateTime)
            .map(e => ({
              examSessionItemId: e.id,
              subject: subjectName(e.subjectCode),
              subjectCode: e.subjectCode,
              date: e.date,
              start: e.start,
              end: e.end,
              room: e.room,
              seat,
              syllabus: e.syllabus,
            }));
      const today = beirutDate();
      const next = items.find(i => i.date >= today);
      const body: StudentExamTimetable = {
        session: session?.name[locale] ?? '',
        // No session for this grade yet: the term's dates, so `from`/`to` stay valid dates.
        from: session?.from ?? term.startDate,
        to: session?.to ?? term.endDate,
        nextExam: next ? { subject: next.subject, date: next.date } : null,
        items,
        completed: listOrEmpty(
          req,
          (COMPLETED_EXAMS[student.id]?.[termId] ?? []).map(c => ({
            name: c.name[locale],
            date: c.date,
            result: c.result,
            outOf20: c.outOf20,
            subjectCode: c.subjectCode ?? null,
          })),
        ),
        rules: listOrEmpty(req, (EXAM_RULES[grade] ?? []).map(r => ({ title: r.title[locale], description: null }))),
        official: listOrEmpty(req, (OFFICIAL_EXAMS[grade] ?? []).map(o => ({ name: o.name[locale], month: o.month }))),
        note: null,
      };
      return { body };
    }),
  );
}
