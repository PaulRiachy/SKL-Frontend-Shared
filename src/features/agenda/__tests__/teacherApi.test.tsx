// C34: teacher agenda (#74–#76) and lesson log (#77, #78) against the mock backend (ADR-042), and that the parents'
// agenda follows (a saved lesson shows as the topic, a note as a note for parents).
import { api } from '../../../api/client';
import { isAppError } from '../../../api/errors';
import { endpoints } from '../../../api/endpoints';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import {
  setupMockBackend,
  signInAs,
} from '../../../mocks/__testutils__/mockApi';

setupMockBackend();

async function failure(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    if (isAppError(e)) {
      return e;
    }
    throw e;
  }
  throw new Error('expected an error');
}

const week = (classId: string, weekOf: string) =>
  api.call(endpoints.agenda.forClass, { path: { classId }, query: { weekOf } });

describe('teacher agenda', () => {
  beforeEach(async () => {
    await signInAs(DEMO_LOGINS.teacher);
  });

  it('#74 homeroom: every subject, signatures per past day, nothing for upcoming days', async () => {
    const res = await week('cls-eb9b', '2026-11-09');
    expect(res.isHomeroom).toBe(true);
    const mon = res.days[0];
    expect(mon.entries).toHaveLength(7);
    expect(mon.entries.filter(e => e.mine).map(e => e.subjectCode)).toEqual([
      'M',
    ]);
    expect(mon.signatures?.total).toBe(28);
    expect(
      mon.signatures?.items.find(i => i.studentId === 'stu-1041'),
    ).toMatchObject({ signed: true, signedAt: '2026-11-09T18:15:00Z' });
    expect(mon.notes).toEqual([
      'Photo & media consent form — please sign in the app',
    ]);
    const next = await week('cls-eb9b', '2026-11-16');
    expect(next.days[2]).toMatchObject({ status: 'upcoming', entries: [] });
    expect(next.days[2].signatures).toBeNull();
    // Today: P1–P2 ended, the rest are "later".
    expect(next.days[0].entries.filter(e => e.laterToday)).toHaveLength(5);
  });

  it('#74 a class the teacher does not own the homeroom of: own subject only, no signatures', async () => {
    const res = await week('cls-eb9a', '2026-11-09');
    expect(res.isHomeroom).toBe(false);
    expect(res.days[0].signatures).toBeNull();
    expect(
      res.days
        .flatMap(d => d.entries)
        .every(e => e.mine && e.subjectCode === 'M'),
    ).toBe(true);
  });

  it('403 CLASS_NOT_ASSIGNED for a class the teacher does not teach', async () => {
    const e = await failure(week('cls-eb6a', '2026-11-09'));
    expect([e.status, e.code]).toEqual([403, 'CLASS_NOT_ASSIGNED']);
  });

  it('#75 adds a note that the parents then see', async () => {
    const res = await api.call(endpoints.agenda.addNote, {
      path: { classId: 'cls-eb9b' },
      body: {
        date: '2026-11-17',
        text: 'Bring a calculator',
        notifyParents: true,
      },
    });
    expect(res.id).toBeTruthy();
    expect((await week('cls-eb9b', '2026-11-16')).days[1].notes).toContain(
      'Bring a calculator',
    );
    await signInAs(DEMO_LOGINS.student);
    const student = await api.call(endpoints.agenda.forStudent, {
      path: { studentId: 'stu-1041' },
      query: { weekOf: '2026-11-16' },
    });
    expect(student.days[1].notes).toContain('Bring a calculator');
  });

  it('#75 a note for ONE student reaches only that student’s parents', async () => {
    const res = await api.call(endpoints.agenda.addNote, {
      path: { classId: 'cls-eb9b' },
      body: { date: '2026-11-17', text: 'Please see me about the quiz', notifyParents: true, studentId: 'stu-1041' },
    });
    expect(res.id).toBeTruthy();
    expect((await week('cls-eb9b', '2026-11-16')).days[1].notes).not.toContain('Please see me about the quiz');
    await signInAs(DEMO_LOGINS.student);
    const mine = await api.call(endpoints.agenda.forStudent, { path: { studentId: 'stu-1041' }, query: { weekOf: '2026-11-16' } });
    expect(mine.days[1].notes).toContain('Please see me about the quiz');
  });

  it('#63 createEntry saves the lesson, homework, parent note and remark in ONE call', async () => {
    const log = await api.call(endpoints.lessonLog.list, { query: { from: '2026-11-02', to: '2026-11-16' } });
    const slot = log.items.find(i => i.classId === 'cls-eb9b' && i.status === 'notLogged');
    expect(slot).toBeDefined();
    const res = await api.call(endpoints.agenda.createEntry, {
      path: { classId: 'cls-eb9b' },
      body: {
        date: slot!.date,
        notifyParents: true,
        period: slot!.period,
        classCourseId: 'cc-cls-eb9b-M',
        chapter: 'Quadratics',
        covered: 'Completing the square',
        homework: { title: 'Exercise 4', dueDate: '2026-11-25' },
        parentNote: 'Bring a calculator',
        remark: { studentId: 'stu-1041', type: 'positive', text: 'Great participation' },
      },
    });
    expect(Object.keys(res).sort()).toEqual(['homeworkId', 'id', 'lessonId', 'noteId', 'remarkId']);
    const after = await api.call(endpoints.lessonLog.list, { query: { from: '2026-11-02', to: '2026-11-16' } });
    expect(after.items.find(i => i.date === slot!.date && i.period === slot!.period && i.classId === 'cls-eb9b')).toMatchObject({ status: 'logged', chapter: 'Quadratics' });
  });

  it('#63 createEntry: all-or-nothing validation (nothing saved on a bad part)', async () => {
    const empty = await failure(
      api.call(endpoints.agenda.createEntry, { path: { classId: 'cls-eb9b' }, body: { date: '2026-11-17', notifyParents: false } }),
    );
    expect([empty.status, empty.code]).toEqual([422, 'INVALID_AGENDA_ENTRY']);
    const noCourse = await failure(
      api.call(endpoints.agenda.createEntry, {
        path: { classId: 'cls-eb9b' },
        body: { date: '2026-11-17', notifyParents: false, homework: { title: 'x', dueDate: '2026-11-25' } },
      }),
    );
    expect([noCourse.status, noCourse.code]).toEqual([422, 'INVALID_AGENDA_ENTRY']);
    const stranger = await failure(
      api.call(endpoints.agenda.createEntry, {
        path: { classId: 'cls-eb9b' },
        body: { date: '2026-11-17', notifyParents: false, parentNote: 'Hello', remark: { studentId: 'stu-nobody', type: 'concern', text: 'x' } },
      }),
    );
    expect([stranger.status, stranger.code]).toEqual([422, 'STUDENT_NOT_ENROLLED']);
    expect((await week('cls-eb9b', '2026-11-16')).days[1].notes).not.toContain('Hello');
  });

  it('lesson log: 400 for a range of 31 days or more', async () => {
    const e = await failure(api.call(endpoints.lessonLog.list, { query: { from: '2026-10-01', to: '2026-11-16' } }));
    expect(e.status).toBe(400);
  });

  it('#75 422 for an empty note', async () => {
    const e = await failure(
      api.call(endpoints.agenda.addNote, {
        path: { classId: 'cls-eb9b' },
        body: { date: '2026-11-17', text: ' ', notifyParents: false },
      }),
    );
    expect([e.status, e.code]).toEqual([422, 'INVALID_FIELDS']);
  });

  it('#76 reminds the unsigned parents of a past day (202), homeroom only, past days only, 429 after three', async () => {
    const first = await api.call(endpoints.agenda.remind, {
      path: { classId: 'cls-eb9b' },
      body: { date: '2026-11-13' },
    });
    expect(first.queuedCount).toBeGreaterThan(0);
    const one = await api.call(endpoints.agenda.remind, {
      path: { classId: 'cls-eb9b' },
      body: { date: '2026-11-13', studentIds: ['stu-1041'] },
    });
    expect(one.queuedCount).toBe(1); // Omar is unsigned on 13 Nov
    await api.call(endpoints.agenda.remind, {
      path: { classId: 'cls-eb9b' },
      body: { date: '2026-11-13' },
    });
    const limit = await failure(
      api.call(endpoints.agenda.remind, {
        path: { classId: 'cls-eb9b' },
        body: { date: '2026-11-13' },
      }),
    );
    expect(limit.status).toBe(429);
    const today = await failure(
      api.call(endpoints.agenda.remind, {
        path: { classId: 'cls-eb9b' },
        body: { date: '2026-11-16' },
      }),
    );
    expect(today.status).toBe(422);
    const other = await failure(
      api.call(endpoints.agenda.remind, {
        path: { classId: 'cls-eb9a' },
        body: { date: '2026-11-13' },
      }),
    );
    expect([other.status, other.code]).toEqual([403, 'NOT_HOMEROOM']);
  });

  it('#76 409 NOTHING_TO_REMIND when everyone asked has signed', async () => {
    const e = await failure(
      api.call(endpoints.agenda.remind, {
        path: { classId: 'cls-eb9b' },
        body: { date: '2026-11-10', studentIds: ['stu-1041'] },
      }),
    );
    expect([e.status, e.code]).toEqual([409, 'NOTHING_TO_REMIND']);
  });
});

