// §6m Agenda handler (spec-agenda-lessons.md #72, spec-screens #22). Assembles one Mon–Fri week per student
// the way the server does: periods from the timetable pattern (handlers/timetable.ts helpers) + logged
// topics and materials, homework given/due, agenda notes, conduct remarks and signatures (db).
// Rules:
// - a day after today is `upcoming` (no lessons yet); today's periods that have not ended are `laterToday`;
// - a day with a signature is `signed`, otherwise `unsigned` (today included: parents sign in the evening);
// - `unsignedDates` = past school days of the term without a signature (not today), matching the badges;
// - students never receive `signature.note` (spec: "left out for students"); parents do.
// agenda.sign (#73, parents): one signature for one or more days, all or nothing. 409 ALREADY_SIGNED, 422
// NOTHING_TO_SIGN (a future day, or a day with no lessons); both codes are ours (ADR-033). The uploaded PNG is then
// open to the student and the guardians, and the Idempotency-Key replays the first answer.
// `weekOf` may be any day: the answer is that day's Monday-to-Friday week (ADR-021; the spec has no 400 rule).
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type {
  AgendaDay,
  AgendaHomework,
  AgendaPeriod,
  AgendaSignature,
  AgendaWeek,
  SignAgendaResponse,
} from '../../api/types/agenda';
import { withCaller } from '../auth';
import { mockClock } from '../clock';
import { db, find } from '../db';
import { isEmpty } from '../scenarios';
import {
  AGENDA_LESSONS,
  AGENDA_REMARKS,
  AGENDA_STUDENT_NOTES,
  AGENDA_TOPICS,
  AUTO_SIGNED_THROUGH,
  signatureFileId,
  type SeedAgendaSignature,
} from '../seed/agenda';
import type { SeedHomework } from '../seed/homework';
import { BELLS } from '../seed/timetable';
import type { SeedStudent, SeedUser } from '../seed/types';
import { accessStudent } from './access';
import { beirutDate } from './home';
import { addDays, lessonFor, teacherOf, type Weekday } from './timetable';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) {
    return false;
  }
  const d = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** 1 = Monday … 7 = Sunday. */
function isoWeekday(date: string): number {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return day === 0 ? 7 : day;
}

export function mondayOf(date: string): string {
  return addDays(date, 1 - isoWeekday(date));
}

/** 'HH:mm' in Asia/Beirut. */
function beirutTime(now: Date): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Beirut', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
}

function termStartOf(date: string): string | undefined {
  return db.terms.find(t => t.startDate <= date && date <= t.endDate)?.startDate;
}

/** The guardian who signs generated history: the primary link, else the first one. */
function historySigner(studentId: string): SeedUser | undefined {
  const links = db.guardianLinks.filter(l => l.studentId === studentId);
  const link = links.find(l => l.isPrimary) ?? links[0];
  return link ? find.user(link.parentUserId) : undefined;
}

export function signatureOn(student: SeedStudent, date: string): SeedAgendaSignature | undefined {
  const stored = db.agendaSignatures[student.id]?.[date];
  if (stored) {
    return stored;
  }
  const through = AUTO_SIGNED_THROUGH[student.id];
  const signer = historySigner(student.id);
  if (through && date <= through && signer && termStartOf(date)) {
    // Generated history: signed at 20:00 Beirut (18:00Z in the autumn term).
    return {
      signerUserId: signer.id,
      signer: signer.fullName,
      signedAt: `${date}T18:00:00Z`,
      variant: (((isoWeekday(date) - 1) % 4) + 1) as 1 | 2 | 3 | 4,
    };
  }
  return undefined;
}

function homeworkRow(hw: SeedHomework, studentId: string, today: string): AgendaHomework {
  const state = db.homeworkState[hw.homeworkId]?.[studentId];
  const status = state?.status ?? (hw.due < today ? 'missing' : 'todo');
  return {
    homeworkId: hw.homeworkId,
    title: hw.title,
    due: hw.due,
    status,
    late: state?.late ? true : null,
    subject: find.subject(hw.subjectCode)?.name ?? hw.subjectCode,
    subjectCode: hw.subjectCode,
  };
}

function periodsOn(student: SeedStudent, date: string, today: string, nowTime: string): AgendaPeriod[] {
  const weekday = isoWeekday(date);
  if (weekday > 5 || date > today || !termStartOf(date)) {
    return [];
  }
  const topics = AGENDA_TOPICS[student.classId]?.[date];
  const lessons = AGENDA_LESSONS[student.classId]?.[date];
  const out: AgendaPeriod[] = [];
  for (const bell of BELLS) {
    const lesson = lessonFor(student.classId, weekday as Weekday, bell.period);
    if (!lesson) {
      continue;
    }
    const teacher = teacherOf(student.classId, lesson.code) ?? '';
    const base = { period: bell.period, subject: lesson.subject, subjectCode: lesson.code, teacher, topic: null, lessonId: null, materials: null, laterToday: null };
    if (date === today && bell.end > nowTime) {
      out.push({ ...base, laterToday: true });
      continue;
    }
    // A lesson the teacher logged in the app (lessonLog.save) wins over the seed.
    const saved = db.lessonLog[`${student.classId}|${date}|${bell.period}`];
    const topic = saved?.chapter ?? topics?.[bell.period - 1] ?? undefined;
    const logged = saved ? { lessonId: saved.lessonId, materials: lessons?.[bell.period]?.materials ?? 0 } : lessons?.[bell.period];
    out.push({
      ...base,
      topic: topic ?? null,
      lessonId: logged?.lessonId ?? null,
      materials: logged?.materials ?? null,
    });
  }
  return out;
}

