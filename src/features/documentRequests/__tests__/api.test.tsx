// C27: §6q document requests against the mock backend (spec #101 #102, spec-screens #46 #47).
import { act } from 'react-test-renderer';
import { api } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import { AppError } from '../../../api/errors';
import { qk } from '../../../api/queryKeys';
import type { CreateDocumentRequest } from '../../../api/types/documentRequests';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { setMockScenario } from '../../../mocks/scenarios';
import { renderHook, setupMockBackend, signInAs, waitFor } from '../../../mocks/__testutils__/mockApi';
import { useCreateDocumentRequest, useDocumentRequests } from '../api';

setupMockBackend();

const list = () => api.call(endpoints.documentRequests.list, {});
const LETTER: CreateDocumentRequest = { studentId: 'stu-1041', type: 'transcript', language: 'fr', purpose: ' Visa ', copies: 2, deliveryMethod: 'pdf' };
const create = (body: Partial<CreateDocumentRequest> = {}) =>
  api.call(endpoints.documentRequests.create, { body: { ...LETTER, ...body } });

afterEach(() => jest.restoreAllMocks());

it('all children, newest first, with the document types and pickup hours', async () => {
  await signInAs(DEMO_LOGINS.parent);
  const h = await renderHook(() => useDocumentRequests('en'));
  await waitFor(() => expect(h.current().isSuccess).toBe(true));
  const data = h.current().data!;
  expect(data.pickupHours).toBe('Mon–Fri 07:30–14:00');
  expect(data.documentTypes.map(d => [d.type, d.label, d.feePerCopyUsd, d.estimatedDays])).toEqual([
    ['cert', 'School certificate', 0, 2],
    ['transcript', 'Transcript of marks', 5, 3],
    ['embassy', 'Enrolment letter for embassy', 0, 3],
    ['transfer', 'Transfer certificate', 5, 5],
  ]);
  expect(data.requests.map(r => r.id)).toEqual(['doc-002', 'doc-001']);
  expect(data.requests[0]).toEqual({
    id: 'doc-002',
    studentId: 'stu-3188',
    studentName: 'Maya Haddad',
    type: 'cert',
    typeLabel: 'School certificate',
    language: 'ar',
    copies: 1,
    deliveryMethod: 'pickup',
    purpose: 'Ministry of Social Affairs file',
    feeUsd: 0,
    status: 'submitted',
    hasReadyPdf: false,
    requestedAt: '2026-11-12T09:00:00Z',
    updatedAt: '2026-11-12T09:00:00Z',
  });
  expect(data.requests[1]).toMatchObject({ id: 'doc-001', feeUsd: 0, hasReadyPdf: true });
});

it('parents only; the empty scenario keeps the types, so a first request is possible', async () => {
  await signInAs(DEMO_LOGINS.student);
  await expect(list()).rejects.toMatchObject({ status: 403 });
  await signInAs(DEMO_LOGINS.parent);
  setMockScenario('empty');
  const data = await list();
  expect(data.requests).toEqual([]);
  expect(data.documentTypes).toHaveLength(4);
});

it('a new request goes on top and comes back whole; the server sets the fee; no purpose is left out', async () => {
  await signInAs(DEMO_LOGINS.parent);
  expect(await create()).toMatchObject({
    id: expect.any(String),
    type: 'transcript',
    typeLabel: 'Transcript of marks',
    status: 'submitted',
    feeUsd: 10,
    deliveryMethod: 'pdf',
    purpose: 'Visa',
  });
  expect((await list()).requests[0]).toMatchObject({ type: 'transcript', purpose: 'Visa', copies: 2, feeUsd: 10 });
  await create({ purpose: undefined });
  expect((await list()).requests[0]).not.toHaveProperty('purpose');
});

it('language, copies and delivery method have defaults', async () => {
  await signInAs(DEMO_LOGINS.parent);
  expect(await api.call(endpoints.documentRequests.create, { body: { studentId: 'stu-1041', type: 'cert' } })).toMatchObject({
    language: 'en',
    copies: 1,
    deliveryMethod: 'both',
  });
});

it('the download is for a ready PDF only (mock builds; the backend has no gateway route)', async () => {
  await signInAs(DEMO_LOGINS.parent);
  await expect(api.call(endpoints.documentRequests.download, { path: { requestId: 'doc-002' } })).rejects.toMatchObject({
    status: 409,
    code: 'DOCUMENT_NOT_READY',
  });
  expect(await api.call(endpoints.documentRequests.download, { path: { requestId: 'doc-001' } })).toMatchObject({
    url: expect.stringContaining('doc-001'),
  });
});

it('400 for type, language and copies outside 1–10; 403 for another child', async () => {
  await signInAs(DEMO_LOGINS.parent);
  for (const bad of [{ type: 'diploma' }, { language: 'de' }, { copies: 0 }, { copies: 11 }, { copies: 1.5 }, { deliveryMethod: 'post' }]) {
    await expect(create(bad as Partial<CreateDocumentRequest>)).rejects.toMatchObject({ status: 400 });
  }
  await expect(create({ studentId: 'stu-9999' })).rejects.toMatchObject({ status: 403, code: 'NOT_LINKED' });
  expect((await list()).requests).toHaveLength(2);
});

it('the hook refreshes the list, also when the outcome is unknown', async () => {
  await signInAs(DEMO_LOGINS.parent);
  const h = await renderHook(() => useCreateDocumentRequest());
  const invalidate = jest.spyOn(h.client, 'invalidateQueries');
  await act(async () => {
    await h.current().mutateAsync(LETTER);
  });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: qk.documentRequests.all });
  invalidate.mockClear();
  jest.spyOn(api, 'call').mockRejectedValueOnce(new AppError({ kind: 'timeout' }));
  await act(async () => {
    await h.current().mutateAsync(LETTER).catch(() => undefined);
  });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: qk.documentRequests.all });
});
