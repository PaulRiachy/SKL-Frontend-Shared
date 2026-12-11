// C19: §6o conduct hook against the mock backend (spec #87, spec-screens #20).
import { api } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { renderHook, setupMockBackend, signInAs, waitFor } from '../../../mocks/__testutils__/mockApi';
import { setMockScenario } from '../../../mocks/scenarios';
import { conductFilterOf, filterConductNotes, useConductNotes } from '../api';

setupMockBackend();

const forStudent = (studentId: string, termId?: string) =>
  api.call(endpoints.conduct.forStudent, { path: { studentId }, query: { termId } });

describe('useConductNotes', () => {
  it('student: the spec shape, the prototype notes newest first, no parent-only fields', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await renderHook(() => useConductNotes('stu-1041'));
    await waitFor(() => expect(h.current().isSuccess).toBe(true));
    const d = h.current().data!;
    expect(d).toMatchObject({
      term: '1st term 2026–2027',
      grade: 'Very good',
      gradeBy: 'Ms. Khoury (homeroom)',
      summary: { positive: 2, concern: 2, warning: 0 },
    });
    expect(d.items.map(n => n.id)).toEqual(['cn-805', 'cn-803', 'cn-802', 'cn-801']);
    expect(d.items[2]).toEqual({
      id: 'cn-802',
      type: 'concern',
      category: 'Homework',
      text: 'Map exercise not handed in.',
      by: { name: 'Ms. Salameh', role: 'teacher' },
      date: '2026-11-11',
      parentNotified: true,
      acknowledged: null,
      replySent: null,
    });
    expect(d.items[1].by).toEqual({ name: 'Administration', role: 'office' });
  });

  it('parent: detentions count as warnings; acknowledged/replySent included', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const d = await forStudent('stu-3188');
    expect(d.summary).toEqual({ positive: 1, concern: 0, warning: 2 });
    expect(d.items[0]).toMatchObject({ type: 'detention', acknowledged: false, replySent: false });
    expect(d.items[1]).toMatchObject({ type: 'warning', acknowledged: true });
  });

  it('403 for another student, 404 for an unknown term, empty scenario', async () => {
    await signInAs(DEMO_LOGINS.student);
    await expect(forStudent('stu-3188')).rejects.toMatchObject({ status: 403, code: 'NOT_LINKED' });
    await expect(forStudent('stu-1041', 'term-9')).rejects.toMatchObject({ status: 404 });
    expect((await forStudent('stu-1041', 'term-2')).items).toEqual([]);
    setMockScenario('empty');
    const empty = await forStudent('stu-1041');
    expect(empty).toMatchObject({ grade: '', items: [], summary: { positive: 0, concern: 0, warning: 0 } });
  });
});

describe('filters', () => {
  it('Warnings holds warnings and detentions', () => {
    expect(conductFilterOf('detention')).toBe('warning');
    const items = [
      { id: 'a', type: 'positive' },
      { id: 'b', type: 'detention' },
      { id: 'c', type: 'warning' },
      { id: 'd', type: 'concern' },
    ] as Parameters<typeof filterConductNotes>[0];
    expect(filterConductNotes(items, 'warning').map(n => n.id)).toEqual(['b', 'c']);
    expect(filterConductNotes(items, 'all')).toHaveLength(4);
  });
});
