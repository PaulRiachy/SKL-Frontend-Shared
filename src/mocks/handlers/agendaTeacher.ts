// §6m Agenda handlers, teacher side (spec-agenda-lessons.md #74–#76; spec-screens #62–#64; C34, ADR-042).
// - forClass: one Mon–Fri week of a class the caller teaches (403 CLASS_NOT_ASSIGNED). Subject teachers see their own
//   subject only; the homeroom teacher sees every subject and gets `signatures` for each day that is not upcoming.
//   An entry is `logged` when the lesson has a log (handlers/lessonLog.ts), `notLogged` when it ended without one;
//   today's periods that have not ended are `laterToday` (status `notLogged`, no topic). Upcoming days have no entries.
//   Signatures: the real ones (db.agendaSignatures, seeded for Omar) plus a deterministic made-up share for the
//   roster-only students, so the class view always has signed and unsigned rows.
// - addNote: 201, the text goes to db.agendaNotes (parents see it in their agenda). 422 VALIDATION.
// - createEntry (C43, #63): lesson + homework + parent note + remark in one call, all-or-nothing (validated first).
//   `classCourseId` is required with homework and when the teacher has more than one subject in the class.
// - remind: homeroom only (403 NOT_HOMEROOM), past days only (422 VALIDATION), 409 NOTHING_TO_REMIND, 429 after
//   3 reminders for the same day, else 202 {queuedCount}.
// Error codes are ours (ADR-042).
import { endpoints } from '../../api/endpoints';
import {
  problem,
  registerMockHandler,
  type MockResult,
} from '../../api/transport/mockRegistry';
import {
  AGENDA_NOTE_MAX,
  type AddAgendaNoteResponse,
  type CreateAgendaEntryResponse,
  type ClassAgendaDay,
  type ClassAgendaEntry,
  type ClassAgendaHomework,
  type ClassAgendaRemark,
  type ClassAgendaWeek,
  type ClassAgendaWeekWire,
  type ClassSignatureItem,
  type RemindUnsignedResponse,
} from '../../api/types/agenda';
import { withCaller } from '../auth';
import { mockClock } from '../clock';
import { db, find, nextId } from '../db';
import { isEmpty } from '../scenarios';
import { AGENDA_REMARKS, signatureFileId } from '../seed/agenda';
import { BELLS } from '../seed/timetable';
import type { SeedUser } from '../seed/types';
import { mondayOf, signatureOn } from './agenda';
import { beirutDate } from './home';
import { beirutClock, isoWeekday, lessonStateOf, ownSlot, slotEnded, slotKey } from './lessonLog';
import { courseIdFor } from './teacherClasses';
import { HOMEWORK_TITLE_MAX } from '../../api/types/homework';
import { CONDUCT_TEXT_MAX } from '../../api/types/conduct';
import { LESSON_CHAPTER_MAX, LESSON_COVERED_MAX } from '../../api/types/lessonLog';
import {
  addDays,
  lessonFor,
  shortTeacherName,
  teacherOf,
  type Weekday,
} from './timetable';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function ownClass(
  user: SeedUser,
  classId: string,
): { subjectCode: string; homeroom: boolean } | { error: MockResult<never> } {
  if (!user.roles.includes('teacher')) {
    return { error: problem(403, 'FORBIDDEN', 'Teachers only') };
  }
  const cls = find.class(classId);
  if (!cls) {
    return { error: problem(404, 'NOT_FOUND', 'Unknown class') };
  }
  const a = db.teachingAssignments.find(
    x => x.teacherId === user.id && x.classId === classId,
  );
  const homeroom = cls.homeroomTeacherId === user.id;
  if (!a && !homeroom) {
    return {
      error: problem(403, 'CLASS_NOT_ASSIGNED', 'You do not teach this class'),
    };
  }
  return { subjectCode: a?.subjectCode ?? '', homeroom };
}

function hash(text: string): number {
  let h = 17;
  for (const ch of text) {
    h = (h * 31 + ch.charCodeAt(0)) % 100003;
  }
  return h;
}

/** One roster student's signature on a school day (real for Omar, made up for the rest, ~85% signed). */
function signatureItem(
  classId: string,
  row: { studentId: string; fullName: string },
  date: string,
): ClassSignatureItem {
  const real = find.student(row.studentId);
  const stored = real ? signatureOn(real, date) : undefined;
  if (real) {
    return {
      studentId: row.studentId,
      studentName: row.fullName,
      signed: !!stored,
      signedAt: stored?.signedAt ?? null,
      note: stored?.note ?? null,
      imageFileId: stored
        ? stored.fileId ?? signatureFileId(stored.variant ?? 1)
        : null,
    };
  }
  const seed = hash(`${classId}|${row.studentId}|${date}`);
  const signed = seed % 100 < 85;
  const minutes = 19 * 60 + (seed % 170);
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
  const mm = String(minutes % 60).padStart(2, '0');
  return {
    studentId: row.studentId,
    studentName: row.fullName,
    signed,
    signedAt: signed ? `${date}T${hh}:${mm}:00Z` : null,
    note:
      signed && seed % 17 === 0
        ? 'Thank you, we will follow up at home.'
        : null,
    imageFileId: signed
      ? signatureFileId(((seed % 4) + 1) as 1 | 2 | 3 | 4)
      : null,
  };
}

