import { parsePush } from '../payload';

describe('parsePush', () => {
  it.each([
    ['loose params', { screen: 'Homework', homeworkId: 'hw-1', title: 'x' }],
    ['params as JSON', { screen: 'Homework', params: '{"homeworkId":"hw-1"}' }],
    ['target as JSON', { target: '{"screen":"Homework","params":{"homeworkId":"hw-1"}}' }],
    ['target as an object', { target: { screen: 'Homework', params: { homeworkId: 'hw-1' } } }],
  ])('%s', (_name, data) => {
    expect(parsePush(data).target).toEqual({ screen: 'Homework', params: { homeworkId: 'hw-1' } });
  });

  it('keeps the child and the notification id out of the params', () => {
    expect(parsePush({ screen: 'Grades', studentId: 's-1', notificationId: 'n-1' })).toEqual({
      target: { screen: 'Grades', params: null },
      studentId: 's-1',
      notificationId: 'n-1',
    });
  });

  it.each([undefined, null, 'not json', '[]', {}, { target: '{bad' }, { screen: 7 }])('%p gives no target', data => {
    expect(parsePush(data)).toEqual({ target: null, studentId: null, notificationId: null });
  });
});

describe('the backend payload (API-DRIFT §9)', () => {
  it('flat strings: category and locale are not params, ids are', () => {
    const p = parsePush({ category: 'homework', screen: 'homework', locale: 'en', homeworkId: 'h1', studentId: 's1' });
    expect(p.target).toEqual({ screen: 'homework', params: { homeworkId: 'h1' } });
    expect(p.studentId).toBe('s1');
    expect(p.notificationId).toBeNull();
  });

  it('a `type` id on documentRequests stays a param', () => {
    expect(parsePush({ screen: 'documentRequests', requestId: 'r1', type: 'enrollment' }).target?.params).toEqual({
      requestId: 'r1',
      type: 'enrollment',
    });
  });

  it('a missing screen gives no target', () => {
    expect(parsePush({ category: 'chat', locale: 'en' }).target).toBeNull();
  });
});
