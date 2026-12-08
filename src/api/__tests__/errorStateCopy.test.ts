// Blueprint C48 copy: offline / no access / server titles, the traceId only for 5xx, never a raw code.
import { AppError, errorStateCopy } from '../errors';

it('offline → "Check your connection"', () => {
  expect(errorStateCopy(new AppError({ kind: 'offline' }))).toEqual({
    kind: 'offline',
    titleKey: 'states.error.offlineTitle',
    messageKey: 'errors.NETWORK',
  });
});

it('403 → no access, with the code body when the code is known', () => {
  expect(errorStateCopy(new AppError({ kind: 'http', status: 403 }))).toMatchObject({
    kind: 'forbidden',
    titleKey: 'states.error.forbiddenTitle',
    messageKey: 'states.error.forbiddenBody',
  });
  expect(errorStateCopy(new AppError({ kind: 'http', status: 403, code: 'NOT_LINKED' }))).toMatchObject({
    kind: 'forbidden',
    messageKey: 'errors.NOT_LINKED',
  });
});

it('5xx → server title and the traceId as the reference', () => {
  const copy = errorStateCopy(new AppError({ kind: 'http', status: 503, traceId: '00-abc-01' }));
  expect(copy).toEqual({ kind: 'server', titleKey: 'states.error.serverTitle', messageKey: 'errors.SERVER', reference: '00-abc-01' });
});

it('other errors → generic title, mapped body, no reference', () => {
  const copy = errorStateCopy(new AppError({ kind: 'http', status: 404, traceId: 'x' }));
  expect(copy).toEqual({ kind: 'generic', titleKey: 'errors.titleGeneric', messageKey: 'errors.NOT_FOUND' });
  expect(errorStateCopy(new Error('boom'))).toMatchObject({ titleKey: 'errors.titleGeneric', messageKey: 'errors.UNKNOWN' });
});
