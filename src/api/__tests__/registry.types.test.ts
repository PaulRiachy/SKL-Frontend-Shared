// Type-level tests for the registry and api.call. Checked by `npm run typecheck` (the Student tsconfig
// includes ../SKL-Frontend-Shared/src). Each `@ts-expect-error` fails the typecheck if the line compiles.
// The functions are never run: Jest only checks that this file loads.
import { api } from '../client';
import { def } from '../def';
import type { CallArgs, NoBody, PathParams, QueryKeys, ReqOf, ResOf } from '../def';
import { endpoints } from '../endpoints';
import type { FileLink } from '../types/files';
import type { LoginResponse } from '../types/auth';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
function assertType<T extends true>(): T | undefined {
  return undefined;
}

// ---- template-literal helpers ------------------------------------------------------------------
assertType<Equal<PathParams<'/students/{studentId}/grades/{subjectId}?termId='>, 'studentId' | 'subjectId'>>();
assertType<Equal<PathParams<'/classes/{classId}/lessons/{date}/{period}'>, 'classId' | 'date' | 'period'>>();
assertType<Equal<PathParams<'/help'>, never>>();
assertType<Equal<QueryKeys<'/cms/config?role=&locale='>, 'role' | 'locale'>>();
assertType<Equal<QueryKeys<'/conversations/{id}/messages?before=&after=&limit='>, 'before' | 'after' | 'limit'>>();
assertType<Equal<QueryKeys<'/assessments/{id}/export?format=csv'>, 'format'>>();
assertType<Equal<QueryKeys<'/help'>, never>>();

// ---- inferred defaults ---------------------------------------------------------------------------
export const getNoQuery = def()({ method: 'GET', path: '/x/{id}', live: false });
assertType<Equal<ReqOf<typeof getNoQuery>, NoBody>>();
assertType<Equal<ResOf<typeof endpoints.files.get>, FileLink>>();
assertType<Equal<ResOf<typeof endpoints.auth.login>, LoginResponse>>();
assertType<Equal<ResOf<typeof endpoints.auth.logout>, void>>();
export const untypedRes = def()({ method: 'GET', path: '/y', live: false });
assertType<Equal<ResOf<typeof untypedRes>, unknown>>(); // an entry without types
assertType<Equal<ResOf<typeof endpoints.notifications.markAllRead>, void>>();
assertType<Equal<CallArgs<typeof endpoints.help.get>, CallArgs<typeof endpoints.help.get>>>();

export async function typeCases(signal: AbortSignal): Promise<unknown[]> {
  // OK calls
  await api.call(endpoints.homework.forStudent, { path: { studentId: 's1' }, query: { termId: 't1' } });
  await api.call(endpoints.homework.forStudent, { path: { studentId: 's1' } });
  await api.call(endpoints.lessonLog.save, { path: { classId: 'c', date: '2026-11-16', period: 3 }, body: { chapter: 'Ch.4', covered: 'Thales' } });
  await api.call(endpoints.help.get);
  await api.call(endpoints.help.get, { signal });
  await api.call(endpoints.notifications.markAllRead);
  await api.call(endpoints.notifications.markRead, { path: { id: 'n1' } });
  await api.call(endpoints.messaging.send, { path: { id: 'c1' }, body: { text: 'hi' }, idempotencyKey: 'k' });
  const link: FileLink = await api.call(endpoints.files.get, { path: { fileId: 'f1' } });
  const session = await api.call(endpoints.auth.login, {
    body: { email: 'a@b.c', password: 'secret1', device: { pushToken: '', platform: 'android', locale: 'en' } },
  });

  // @ts-expect-error missing path param
  await api.call(endpoints.homework.forStudent, { path: {} });
  // @ts-expect-error missing args object entirely (path is required)
  await api.call(endpoints.homework.forStudent);
  // @ts-expect-error unknown path param
  await api.call(endpoints.homework.forStudent, { path: { studentId: 's1', extra: 'x' } });
  // @ts-expect-error body on a GET
  await api.call(endpoints.help.get, { body: {} });
  // @ts-expect-error query key not in the spec hint
  await api.call(endpoints.homework.forStudent, { path: { studentId: 's1' }, query: { page: 1 } });
  // @ts-expect-error query on an endpoint without a query hint
  await api.call(endpoints.help.get, { query: { x: 1 } });
  // @ts-expect-error a Todo POST still needs its body
  await api.call(endpoints.homework.create);
  // @ts-expect-error a NoBody POST takes no body
  await api.call(endpoints.notifications.markAllRead, { body: {} });
  // @ts-expect-error typed body: wrong field
  await api.call(endpoints.auth.refresh, { body: { token: 'x' } });
  // @ts-expect-error idempotencyKey is not a GET option
  await api.call(endpoints.help.get, { idempotencyKey: 'k' });

  return [link, session.user.roles];
}

describe('registry types', () => {
  it('compiles (checked by npm run typecheck)', () => {
    expect(typeof typeCases).toBe('function');
  });
});
