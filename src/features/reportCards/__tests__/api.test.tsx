// C17: §6j report-card hooks and handlers against the mock backend (spec #49–#51, spec-screens #16–#17).
import { act } from '@testing-library/react-native';
import { api, configureApi } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { renderHook, setupMockBackend, signInAs, waitFor } from '../../../mocks/__testutils__/mockApi';
import { setMockScenario } from '../../../mocks/scenarios';
import { foldReleased, useReportCard, useReportCardPdf, useReportCards } from '../api';

setupMockBackend();

async function settled<T extends { isSuccess: boolean; isError: boolean }>(hook: () => T) {
  const h = await renderHook(hook);
  await waitFor(() => expect(h.current().isSuccess || h.current().isError).toBe(true));
  return h;
}

describe('useReportCards', () => {
  it('student: 1st term locked until 11 Dec, three EB8 cards without rank', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useReportCards('stu-1041'));
    const list = h.current().data!;
    expect(list.current).toEqual({ termId: 'term-1', term: '1st term 2026–2027', locked: true, releaseOn: '2026-12-11' });
    expect(list.items.map(i => [i.reportCardId, i.average, i.mention, i.conduct])).toEqual([
      ['rc-1041-eb8-t3', 14.7, 'veryGood', 'Very good'],
      ['rc-1041-eb8-t2', 14.2, 'veryGood', 'Good'],
      ['rc-1041-eb8-t1', 13.6, 'good', 'Good'],
    ]);
    expect(list.items[0].rank).toBeNull();
    expect(list.items[0].acknowledged).toBeNull();
  });

  it('parent: rank and acknowledgement', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const list = await api.call(endpoints.reportCards.forStudent, { path: { studentId: 'stu-1041' } });
    expect(list.items[0]).toMatchObject({ rank: 6, classSize: 27, acknowledged: false, acknowledgedBy: null });
    expect(list.items[1]).toMatchObject({ acknowledged: true, acknowledgedBy: 'Fadi Haddad' });
  });

  it('term labels follow Accept-Language', async () => {
    await signInAs(DEMO_LOGINS.student);
    configureApi({ acceptLanguage: () => 'fr' });
    const list = await api.call(endpoints.reportCards.forStudent, { path: { studentId: 'stu-1041' } });
    expect(list.current?.term).toBe('1er trimestre 2026–2027');
    expect(list.items[0].term).toBe('3e trimestre');
  });

  it('empty scenario', async () => {
    await signInAs(DEMO_LOGINS.student);
    setMockScenario('empty');
    const list = await api.call(endpoints.reportCards.forStudent, { path: { studentId: 'stu-1041' } });
    expect(list).toEqual({ current: null, items: [] });
  });

  it('403 NOT_LINKED', async () => {
    await signInAs(DEMO_LOGINS.student);
    await expect(api.call(endpoints.reportCards.forStudent, { path: { studentId: 'stu-3188' } })).rejects.toMatchObject({
      status: 403,
      code: 'NOT_LINKED',
    });
  });
});

describe('useReportCard', () => {
  it('student: EB8 T3 snapshot, no rank', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useReportCard('rc-1041-eb8-t3'));
    const rc = h.current().data!;
    expect(rc).toMatchObject({
      id: 'rc-1041-eb8-t3',
      school: { name: 'Al-Arz School' },
      student: { fullName: 'Omar Haddad', studentNo: 'ARZ-S-1041' },
      term: '3rd term',
      class: 'EB8 B',
      generalAverage: 14.7,
      mention: 'veryGood',
      coordinator: 'Mrs. Nada Frem',
      coordinatorApproved: true,
    });
    expect(rc.rank).toBeNull();
    expect(rc.subjects[0]).toEqual({
      name: 'Mathematics',
      subjectId: 'sub-m',
      teacher: 'Ms. Dana Khoury',
      mark: 16,
      classAverage: 13.6,
      comment: 'Great progress in geometry.',
    });
  });

  it('403 REPORT_CARD_LOCKED before release', async () => {
    await signInAs(DEMO_LOGINS.student);
    await expect(api.call(endpoints.reportCards.detail, { path: { reportCardId: 'rc-1041-eb9-t1' } })).rejects.toMatchObject({
      status: 403,
      code: 'REPORT_CARD_LOCKED',
    });
  });

  it('parent gets rank and acknowledged', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const rc = await api.call(endpoints.reportCards.detail, { path: { reportCardId: 'rc-1041-eb8-t3' } });
    expect(rc).toMatchObject({ rank: 6, classSize: 27, acknowledged: false });
  });
});

describe('useReportCardPdf', () => {
  it('student gets the norank file', async () => {
    await signInAs(DEMO_LOGINS.student);
    const pdf = await api.call(endpoints.reportCards.pdf, { path: { reportCardId: 'rc-1041-eb8-t3' } });
    expect(pdf.url).toContain('rc-1041-eb8-t3_v1_norank.pdf');
    expect(pdf).toMatchObject({ name: 'ARZS-1041 EB8 T3.pdf', sizeBytes: 184000 });
  });

  it('403 REPORT_CARD_LOCKED before release', async () => {
    await signInAs(DEMO_LOGINS.student);
    await expect(api.call(endpoints.reportCards.pdf, { path: { reportCardId: 'rc-1041-eb9-t1' } })).rejects.toMatchObject({
      status: 403,
      code: 'REPORT_CARD_LOCKED',
    });
  });

  it('mock: the slow card answers 503 once (rendering timed out), then the link', async () => {
    await signInAs(DEMO_LOGINS.student);
    await expect(api.call(endpoints.reportCards.pdf, { path: { reportCardId: 'rc-1041-eb8-t1' } })).rejects.toMatchObject({
      status: 503,
    });
    const second = await api.call(endpoints.reportCards.pdf, { path: { reportCardId: 'rc-1041-eb8-t1' } });
    expect(second.url).toContain('rc-1041-eb8-t1_v1_norank.pdf');
  });

  it('hook: 503 then the link, through the automatic retry', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await renderHook(() => useReportCardPdf());
    await act(async () => {
      h.current().mutate('rc-1041-eb8-t1');
    });
    await waitFor(() => expect(h.current().isSuccess).toBe(true), 5000);
    expect(h.current().data?.url).toContain('rc-1041-eb8-t1_v1_norank.pdf');
    expect(h.current().failureCount).toBe(0); // reset after the successful retry
  });
});

describe('foldReleased', () => {
  it("shows the backend's released status as approved and leaves the others alone", () => {
    expect(foldReleased('released')).toBe('approved');
    expect(foldReleased('draft')).toBe('draft');
    expect(foldReleased(undefined)).toBeUndefined();
  });
});