/** The unsigned students of a homeroom day (reminders go to them). */
function unsignedOf(classId: string, date: string): string[] {
  return (db.rosters[classId] ?? [])
    .map(r => signatureItem(classId, r, date))
    .filter(i => !i.signed)
    .map(i => i.studentId);
}

function dayOf(
  user: SeedUser,
  classId: string,
  subjectCode: string,
  homeroom: boolean,
  date: string,
  today: string,
): ClassAgendaDay {
  const now = mockClock.now();
  const clock = beirutClock(now);
  const wd = isoWeekday(date);
  const entries: ClassAgendaEntry[] = [];
  if (
    date <= today &&
    wd <= 5 &&
    db.terms.some(t => t.startDate <= date && date <= t.endDate)
  ) {
    for (const bell of BELLS) {
      const lesson = lessonFor(classId, wd as Weekday, bell.period);
      if (!lesson || (!homeroom && lesson.code !== subjectCode)) {
        continue;
      }
      const mine = lesson.code === subjectCode;
      const later = date === today && bell.end > clock;
      const state = later ? null : lessonStateOf(classId, date, bell.period);
      entries.push({
        period: bell.period,
        lessonId: state?.lessonId ?? null,
        teacher: teacherOf(classId, lesson.code) ?? '',
        mine,
        laterToday: later ? true : null,
        subject: lesson.subject,
        subjectCode: lesson.code,
        topic: state?.chapter ?? null,
        status: state ? 'logged' : 'notLogged',
      });
    }
  }
  const homework: ClassAgendaHomework[] = db.homework
    .filter(
      h =>
        h.classId === classId &&
        (homeroom || h.subjectCode === subjectCode) &&
        (h.givenOn === date || h.due === date),
    )
    .map(h => ({
      homeworkId: h.homeworkId,
      title: h.title,
      due: h.due,
      givenOn: h.givenOn,
      subject: find.subject(h.subjectCode)?.name ?? h.subjectCode,
    }));
  const me = shortTeacherName(user.displayName);
  const remarks: ClassAgendaRemark[] = [];
  if (date <= today) {
    for (const row of db.rosters[classId] ?? []) {
      for (const r of AGENDA_REMARKS[row.studentId]?.[date] ?? []) {
        if (homeroom || r.by === me) {
          remarks.push({ ...r, studentName: row.fullName });
        }
      }
    }
  }
  // The dot: a subject teacher's days show whether their entries are logged; the homeroom's show signatures (below).
  const own = entries.filter(e => e.mine);
  const status: ClassAgendaDay['status'] =
    date > today || own.length === 0 || own.every(e => e.laterToday)
      ? 'upcoming'
      : own.some(e => e.status === 'notLogged' && !e.laterToday)
      ? 'unsigned'
      : 'signed';
  const day: ClassAgendaDay = {
    date,
    status,
    entries,
    homework,
    notes: [...(db.agendaNotes[classId]?.[date] ?? [])],
    remarks,
    signatures: null,
  };
  if (homeroom && date <= today && wd <= 5) {
    const items = (db.rosters[classId] ?? []).map(r =>
      signatureItem(classId, r, date),
    );
    const signedCount = items.filter(i => i.signed).length;
    day.signatures = { signedCount, total: items.length, items };
    // Green from 90% signed (prototype agDot).
    day.status = signedCount >= items.length * 0.9 ? 'signed' : 'unsigned';
  }
  return day;
}

/** The live backend's shape (C56, API-DRIFT §9): `lessons`, `notes[]` with bodies, `signatures.students`. */
function toWire(week: ClassAgendaWeek): ClassAgendaWeekWire {
  return {
    isHomeroom: week.isHomeroom,
    days: week.days.map(d => ({
      date: d.date,
      lessons: d.entries.map(e => ({
        period: e.period,
        lessonId: e.lessonId ?? null,
        subject: e.subject,
        teacher: e.teacher,
        topic: e.topic ?? null,
        logged: e.status === 'logged',
      })),
      homework: d.homework.map(h => ({
        id: h.homeworkId,
        title: h.title,
        dateGiven: h.givenOn,
        dueDate: h.due,
        subject: h.subject ?? null,
      })),
      notes: d.notes.map((body, i) => ({ id: `note-${d.date}-${i}`, body, studentId: null, studentName: null })),
      remarks: d.remarks.map((r, i) => ({
        id: `remark-${d.date}-${i}`,
        studentId: '',
        studentName: r.studentName,
        type: r.type,
        body: r.text,
        author: r.by,
      })),
      signatures: d.signatures
        ? {
            signedCount: d.signatures.signedCount,
            total: d.signatures.total,
            students: d.signatures.items.map(i => ({
              id: i.studentId,
              name: i.studentName,
              signed: i.signed,
              signedAt: i.signedAt ?? null,
              parentNote: i.note ?? null,
              signatureImageFileId: i.imageFileId ?? null,
            })),
          }
        : null,
    })),
  };
}

