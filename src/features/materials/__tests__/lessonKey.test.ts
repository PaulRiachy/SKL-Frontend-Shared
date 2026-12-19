import { lessonKey } from '../lessonKey';

const base = { date: '2026-12-18', subject: 'Mathematics', subjectId: 'subj-1' };

it('uses the lesson id when the server sends one', () => {
  expect(lessonKey({ ...base, lessonId: 'les-1', period: 2 })).toBe('les-1');
});

it('falls back to day + subject (+ period) when the lesson id is left out', () => {
  expect(lessonKey({ ...base })).toBe('2026-12-18:subj-1:');
  expect(lessonKey({ ...base, lessonId: null, period: 3 })).toBe('2026-12-18:subj-1:3');
  expect(lessonKey({ date: '2026-12-18', subject: 'Maths' })).toBe('2026-12-18:Maths:');
});