function dayOf(student: SeedStudent, date: string, today: string, nowTime: string, asParent: boolean): AgendaDay {
  const sig = date <= today ? signatureOn(student, date) : undefined;
  const signature: AgendaSignature | null = sig
    ? {
        signer: sig.signer,
        signedAt: sig.signedAt,
        imageFileId: sig.fileId ?? signatureFileId(sig.variant ?? 1),
        note: asParent && sig.note ? sig.note : null,
      }
    : null;
  const classHomework = db.homework.filter(h => h.classId === student.classId);
  return {
    date,
    status: date > today ? 'upcoming' : signature ? 'signed' : 'unsigned',
    periods: periodsOn(student, date, today, nowTime),
    homeworkGiven: date <= today ? classHomework.filter(h => h.givenOn === date).map(h => homeworkRow(h, student.id, today)) : [],
    homeworkDue: classHomework.filter(h => h.due === date).map(h => homeworkRow(h, student.id, today)),
    notes: [...(db.agendaNotes[student.classId]?.[date] ?? []), ...(date <= today ? AGENDA_STUDENT_NOTES[student.id]?.[date] ?? [] : [])],
    remarks: date <= today ? AGENDA_REMARKS[student.id]?.[date] ?? [] : [],
    signature,
  };
}

/** Past school days (Mon–Fri, from the term start, before today) with no signature. */
export function unsignedDatesOf(student: SeedStudent, today: string): string[] {
  const start = termStartOf(today);
  if (!start) {
    return [];
  }
  const out: string[] = [];
  for (let d = start; d < today; d = addDays(d, 1)) {
    if (isoWeekday(d) <= 5 && !signatureOn(student, d)) {
      out.push(d);
    }
  }
  return out;
}

const emptyDay = (day: AgendaDay): AgendaDay => ({
  date: day.date,
  status: day.status === 'upcoming' ? 'upcoming' : 'unsigned',
  periods: [],
  homeworkGiven: [],
  homeworkDue: [],
  notes: [],
  remarks: [],
  signature: null,
});

export function registerAgendaHandlers(): void {
  registerMockHandler(endpoints.agenda.forStudent, req =>
    withCaller<AgendaWeek>(req, user => {
      const access = accessStudent(user, String(req.path.studentId ?? ''));
      if (!access.ok) {
        return access.error;
      }
      const weekOf = String(req.query.weekOf ?? '');
      if (!isIsoDate(weekOf)) {
        return problem(400, 'INVALID_FIELDS', 'weekOf must be a date', { weekOf: ['Use YYYY-MM-DD.'] });
      }
      const now = mockClock.now();
      const today = beirutDate(now);
      const nowTime = beirutTime(now);
      const monday = mondayOf(weekOf);
      const asParent = user.roles.includes('parent') && user.studentId !== access.student.id;
      const days = [0, 1, 2, 3, 4].map(i => dayOf(access.student, addDays(monday, i), today, nowTime, asParent));
      if (isEmpty(req)) {
        return { body: { unsignedDates: [], days: days.map(emptyDay) } };
      }
      return { body: { unsignedDates: unsignedDatesOf(access.student, today), days } };
    }),
  );

  registerMockHandler(
    endpoints.agenda.sign,
    req =>
      withCaller<SignAgendaResponse>(req, user => {
        if (!user.roles.includes('parent')) {
          return problem(403, 'FORBIDDEN', 'Parents only');
        }
        const access = accessStudent(user, String(req.path.studentId ?? ''));
        if (!access.ok) {
          return access.error;
        }
        const { student } = access;
        const key = req.headers['idempotency-key'];
        const scope = key ? `${user.id}|POST|/students/${student.id}/agenda/signatures|${key}` : undefined;
        const replay = scope ? db.idempotency[scope] : undefined;
        if (replay) {
          return { status: replay.status, body: replay.body as SignAgendaResponse };
        }
        const dates = [...new Set(Array.isArray(req.body?.dates) ? req.body.dates.map(String) : [])].sort();
        const signer = typeof req.body?.signerName === 'string' ? req.body.signerName.trim() : '';
        if (dates.length === 0 || !dates.every(isIsoDate) || !signer || req.body?.confirmedRead !== true) {
          return problem(400, 'INVALID_FIELDS', 'dates, signerName and confirmedRead are required');
        }
        const file = db.files.find(f => f.fileId === req.body?.signatureFileId);
        if (!file || file.ownerId !== user.id || file.purpose !== 'signature') {
          return problem(400, 'INVALID_FIELDS', 'Upload the signature first', { signatureFileId: ['Unknown file'] });
        }
        const now = mockClock.now();
        const today = beirutDate(now);
        const nowTime = beirutTime(now);
        if (dates.some(d => d > today || periodsOn(student, d, today, nowTime).length === 0)) {
          return problem(422, 'NOTHING_TO_SIGN', 'One of these days cannot be signed');
        }
        if (dates.some(d => signatureOn(student, d))) {
          return problem(409, 'ALREADY_SIGNED', 'One of these days is already signed');
        }
        const signedAt = now.toISOString();
        const note = typeof req.body?.noteToTeacher === 'string' ? req.body.noteToTeacher.trim() : '';
        const byDate = (db.agendaSignatures[student.id] ??= {});
        for (const d of dates) {
          byDate[d] = { signerUserId: user.id, signer, signedAt, fileId: file.fileId, ...(note ? { note } : {}) };
        }
        file.studentIds = [student.id];
        const body: SignAgendaResponse = {
          signedDates: dates,
          signedAt,
          remainingUnsignedCount: unsignedDatesOf(student, today).length,
        };
        if (scope) {
          db.idempotency[scope] = { status: 200, body };
        }
        return { body };
      }),
    { onErrorScenario: () => problem(409, 'ALREADY_SIGNED', 'One of these days is already signed') },
  );
}
