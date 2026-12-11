// C15: §6m agenda hook and handler against the mock backend (spec #72, spec-screens #22).
import { api } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import { qk } from '../../../api/queryKeys';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { renderHook, setupMockBackend, signInAs, waitFor } from '../../../mocks/__testutils__/mockApi';
import { setMockScenario } from '../../../mocks/scenarios';
import { useAgendaWeek } from '../api';

setupMockBackend();

async function settled<T extends { isSuccess: boolean; isError: boolean }>(hook: () => T) {
  const h = await renderHook(hook);
  await waitFor(() => expect(h.current().isSuccess || h.current().isError).toBe(true));
  return h;
}

describe('useAgendaWeek', () => {
  it('student, this week: today unsigned with P1–P2 covered and P3–P7 later today, the rest upcoming', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useAgendaWeek('stu-1041', '2026-11-16'));
    const week = h.current().data!;
    expect(week.unsignedDates).toEqual(['2026-11-13']);
    expect(week.days.map(d => [d.date, d.status])).toEqual([
      ['2026-11-16', 'unsigned'],
      ['2026-11-17', 'upcoming'],
      ['2026-11-18', 'upcoming'],
      ['2026-11-19', 'upcoming'],
      ['2026-11-20', 'upcoming'],
    ]);
    const today = week.days[0];
    expect(today.periods.slice(0, 2)).toEqual([
      { period: 1, subject: 'Arabic', subjectCode: 'Ar', teacher: expect.any(String), topic: 'القواعد: التمييز', lessonId: null, materials: null, laterToday: null },
      {
        period: 2,
        subject: 'Mathematics',
        subjectCode: 'M',
        teacher: 'Ms. Khoury',
        topic: 'Ch.4 Thales’ theorem — converse',
        lessonId: 'les-82',
        materials: 2,
        laterToday: null,
      },
    ]);
    expect(today.periods.filter(p => p.laterToday).map(p => p.subjectCode)).toEqual(['En', 'Bi', 'Fr', 'Hi', 'PE']);
    expect(today.homeworkGiven.map(hw => hw.homeworkId)).toEqual(['hw-418']);
    expect(today.notes).toEqual(['1st term exams start Thu 26 Nov — timetable in the app']);
    expect(today.signature).toBeNull();
    // Upcoming: no lessons yet, but notes and homework due are known.
    expect(week.days[2]).toMatchObject({ periods: [], notes: ['Parent–teacher meetings today, 15:00–18:00'] });
    expect(week.days[2].homeworkDue.map(hw => [hw.homeworkId, hw.status])).toEqual([['hw-412', 'todo']]);
  });

  it('student, previous week: signed days without the parent note (spec), remarks and homework', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useAgendaWeek('stu-1041', '2026-11-09'));
    const days = h.current().data!.days;
    expect(days.map(d => d.status)).toEqual(['signed', 'signed', 'signed', 'signed', 'unsigned']);
    const tue = days[1];
    expect(tue.signature).toEqual({ signer: 'Fadi Haddad', signedAt: '2026-11-10T17:50:00Z', imageFileId: 'fil-sig-v2', note: null });
    expect(tue.remarks).toEqual([
      { by: 'Ms. Salameh', type: 'concern', text: 'Map exercise not handed in.' },
      { by: 'Ms. Khoury', type: 'positive', text: 'Excellent explanation of rationalising denominators to the class.' },
    ]);
    expect(tue.homeworkDue).toEqual([
      { homeworkId: 'hw-366', title: "Map exercise — Lebanon's regions", due: '2026-11-10', status: 'missing', subject: 'History, Geography & Civics', subjectCode: 'Hi', late: null },
    ]);
    expect(days[4].homeworkDue.map(hw => [hw.homeworkId, hw.status, hw.late])).toEqual([['hw-368', 'marked', true]]);
    expect(tue.periods).toHaveLength(7);
    expect(tue.periods.every(p => !p.laterToday && p.topic)).toBe(true);
  });

  it('parent: the same week with the note to the teacher', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const week = await api.call(endpoints.agenda.forStudent, { path: { studentId: 'stu-1041' }, query: { weekOf: '2026-11-12' } });
    expect(week.days[0].date).toBe('2026-11-09');
    expect(week.days[1].signature?.note).toBe('Omar will hand in the map tomorrow. Sorry.');
  });

  it('older weeks are generated history, signed by the primary guardian', async () => {
    await signInAs(DEMO_LOGINS.student);
    const week = await api.call(endpoints.agenda.forStudent, { path: { studentId: 'stu-1041' }, query: { weekOf: '2026-10-19' } });
    expect(week.days.every(d => d.status === 'signed' && d.signature?.signer === 'Fadi Haddad')).toBe(true);
    expect(week.days[0].periods.length).toBeGreaterThan(0);
  });

  it('the signature image opens for the student (FileAccess for linked students)', async () => {
    await signInAs(DEMO_LOGINS.student);
    const link = await api.call(endpoints.files.get, { path: { fileId: 'fil-sig-v1' } });
    expect(link.url).toMatch(/^data:image\/png;base64,/);
  });

  it('prefetches the previous and the next week (any day normalises to its Monday)', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useAgendaWeek('stu-1041', '2026-11-18'));
    expect(h.client.getQueryData(qk.agenda.week('stu-1041', '2026-11-16'))).toBeDefined();
    await waitFor(() => expect(h.client.getQueryData(qk.agenda.week('stu-1041', '2026-11-09'))).toBeDefined());
    await waitFor(() => expect(h.client.getQueryData(qk.agenda.week('stu-1041', '2026-11-23'))).toBeDefined());
  });

  it('403 NOT_LINKED for another family, 400 for a bad weekOf', async () => {
    await signInAs(DEMO_LOGINS.student);
    await expect(
      api.call(endpoints.agenda.forStudent, { path: { studentId: 'stu-3188' }, query: { weekOf: '2026-11-16' } }),
    ).rejects.toMatchObject({ status: 403, code: 'NOT_LINKED' });
    await expect(
      api.call(endpoints.agenda.forStudent, { path: { studentId: 'stu-1041' }, query: { weekOf: '16/11' } }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('empty scenario: the days keep their dates with no entries', async () => {
    await signInAs(DEMO_LOGINS.student);
    setMockScenario('empty');
    const h = await settled(() => useAgendaWeek('stu-1041', '2026-11-16'));
    const week = h.current().data!;
    expect(week.unsignedDates).toEqual([]);
    expect(week.days).toHaveLength(5);
    expect(week.days.every(d => d.periods.length === 0 && d.notes.length === 0 && !d.signature)).toBe(true);
  });

  it('errors scenario: the hook reports the 500', async () => {
    await signInAs(DEMO_LOGINS.student);
    setMockScenario('errors');
    const h = await settled(() => useAgendaWeek('stu-1041', '2026-11-16'));
    expect(h.current().error).toMatchObject({ status: 500 });
  });
});