export function registerTeacherAgendaHandlers(): void {
  registerMockHandler(endpoints.agenda.forClass, req =>
    withCaller<ClassAgendaWeekWire>(req, user => {
      const own = ownClass(user, String(req.path.classId ?? ''));
      if ('error' in own) {
        return own.error;
      }
      const weekOf = String(req.query.weekOf ?? '');
      if (!ISO_DATE.test(weekOf)) {
        return problem(400, 'INVALID_FIELDS', 'weekOf must be a date', {
          weekOf: ['Use YYYY-MM-DD.'],
        });
      }
      const classId = String(req.path.classId);
      const today = beirutDate(mockClock.now());
      const monday = mondayOf(weekOf);
      if (isEmpty(req)) {
        const days = [0, 1, 2, 3, 4]
          .map(i => addDays(monday, i))
          .map(date => ({
            date,
            status:
              date > today ? ('upcoming' as const) : ('unsigned' as const),
            entries: [],
            homework: [],
            notes: [],
            remarks: [],
            signatures: null,
          }));
        return { body: toWire({ isHomeroom: own.homeroom, days }) };
      }
      const days = [0, 1, 2, 3, 4].map(i =>
        dayOf(
          user,
          classId,
          own.subjectCode,
          own.homeroom,
          addDays(monday, i),
          today,
        ),
      );
      return { body: toWire({ isHomeroom: own.homeroom, days }) };
    }),
  );

  registerMockHandler(endpoints.agenda.addNote, req =>
    withCaller<AddAgendaNoteResponse>(req, user => {
      const own = ownClass(user, String(req.path.classId ?? ''));
      if ('error' in own) {
        return own.error;
      }
      const date = String(req.body?.date ?? '');
      const text =
        typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      if (!ISO_DATE.test(date) || !text || text.length > AGENDA_NOTE_MAX) {
        return problem(422, 'INVALID_FIELDS', 'Check the note', {
          text: ['Write a note (up to 500 characters).'],
        });
      }
      const classId = String(req.path.classId);
      const studentId = req.body?.studentId ? String(req.body.studentId) : undefined;
      if (studentId && !(db.rosters[classId] ?? []).some(r => r.studentId === studentId)) {
        return problem(422, 'STUDENT_NOT_ENROLLED', 'That student is not in this class');
      }
      if (studentId) {
        const byStudent = (db.agendaStudentNotes[studentId] ??= {});
        byStudent[date] = [...(byStudent[date] ?? []), text];
      } else {
        const byDate = (db.agendaNotes[classId] ??= {});
        byDate[date] = [...(byDate[date] ?? []), text];
      }
      return { status: 201, body: { id: nextId('an') } };
    }),
  );

  registerMockHandler(endpoints.agenda.createEntry, req =>
    withCaller<CreateAgendaEntryResponse>(req, user => {
      const classId = String(req.path.classId ?? '');
      const own = ownClass(user, classId);
      if ('error' in own) {
        return own.error;
      }
      const b = req.body ?? {};
      const date = String(b.date ?? '');
      const codes = db.teachingAssignments
        .filter(x => x.teacherId === user.id && x.classId === classId)
        .map(x => x.subjectCode);
      const bad = (field: string, msg: string) =>
        problem(422, 'INVALID_AGENDA_ENTRY', 'Check the entry', { [field]: [msg] });
      const chapter = typeof b.chapter === 'string' ? b.chapter.trim() : '';
      const covered = typeof b.covered === 'string' ? b.covered.trim() : '';
      const hasLesson = !!chapter || !!covered || b.period != null;
      const period = Number(b.period);
      const note = typeof b.parentNote === 'string' ? b.parentNote.trim() : '';
      const hw = b.homework as { title?: string; dueDate?: string } | null | undefined;
      const remark = b.remark as { studentId?: string; type?: string; text?: string } | null | undefined;
      if (!ISO_DATE.test(date) || typeof b.notifyParents !== 'boolean') {
        return bad('date', 'Pick a day');
      }
      if (!hasLesson && !hw && !note && !remark) {
        return bad('entry', 'Fill in at least one part');
      }
      // The subject: the chosen course, or the only one the teacher has here.
      const picked = b.classCourseId ? codes.find(c => courseIdFor(classId, c) === b.classCourseId) : undefined;
      if (b.classCourseId && !picked) {
        return problem(403, 'CLASS_NOT_ASSIGNED', 'You do not teach this subject in this class');
      }
      if (!picked && (hw || codes.length > 1)) {
        return bad('classCourseId', 'Pick the subject');
      }
      const code = picked ?? codes[0];
      if (hasLesson) {
        if (!chapter || chapter.length > LESSON_CHAPTER_MAX) {
          return bad('chapter', 'Add the chapter or topic');
        }
        if (!covered || covered.length > LESSON_COVERED_MAX) {
          return bad('covered', 'Add what was covered');
        }
        if (!Number.isInteger(period) || period < 1 || period > 8) {
          return bad('period', 'Pick the period (1 to 8)');
        }
        if (!code || !ownSlot(user.id, classId, date, period) || !slotEnded(date, period)) {
          return problem(422, 'LESSON_NOT_FINISHED', 'This lesson has not finished yet');
        }
      }
      if (hw) {
        if (!hw.title?.trim() || hw.title.trim().length > HOMEWORK_TITLE_MAX || !hw.dueDate || !ISO_DATE.test(hw.dueDate) || hw.dueDate < date) {
          return bad('homework', 'Add a title and a due date on or after the day');
        }
      }
      if (note.length > AGENDA_NOTE_MAX) {
        return bad('parentNote', 'Up to 500 characters');
      }
      if (remark) {
        const text = remark.text?.trim() ?? '';
        if (!text || text.length > CONDUCT_TEXT_MAX || (remark.type !== 'positive' && remark.type !== 'concern')) {
          return bad('remark', 'Pick positive or concern and write the remark');
        }
        if (!(db.rosters[classId] ?? []).some(r => r.studentId === remark.studentId)) {
          return problem(422, 'STUDENT_NOT_ENROLLED', 'That student is not in this class');
        }
      }
      // All checks passed: write every part.
      const res: CreateAgendaEntryResponse = { id: nextId('ae') };
      if (hasLesson) {
        const key = slotKey(classId, date, period);
        res.lessonId = db.lessonLog[key]?.lessonId ?? lessonStateOf(classId, date, period)?.lessonId ?? nextId('les');
        db.lessonLog[key] = { lessonId: res.lessonId, chapter, covered };
      }
      if (hw && code) {
        const homeworkId = nextId('hw');
        db.homework.push({
          homeworkId,
          classId,
          subjectCode: code,
          title: hw.title!.trim(),
          givenOn: date,
          due: hw.dueDate!,
          dueAt: `${hw.dueDate}T05:40:00Z`,
          instructions: '',
          maxScore: 10,
          attachments: [],
        });
        res.homeworkId = homeworkId;
      }
      if (note) {
        const byDate = (db.agendaNotes[classId] ??= {});
        byDate[date] = [...(byDate[date] ?? []), note];
        res.noteId = nextId('an');
      }
      if (remark?.studentId) {
        const remarkId = nextId('cn');
        db.conductNotes.unshift({
          id: remarkId,
          studentId: remark.studentId,
          termId: db.school.activeTermId,
          type: remark.type as 'positive' | 'concern',
          category: remark.type === 'positive' ? 'Participation' : 'Behaviour',
          text: remark.text!.trim(),
          byUserId: user.id,
          date,
          parentNotified: b.notifyParents || remark.type !== 'positive',
          acknowledged: false,
          replySent: false,
        });
        res.remarkId = remarkId;
      }
      return { status: 201, body: res };
    }),
  );

  // Live (C56): 200 {queuedCount}; 0 when everyone asked has signed; 403 CLASS_NOT_ASSIGNED unless homeroom.
  registerMockHandler(endpoints.agenda.remind, req =>
    withCaller<RemindUnsignedResponse>(req, user => {
      const own = ownClass(user, String(req.path.classId ?? ''));
      if ('error' in own) {
        return own.error;
      }
      if (!own.homeroom) {
        return problem(403, 'CLASS_NOT_ASSIGNED', 'Only the homeroom teacher reminds parents');
      }
      const classId = String(req.path.classId);
      const date = String(req.body?.date ?? '');
      if (!ISO_DATE.test(date)) {
        return problem(422, 'INVALID_FIELDS', 'Pick a day', { date: ['Pick a past school day.'] });
      }
      const ask = Array.isArray(req.body?.studentIds) ? new Set(req.body.studentIds.map(String)) : null;
      const targets = unsignedOf(classId, date).filter(id => !ask || ask.has(id));
      if (targets.length > 0) {
        const key = `${classId}|${date}`;
        db.agendaReminders[key] = (db.agendaReminders[key] ?? 0) + 1;
      }
      return { status: 200, body: { queuedCount: targets.length } };
    }),
  );
}
