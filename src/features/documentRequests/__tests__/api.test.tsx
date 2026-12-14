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
const LETTER: CreateDocumentRequest = { studentId: 'stu-1041', type: 'transcript', language: 'fr', purpose: ' Visa ', copies: 2 };
const create = (body: Partial<CreateDocumentRequest> = {}) =>
  api.call(endpoints.documentRequests.create, { body: { ...LETTER, ...body } });

afterEach(() => jest.restoreAllMocks());

it('all children, newest first, with the document types and pickup hours', async () => {
  await signInAs(DEMO_LOGINS.parent);
  const h = await renderHook(() => useDocumentRequests('en'));
  await waitFor(() => expect(h.current().isSuccess).toBe(true));
  const data = h.current().data!;
  expect(data.pickupHours).toBe('Mon–Fri 07:30–14:00');
  expect(data.documentTypes.map(d => [d.type, d.feePerCopy])).toEqual([
    ['schoolCertificate', 0],
    ['transcript', 5],
    ['embassyLetter', 0],
    ['transferCertificate', 5],
  ]);
  expect(data.requests.map(r => r.requestId)).toEqual(['doc-002', 'doc-001']);
  expect(data.requests[0]).toEqual({
    requestId: 'doc-002',
    studentId: 'stu-3188',
    studentName: 'Maya Haddad',
    className: 'EB6 A',
    type: 'schoolCertificate',
    language: 'ar',
    copies: 1,
    purpose: 'Ministry of Social Affairs file',
    feePerCopy: 0,
    status: 'submitted',
    requestedDate: '2026-11-12',
  });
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

it('a new request goes on top; the server sets the fee; no purpose is null', async () => {
  await signInAs(DEMO_LOGINS.parent);
  expect(await create()).toEqual({ requestId: expect.any(String), status: 'submitted', feePerCopy: 5 });
  expect((await list()).requests[0]).toMatchObject({ type: 'transcript', purpose: 'Visa', copies: 2, requestedDate: '2026-11-16', feePerCopy: 5 });
  await create({ purpose: undefined });
  expect((await list()).requests[0].purpose).toBeNull();
});

it('400 for type, language and copies outside 1–10; 403 for another child', async () => {
  await signInAs(DEMO_LOGINS.parent);
  for (const bad of [{ type: 'diploma' }, { language: 'de' }, { copies: 0 }, { copies: 11 }, { copies: 1.5 }]) {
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