describe('lesson log', () => {
  beforeEach(async () => {
    await signInAs(DEMO_LOGINS.teacher);
  });

  const list = () =>
    api.call(endpoints.lessonLog.list, {
      query: { from: '2026-11-09', to: '2026-11-16' },
    });

  it('#77 lists the teacher’s ended lessons, newest day first, with the not-logged ones counted', async () => {
    const res = await list();
    expect(res.items[0].date).toBe('2026-11-16');
    expect(res.items.every(i => i.classId && !('subjectCode' in i))).toBe(true);
    const missing = res.items.filter(i => i.status === 'notLogged');
    expect(res.missingCount).toBe(missing.length);
    expect(missing.length).toBeGreaterThan(0);
    expect(
      missing.every(
        i =>
          i.classId !== 'cls-eb9b' && i.chapter === null && i.lessonId === null,
      ),
    ).toBe(true);
    expect(
      res.items.find(i => i.classId === 'cls-eb9b' && i.date === '2026-11-16'),
    ).toMatchObject({
      status: 'logged',
      lessonId: 'les-82',
      materialsCount: 2,
    });
  });

  it('#78 saves a missing lesson (upsert): the count drops and the student agenda shows the topic', async () => {
    const before = await list();
    const slot = before.items.find(i => i.status === 'notLogged')!;
    const saved = await api.call(endpoints.lessonLog.save, {
      path: { classId: slot.classId, date: slot.date, period: slot.period },
      body: { chapter: 'Ch.5 Vectors', covered: 'Definitions and examples.' },
    });
    expect(saved.status).toBe('logged');
    const after = await list();
    expect(after.missingCount).toBe(before.missingCount - 1);
    expect(
      after.items.find(
        i =>
          i.classId === slot.classId &&
          i.date === slot.date &&
          i.period === slot.period,
      ),
    ).toMatchObject({
      status: 'logged',
      chapter: 'Ch.5 Vectors',
      lessonId: saved.lessonId,
    });
    // Saving again keeps the id (upsert).
    const again = await api.call(endpoints.lessonLog.save, {
      path: { classId: slot.classId, date: slot.date, period: slot.period },
      body: { chapter: 'Ch.5 Vectors — more', covered: 'Exercises.' },
    });
    expect(again.lessonId).toBe(saved.lessonId);
  });

  it('#78 422 for empty fields, and LESSON_NOT_FINISHED for a period that has not ended', async () => {
    const empty = await failure(
      api.call(endpoints.lessonLog.save, {
        path: { classId: 'cls-eb9b', date: '2026-11-16', period: 2 },
        body: { chapter: '', covered: '' },
      }),
    );
    expect([empty.status, empty.code]).toEqual([422, 'INVALID_FIELDS']);
    expect(empty.errors).toHaveProperty('chapter');
    const later = await failure(
      api.call(endpoints.lessonLog.save, {
        path: { classId: 'cls-eb9b', date: '2026-11-17', period: 2 },
        body: { chapter: 'x', covered: 'y' },
      }),
    );
    expect([later.status, later.code]).toEqual([422, 'LESSON_NOT_FINISHED']);
  });

  it('#78 403 CLASS_NOT_ASSIGNED', async () => {
    const e = await failure(
      api.call(endpoints.lessonLog.save, {
        path: { classId: 'cls-eb6a', date: '2026-11-13', period: 1 },
        body: { chapter: 'x', covered: 'y' },
      }),
    );
    expect([e.status, e.code]).toEqual([403, 'CLASS_NOT_ASSIGNED']);
  });
});
