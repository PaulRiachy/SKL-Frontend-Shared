import { rememberSubjectCodes, resetSubjectCodes, subjectCodeFor, subjectInitials } from '../subjectCodes';

beforeEach(resetSubjectCodes);

describe('subjectCodeFor', () => {
  it('uses the code the server sent', () => {
    expect(subjectCodeFor('Maths', 'M')).toBe('M');
  });
  it('uses a code remembered from timetable or grades, ignoring case', () => {
    rememberSubjectCodes([{ name: 'Mathematics', code: 'M' }, { name: 'Physics', code: null }]);
    expect(subjectCodeFor('mathematics')).toBe('M');
  });
  it('falls back to initials', () => {
    expect(subjectCodeFor('Physical Education')).toBe('PE');
    expect(subjectCodeFor('History')).toBe('Hi');
    expect(subjectInitials('عربي')).toBe('عر');
  });
  it('returns an empty code for a missing name', () => {
    expect(subjectCodeFor(undefined)).toBe('');
  });
});
