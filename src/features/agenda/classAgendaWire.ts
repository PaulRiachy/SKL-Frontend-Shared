// The live class agenda (C56) is sent as `lessons / notes[] / signatures.students`; the screens use `ClassAgendaWeek`.
// The mock handler sends the same wire shape, so both go through here.
import type {
  AgendaRemarkType,
  ClassAgendaDay,
  ClassAgendaDayWire,
  ClassAgendaEntry,
  ClassAgendaWeek,
  ClassAgendaWeekWire,
} from '../../api/types/agenda';
import { subjectCodeFor } from '../../utils/subjectCodes';

export interface ClassAgendaContext {
  /** The school's today (YYYY-MM-DD, Beirut). */
  today: string;
  /** The caller's own subjects in this class: names, with their codes when known. */
  mine: { subjectName: string; subjectCode?: string | null }[];
}

/** 1 = Monday … 7 = Sunday, from a YYYY-MM-DD date. */
function weekday(date: string): number {
  const d = new Date(`${date}T00:00:00Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

function entryOf(day: ClassAgendaDayWire, ctx: ClassAgendaContext): ClassAgendaEntry[] {
  return day.lessons.map(l => {
    const own = ctx.mine.find(m => m.subjectName === l.subject);
    return {
      period: l.period,
      lessonId: l.lessonId ?? null,
      teacher: l.teacher ?? '',
      mine: !!own,
      // The backend sends no bell times: lessons of days to come, and today's still unlogged ones, read "Later"
      // (the lesson log shows the ones really missed).
      laterToday: day.date > ctx.today || (day.date === ctx.today && !l.logged) ? true : null,
      subject: l.subject ?? '',
      subjectCode: subjectCodeFor(l.subject, own?.subjectCode),
      topic: l.topic ?? null,
      status: l.logged ? 'logged' : 'notLogged',
    };
  });
}

function statusOf(day: ClassAgendaDayWire, entries: ClassAgendaEntry[], signed: ClassAgendaDay['signatures'], ctx: ClassAgendaContext): ClassAgendaDay['status'] {
  if (signed) {
    // Green from 90% signed (prototype agDot).
    return signed.signedCount >= signed.total * 0.9 ? 'signed' : 'unsigned';
  }
  const own = entries.filter(e => e.mine);
  if (day.date > ctx.today || own.length === 0 || own.every(e => e.laterToday)) {
    return 'upcoming';
  }
  return own.some(e => e.status === 'notLogged') ? 'unsigned' : 'signed';
}

export function toClassAgendaWeek(wire: ClassAgendaWeekWire, ctx: ClassAgendaContext): ClassAgendaWeek {
  const days = wire.days
    .filter(d => weekday(d.date) <= 5)
    .map<ClassAgendaDay>(d => {
      const entries = entryOf(d, ctx);
      // Signatures are for the homeroom, and only for days that are not upcoming (the server sends all seven).
      const signatures =
        d.signatures && d.date <= ctx.today
          ? {
              signedCount: d.signatures.signedCount,
              total: d.signatures.total,
              items: d.signatures.students.map(s => ({
                studentId: s.id,
                studentName: s.name,
                signed: s.signed,
                signedAt: s.signedAt ?? null,
                note: s.parentNote ?? null,
                imageFileId: s.signatureImageFileId ?? null,
              })),
            }
          : null;
      return {
        date: d.date,
        status: statusOf(d, entries, signatures, ctx),
        entries,
        homework: d.homework.map(h => ({
          homeworkId: h.id,
          title: h.title,
          due: h.dueDate,
          givenOn: h.dateGiven,
          subject: h.subject ?? null,
        })),
        notes: d.notes.map(n => n.body),
        remarks: d.remarks.map(r => ({
          by: r.author ?? '',
          type: r.type as AgendaRemarkType,
          text: r.body,
          studentName: r.studentName ?? '',
        })),
        signatures,
      };
    });
  return { isHomeroom: wire.isHomeroom, days };
}
