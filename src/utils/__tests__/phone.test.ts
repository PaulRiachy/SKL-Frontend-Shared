import { formatPhone, normalizePhone } from '../phone';

it('normalizePhone gives E.164 or null', () => {
  expect(normalizePhone('+961 70 204 041')).toBe('+96170204041');
  expect(normalizePhone('+961-3-445.908')).toBe('+9613445908');
  expect(normalizePhone('70 204 041')).toBeNull();
  expect(normalizePhone('+961 70 abc')).toBeNull();
  expect(normalizePhone('')).toBeNull();
});

it('formatPhone groups Lebanese numbers and leaves the rest', () => {
  expect(formatPhone('+96170204041')).toBe('+961 70 204 041');
  expect(formatPhone('+9613445908')).toBe('+961 3 445 908');
  expect(formatPhone('+9611200450')).toBe('+961 1 200 450');
  expect(formatPhone('+33612345678')).toBe('+33612345678');
});
