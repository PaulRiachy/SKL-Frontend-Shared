// C36: teacher conduct endpoints against the mock backend (spec #88 list, #89 create; ADR-044).
import { api } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import { conductCounts, defaultNotifyParent, type ConductCreateRequest } from '../../../api/types/conduct';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { setupMockBackend, signInAs } from '../../../mocks/__testutils__/mockApi';
import { setMockScenario } from '../../../mocks/scenarios';

setupMockBackend();

const forClass = (classId?: string) => api.call(endpoints.conduct.forClass, { query: { classId } });
const create = (body: ConductCreateRequest) => api.call(endpoints.conduct.create, { body });

describe('conduct.forClass (#88)', () => {
  it('own notes plus staff notes about homeroom students, newest first, with student and class', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const d = await forClass();
    expect(Object.keys(d)).toEqual(['items']);
    expect(conductCounts(d.items)).toEqual({ positive: 4, concern: 4, warning: 2 });
    expect(d.items).toHaveLength(10);
    expect(d.items[0]).toMatchObject({ id: 'cn-820', studentName: 'Rana Saad', type: 'positive', by: { name: 'Ms. Khoury', role: 'teacher' } });
    expect(d.items.some(n => n.id === 'cn-805')).toBe(true); // Mr. Nehme about Omar: homeroom EB9 B
    expect(d.items.some(n => n.id === 'cn-811')).toBe(false); // EB6 A: not this teacher's class
  });

  it('one class; 403 for a class that is not theirs, 404 unknown, parents are refused', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    expect((await forClass('cls-eb9a')).items.map(n => n.id)).toEqual(['cn-822', 'cn-825']);
    await expect(forClass('cls-eb6a')).rejects.toMatchObject({ status: 403, code: 'CLASS_NOT_ASSIGNED' });
    await expect(forClass('cls-nope')).rejects.toMatchObject({ status: 404 });
    await signInAs(DEMO_LOGINS.parent);
    await expect(forClass()).rejects.toMatchObject({ status: 403 });
  });

  it('empty scenario', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    setMockScenario('empty');
    expect((await forClass()).items).toEqual([]);
    setMockScenario(null);
  });
});

describe('conduct.create (#89)', () => {
  it('201 with the new note; notifyParent defaults by type; it shows in the list and for the student', async () => {
    expect(defaultNotifyParent('positive')).toBe(false);
    expect(defaultNotifyParent('detention')).toBe(true);
    await signInAs(DEMO_LOGINS.teacher);
    const note = await create({ studentId: 'stu-9b06', type: 'concern', category: 'Homework', text: '  Missing exercises.  ' } as ConductCreateRequest);
    expect(note).toEqual({ id: expect.any(String), notificationStatus: 'queued' });
    expect((await forClass()).items.find(n => n.id === note.id)).toMatchObject({ studentName: 'Rana Saad', type: 'concern', text: 'Missing exercises.', parentNotified: true, by: { name: 'Ms. Khoury' } });
    const positive = await create({ studentId: 'stu-1041', type: 'positive', category: 'Behaviour', text: 'Kind.', notifyParent: false });
    expect(positive.notificationStatus).toBe('skipped');
    expect((await forClass()).items[0].id).toBe(positive.id);
    // Omar's own view (student) lists it.
    await signInAs(DEMO_LOGINS.student);
    const mine = await api.call(endpoints.conduct.forStudent, { path: { studentId: 'stu-1041' } });
    expect(mine.items.some(n => n.id === positive.id)).toBe(true);
  });

  it('422 field errors, 403 for another class’s student, 404 unknown', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    await expect(create({ studentId: '', type: 'positive', category: '', text: ' ', notifyParent: false })).rejects.toMatchObject({
      status: 422,
      errors: { studentId: expect.any(Array), category: expect.any(Array), text: expect.any(Array) },
    });
    await expect(create({ studentId: 'stu-3188', type: 'concern', category: 'Homework', text: 'x', notifyParent: true })).rejects.toMatchObject({ status: 403, code: 'CLASS_NOT_ASSIGNED' });
    await expect(create({ studentId: 'stu-zzz', type: 'concern', category: 'Homework', text: 'x', notifyParent: true })).rejects.toMatchObject({ status: 404 });
  });
});
