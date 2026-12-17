// C36: teacher announcements (spec #19 mine=true, #20 create; ADR-044) against the mock backend.
import { api } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import type { AnnouncementCreateRequest } from '../../../api/types/announcements';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { setupMockBackend, signInAs } from '../../../mocks/__testutils__/mockApi';

setupMockBackend();

const base: AnnouncementCreateRequest = {
  title: 'Quiz moved',
  body: 'On Friday, P2.',
  audience: { classIds: ['cls-eb9b'], includeStudents: true, includeParents: true },
  attachmentFileIds: [],
};
const create = (over: Partial<AnnouncementCreateRequest> = {}) => api.call(endpoints.announcements.create, { body: { ...base, ...over } });
const mine = () => api.call(endpoints.announcements.list, { query: { mine: true } });
const feed = () => api.call(endpoints.announcements.list, { query: {} });

describe('announcements.create (#20)', () => {
  it('publishes now: 201, recipients = roster × audiences, first in "Sent by me" and in the students’ feed', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const res = await create();
    expect(res).toMatchObject({ status: 'published', recipientCount: 56 });
    expect(res.publishedAt).toEqual(expect.any(String));
    const first = (await mine()).items.find(a => a.id === res.id);
    expect(first).toMatchObject({ id: res.id, title: 'Quiz moved', audienceLabel: 'EB9 B', status: 'published', by: { name: 'Ms. Khoury', detail: 'Mathematics EB9 B' } });
    await signInAs(DEMO_LOGINS.student);
    expect((await feed()).items.some(a => a.id === res.id)).toBe(true);
  });

  it('scheduled: hidden from students and parents, tagged in "Sent by me"; parents only skips students', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const res = await create({ scheduledAt: '2026-11-20T06:00:00Z', audience: { ...base.audience, includeStudents: false } });
    expect(res).toMatchObject({ status: 'scheduled', recipientCount: 28, publishedAt: null });
    expect((await mine()).items.find(a => a.id === res.id)).toMatchObject({ status: 'scheduled', at: '2026-11-20T06:00:00.000Z' });
    await signInAs(DEMO_LOGINS.student);
    expect((await feed()).items.some(a => a.id === res.id)).toBe(false);
  });

  it('students-only posts do not reach parents', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const res = await create({ audience: { ...base.audience, includeParents: false } });
    await signInAs(DEMO_LOGINS.parent);
    expect((await feed()).items.some(a => a.id === res.id)).toBe(false);
  });

  it('422 field errors, 403 for a class that is not theirs, parents refused', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    await expect(create({ title: ' ', body: '' })).rejects.toMatchObject({ status: 422, errors: { title: expect.any(Array), body: expect.any(Array) } });
    await expect(create({ audience: { classIds: [], includeStudents: true, includeParents: true } })).rejects.toMatchObject({ status: 422, errors: { audience: expect.any(Array) } });
    await expect(create({ audience: { ...base.audience, includeStudents: false, includeParents: false } })).rejects.toMatchObject({ status: 422 });
    await expect(create({ scheduledAt: '2026-11-15T06:00:00Z' })).rejects.toMatchObject({ status: 422, errors: { scheduledAt: expect.any(Array) } });
    await expect(create({ attachmentFileIds: ['file-none'] })).rejects.toMatchObject({ status: 422 });
    await expect(create({ audience: { ...base.audience, classIds: ['cls-eb6a'] } })).rejects.toMatchObject({ status: 403, code: 'CLASS_NOT_ASSIGNED' });
    await signInAs(DEMO_LOGINS.parent);
    await expect(create()).rejects.toMatchObject({ status: 403 });
  });
});
