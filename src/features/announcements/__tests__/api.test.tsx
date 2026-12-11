// C19: §6e announcements hook against the mock backend (spec #19, spec-screens #10).
import { act } from '@testing-library/react-native';
import { api } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { renderHook, setupMockBackend, signInAs, waitFor } from '../../../mocks/__testutils__/mockApi';
import { announcementItems, useAnnouncements } from '../api';

setupMockBackend();

const list = (query: { studentId?: string; mine?: boolean; page?: number; pageSize?: number } = {}) =>
  api.call(endpoints.announcements.list, { query });

describe('useAnnouncements', () => {
  it('student: school + own class, published only, newest first, two pages', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await renderHook(() => useAnnouncements());
    await waitFor(() => expect(h.current().isSuccess).toBe(true));
    const first = h.current().data!.pages[0];
    expect(first.total).toBe(23);
    expect(first.items).toHaveLength(20);
    expect(first.items[0]).toEqual({
      id: 'ann-31',
      by: { name: 'Ms. Khoury', detail: 'Maths EB9 B' },
      scope: 'class',
      audienceLabel: 'EB9 B',
      tag: null,
      badge: null,
      isHighlighted: false,
      title: 'Radicals quiz results are in 📊',
      body: 'Class average 14.3/20. Corrections due Monday.',
      attachments: [],
      cta: null,
      status: 'published',
      at: '2026-11-16T07:21:00Z',
    });
    expect(first.items[1]).toMatchObject({ id: 'ann-30', scope: 'school', by: { name: 'Al-Arz Administration', detail: '' }, tag: 'School' });
    expect(h.current().hasNextPage).toBe(true);
    await act(async () => {
      await h.current().fetchNextPage();
    });
    await waitFor(() => expect(h.current().data!.pages).toHaveLength(2));
    const items = announcementItems(h.current().data);
    expect(items).toHaveLength(23);
    expect(h.current().hasNextPage).toBe(false);
    const ids = items.map(a => a.id);
    expect(ids).not.toContain('ann-40'); // scheduled
    expect(ids).not.toContain('ann-26'); // EB6 A
    expect(items.map(a => a.at)).toEqual([...items.map(a => a.at)].sort().reverse());
  });

  it('parent: the union over children, or one child', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const all = await list({ pageSize: 50 });
    expect(all.items.map(a => a.id)).toEqual(expect.arrayContaining(['ann-31', 'ann-26']));
    const maya = await list({ studentId: 'stu-3188', pageSize: 50 });
    expect(maya.items.map(a => a.id)).toContain('ann-26');
    expect(maya.items.map(a => a.id)).not.toContain('ann-31');
    expect(maya.items.every(a => a.status === 'published')).toBe(true);
  });

  it('teacher: mine=true includes scheduled posts', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const mine = await list({ mine: true, pageSize: 50 });
    expect(mine.items.map(a => a.id)).toContain('ann-40');
    expect(mine.items.every(a => a.by.name === 'Ms. Khoury')).toBe(true);
  });

  it('attachments carry the content type; 400 on a bad pageSize; 403 for a child not linked', async () => {
    await signInAs(DEMO_LOGINS.student);
    const page = await list({ pageSize: 50 });
    expect(page.items.find(a => a.id === 'ann-28')?.attachments).toEqual([
      { fileId: 'fil-ann-28a', name: 'Lab safety rules.pdf', contentType: 'application/pdf' },
      { fileId: 'fil-ann-28b', name: 'Lab layout.png', contentType: 'image/png' },
    ]);
    await expect(list({ pageSize: 51 })).rejects.toMatchObject({ status: 400 });
    await expect(list({ studentId: 'stu-3188' })).rejects.toMatchObject({ status: 403 });
  });
});
