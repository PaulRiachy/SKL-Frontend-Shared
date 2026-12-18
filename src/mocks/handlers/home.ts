// §6c Home handlers (spec-home.md #15 #16). One student-home endpoint, shape by role: a parent gets the
// student shape plus kpis / forChild / recentActivity / feesSummary; a student never gets those keys.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type { StudentHomeResponse, TeacherHome } from '../../api/types/home';
import { withCaller } from '../auth';
import { mockClock } from '../clock';
import { db, find } from '../db';
import { listOrEmpty } from '../scenarios';
import { unsignedDatesOf } from './agenda';
import { feesSummaryOf } from './fees';
import { homeworkItemsOf } from './homework';
import { meetingHomeRow } from './meetings';
import { pendingSlipsOf } from './slips';
import { accessStudent } from './access';

/** The school date in Asia/Beirut (UTC+2 in winter, +3 in summer; the mock clock sits in November). */
export function beirutDate(now: Date = mockClock.now()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Beirut' }).format(now);
}

/** "Fri 13 Nov", as the seeded server labels write it. */
function shortDay(date: string): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' })
    .format(new Date(`${date}T12:00:00Z`))
    .replace(',', '');
}

function activeTerm() {
  return db.terms.find(t => t.termId === db.school.activeTermId);
}

export function registerHomeHandlers(): void {
  registerMockHandler(endpoints.home.student, req =>
    withCaller(req, user => {
      const access = accessStudent(user, String(req.path.studentId ?? ''));
      if (!access.ok) {
        return access.error;
      }
      const s = access.student;
      const stats = db.studentStats[s.id];
      if (!activeTerm() || !stats) {
        return problem(404, 'NO_ACTIVE_TERM', 'No active term');
      }
      // Homework numbers follow the homework state (C16), so a hand-in shows on Home.
      const homework = homeworkItemsOf(s.id);
      const todo = homework.filter(h => h.status === 'todo').length;
      const missing = homework.filter(h => h.status === 'missing');
      const unsigned = unsignedDatesOf(s, beirutDate());
      // `lastUnsigned` = the newest of the agenda's `unsignedDates`, so signing clears the card (C25).
      const cards = stats.cards.map(c =>
        c.type === 'agenda' ? { ...c, homeworkToDo: todo, lastUnsigned: unsigned[unsigned.length - 1] ?? null } : c,
      );
      const forChild = stats.forChild.flatMap(item => {
        if (item.type === 'agendaUnsigned') {
          // The same days as the agenda's `unsignedDates` (C24).
          return unsigned.length ? [{ ...item, detail: unsigned.map(shortDay).join(', '), count: unsigned.length }] : [];
        }
        if (item.type === 'permissionSlip') {
          // The nearest deadline in the detail, all of them in the count (C26).
          const slips = pendingSlipsOf(s.id);
          return slips.length
            ? [{ ...item, detail: `${slips[0].title.en} · by ${shortDay(slips[0].deadline)}`, count: slips.length }]
            : [];
        }
        if (item.type === 'meeting') {
          // The child's first booking, or the reminder to book (C27).
          const row = meetingHomeRow(s.id, shortDay);
          return row ? [{ ...item, ...row }] : [];
        }
        if (item.type !== 'missingHomework') {
          return [item];
        }
        return missing.length ? [{ ...item, detail: missing.map(m => `${m.subject} · ${m.title}`).join(', '), count: missing.length }] : [];
      });
      const body: StudentHomeResponse = {
        student: { id: s.id, fullName: s.fullName, class: find.class(s.classId)?.name ?? '' },
        termAverage: stats.termAverage,
        homeworkDue: todo,
        nextExam: stats.nextExam,
        cards: listOrEmpty(req, cards),
        kpis: null,
        forChild: null,
        recentActivity: null,
        feesSummary: null,
      };
      if (user.roles.includes('parent')) {
        body.kpis = { attendancePct: stats.attendancePct, termAverage: stats.termAverage };
        // Unread notifications about this child: the /badges counter, so reading them clears the row.
        const unread = db.parentBadges[user.id]?.[s.id]?.notifications ?? 0;
        const rows = forChild.filter(item => item.type !== 'classMaterials' || item.count !== 0);
        if (unread > 0) {
          rows.push({ type: 'unreadNotifications', title: 'Unread notifications', detail: null, count: unread, date: null });
        }
        body.forChild = listOrEmpty(req, rows);
        body.recentActivity = listOrEmpty(req, stats.recentActivity);
        body.feesSummary = feesSummaryOf(s.id);
      }
      return { body };
    }),
  );

  registerMockHandler(endpoints.home.teacher, req =>
    withCaller(req, user => {
      if (!user.roles.includes('teacher')) {
        return problem(403, 'FORBIDDEN', 'Teachers only');
      }
      const term = activeTerm();
      if (!term) {
        return problem(404, 'NO_ACTIVE_TERM', 'No active term');
      }
      const date = req.query.date ? String(req.query.date) : beirutDate();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return problem(400, 'INVALID_FIELDS', 'date must be YYYY-MM-DD');
      }
      const stats = db.teacherStats[user.id];
      // The seeded slots are Monday's (16 Nov); weekends have no classes.
      const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
      const slots = stats && weekday >= 1 && weekday <= 5 ? stats.today : [];
      const todaysClasses = slots.flatMap(slot => {
        const cls = find.class(slot.classId);
        const subjectCode = db.teachingAssignments.find(a => a.teacherId === user.id && a.classId === slot.classId)?.subjectCode;
        if (!cls || !subjectCode) {
          return [];
        }
        return [
          {
            classId: cls.id,
            subject: find.subject(subjectCode)?.name ?? subjectCode,
            group: cls.name,
            period: slot.period,
            time: slot.time,
            room: cls.room,
            studentsCount: cls.studentsCount,
            attendanceSubmitted: slot.attendanceSubmitted,
          },
        ];
      });
      const myClasses = new Set(db.teachingAssignments.filter(a => a.teacherId === user.id).map(a => a.classId));
      const totalStudents = [...myClasses].reduce((n, id) => n + (find.class(id)?.studentsCount ?? 0), 0);
      const body: TeacherHome = {
        termLabel: term.label,
        teacher: { id: user.id, fullName: user.fullName, displayName: user.displayName },
        kpis: {
          classesToday: todaysClasses.length,
          totalStudents,
          toGrade: stats?.toGrade ?? 0,
          newMessages: stats?.newMessages ?? 0,
        },
        todaysClasses: listOrEmpty(req, todaysClasses),
        needsAttention: listOrEmpty(req, stats?.needsAttention ?? []),
      };
      return { body };
    }),
  );
}
