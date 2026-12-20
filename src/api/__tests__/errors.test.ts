import { abortError, AppError, errorMessageKey, fieldErrors, fromResponse, isAbortError, isAppError } from '../errors';
import en from '../../i18n/en.json';

describe('fromResponse (ProblemDetails → AppError)', () => {
  it('maps a ProblemDetails body', () => {
    const e = fromResponse(
      409,
      JSON.stringify({ status: 409, code: 'ALREADY_SUBMITTED', title: 'Already submitted', traceId: 't-1' }),
      { 'content-type': 'application/problem+json' },
    );
    expect(e).toMatchObject({ kind: 'http', status: 409, code: 'ALREADY_SUBMITTED', title: 'Already submitted', traceId: 't-1' });
    expect(isAppError(e)).toBe(true);
    expect(e).toBeInstanceOf(Error);
  });

  it('keeps validation errors, normalising single strings to arrays', () => {
    const e = fromResponse(400, JSON.stringify({ errors: { email: ['Invalid'], phone: 'Required' } }));
    expect(e.errors).toEqual({ email: ['Invalid'], phone: ['Required'] });
  });

  it('survives an HTML 502 from a proxy', () => {
    const e = fromResponse(502, '<html><body>Bad gateway</body></html>', { 'content-type': 'text/html' });
    expect(e).toMatchObject({ kind: 'http', status: 502, code: undefined });
  });

  it('survives an empty body and a body without code', () => {
    expect(fromResponse(404, '')).toMatchObject({ status: 404, code: undefined });
    expect(fromResponse(500, JSON.stringify({ title: 'Oops' }))).toMatchObject({ status: 500, title: 'Oops' });
  });

  it('reads the trace id from a header when the body has none', () => {
    expect(fromResponse(500, '', { 'x-trace-id': 'abc' }).traceId).toBe('abc');
  });

  it('ignores a JSON array body', () => {
    expect(fromResponse(400, '[1,2]')).toMatchObject({ status: 400, code: undefined });
  });
});

describe('errorMessageKey', () => {
  const http = (status: number, code?: string) => new AppError({ kind: 'http', status, code });

  it.each([
    [new AppError({ kind: 'offline' }), 'errors.NETWORK'],
    [new AppError({ kind: 'timeout' }), 'errors.TIMEOUT'],
    [new AppError({ kind: 'unknown' }), 'errors.UNKNOWN'],
    [http(403, 'NOT_LINKED'), 'errors.NOT_LINKED'],
    [http(409, 'ALREADY_SUBMITTED'), 'errors.ALREADY_SUBMITTED'],
    [http(403, 'SOME_NEW_CODE'), 'errors.FORBIDDEN'],
    [http(401, 'SESSION_EXPIRED'), 'errors.UNAUTHORIZED'],
    [http(404), 'errors.NOT_FOUND'],
    [http(400), 'errors.VALIDATION'],
    [http(422), 'errors.VALIDATION'],
    [http(429), 'errors.RATE_LIMITED'],
    [http(500), 'errors.SERVER'],
    [http(503), 'errors.SERVER'],
    [http(418), 'errors.UNKNOWN'],
    [http(413), 'errors.FILE_TOO_LARGE'],
    [http(415), 'errors.FILE_TYPE_NOT_ALLOWED'],
    [new AppError({ kind: 'validation', status: 413, code: 'FILE_TOO_LARGE' }), 'errors.FILE_TOO_LARGE'],
    [new AppError({ kind: 'http', status: 400, detail: 'File size exceeds the 10 MB limit.' }), 'errors.FILE_TOO_LARGE'],
    [new AppError({ kind: 'http', status: 400, detail: 'Only JPG, PNG, PDF, and MP4 files are accepted.' }), 'errors.FILE_TYPE_NOT_ALLOWED'],
    [new Error('plain'), 'errors.UNKNOWN'],
    ['string', 'errors.UNKNOWN'],
  ])('%o → %s', (err, key) => {
    expect(errorMessageKey(err)).toBe(key);
  });

  it('only returns keys that exist in en.json', () => {
    const codes = ['NETWORK', 'TIMEOUT', 'UNKNOWN', 'SERVER', 'FORBIDDEN', 'NOT_FOUND', 'VALIDATION', 'RATE_LIMITED', 'UNAUTHORIZED'];
    for (const c of codes) {
      expect(en.errors).toHaveProperty(c);
    }
  });
});

describe('abort errors', () => {
  it('are recognised by name, not as AppErrors', () => {
    const e = abortError();
    expect(isAbortError(e)).toBe(true);
    expect(isAppError(e)).toBe(false);
  });
});

describe('fieldErrors (C40)', () => {
  const fields = { phone: ['Use +961'] };
  it('reads the field errors of a 400 INVALID_FIELDS and of a 422', () => {
    expect(fieldErrors(new AppError({ kind: 'http', status: 400, code: 'INVALID_FIELDS', errors: fields }))).toEqual(fields);
    expect(fieldErrors(new AppError({ kind: 'http', status: 422, errors: fields }))).toEqual(fields);
  });
  it('is undefined for any other error', () => {
    expect(fieldErrors(new AppError({ kind: 'http', status: 500, errors: fields }))).toBeUndefined();
    expect(fieldErrors(new AppError({ kind: 'http', status: 400 }))).toBeUndefined();
    expect(fieldErrors(new Error('x'))).toBeUndefined();
  });
  it('INVALID_FIELDS and the new codes have their own message', () => {
    expect(errorMessageKey(new AppError({ kind: 'http', status: 400, code: 'INVALID_FIELDS' }))).toBe('errors.INVALID_FIELDS');
    expect(errorMessageKey(new AppError({ kind: 'http', status: 503, code: 'ACADEMIC_CONFIGURATION_UNAVAILABLE' }))).toBe(
      'errors.ACADEMIC_CONFIGURATION_UNAVAILABLE',
    );
  });
});
