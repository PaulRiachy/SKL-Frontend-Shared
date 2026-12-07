import { createQueryClient, MAX_QUERY_RETRIES, shouldRetry } from '../queryClient';
import { abortError, AppError } from '../errors';
import { keyFor, qk } from '../queryKeys';
import { endpoints } from '../endpoints';

describe('shouldRetry', () => {
  const http = (status: number) => new AppError({ kind: 'http', status });

  it.each([
    ['offline', new AppError({ kind: 'offline' }), true],
    ['timeout', new AppError({ kind: 'timeout' }), true],
    ['500', http(500), true],
    ['502', http(502), true],
    ['503', http(503), true],
    ['501 NOT_MOCKED', http(501), false],
    ['400', http(400), false],
    ['401', http(401), false],
    ['403', http(403), false],
    ['404', http(404), false],
    ['409', http(409), false],
    ['422', http(422), false],
    ['429', http(429), false],
    ['validation', new AppError({ kind: 'validation', status: 413 }), false],
    ['abort', abortError(), false],
    ['plain Error', new Error('x'), false],
  ])('%s → %s', (_label, error, expected) => {
    expect(shouldRetry(0, error)).toBe(expected);
  });

  it(`stops after ${MAX_QUERY_RETRIES} retries`, () => {
    const e = new AppError({ kind: 'offline' });
    expect(shouldRetry(MAX_QUERY_RETRIES - 1, e)).toBe(true);
    expect(shouldRetry(MAX_QUERY_RETRIES, e)).toBe(false);
  });
});

describe('createQueryClient', () => {
  it('never retries mutations and uses shouldRetry for queries', () => {
    const client = createQueryClient();
    const defaults = client.getDefaultOptions();
    expect(defaults.queries?.retry).toBe(shouldRetry);
    expect(defaults.queries?.refetchOnWindowFocus).toBe(false);
    expect(defaults.mutations?.retry).toBe(0);
  });
});

describe('query keys', () => {
  it('has a root key per module', () => {
    expect(qk.homework.all).toEqual(['homework']);
    expect(Object.keys(qk).sort()).toEqual(Object.keys(endpoints).sort());
  });

  it('builds keys from an entry, dropping undefined values', () => {
    expect(keyFor(endpoints.grades.forStudent, { path: { studentId: 's1' }, query: { termId: undefined } })).toEqual([
      'grades',
      'forStudent',
      { studentId: 's1' },
      {},
    ]);
  });

  it('starts with the module root, so invalidating the module catches it', () => {
    const key = keyFor(endpoints.homework.forStudent, { path: { studentId: 's1' } });
    expect(key.slice(0, 1)).toEqual(qk.homework.all);
    expect(qk.files.url('f1').slice(0, 1)).toEqual(qk.files.all);
  });
});
