// Notification targets → drawer keys (ADR-017) and the reset-password deep link.
import { createLinking, RESET_PASSWORD_PATH, routeForTarget } from '../linking';

describe('routeForTarget', () => {
  it.each([
    ['Grades', 'grades'],
    ['Homework', 'homework'],
    ['Exams', 'examTimetable'],
    ['Announcements', 'news'],
    ['ReportCards', 'reportCards'],
    ['report-cards', 'reportCards'],
    ['Materials', 'materials'],
  ])('%s → %s', (screen, name) => {
    expect(routeForTarget({ screen, params: null })).toEqual({ name });
  });

  it('keeps params', () => {
    expect(routeForTarget({ screen: 'Homework', params: { homeworkId: 'hw-1' } })).toEqual({
      name: 'homework',
      params: { homeworkId: 'hw-1' },
    });
  });

  it.each([
    ['homework', 'homeworkReview'],
    ['grades', 'gradebook'],
    ['exams', 'exams'],
    ['invigilations', 'examTimetable'],
    ['swap-requests', 'examTimetable'],
  ])('teacher: %s → %s', (screen, name) => {
    expect(routeForTarget({ screen, params: null }, 'teacher')).toEqual({ name });
  });

  it('parent: documentRequests → documents, permissionSlips → slips; students keep exams → examTimetable', () => {
    expect(routeForTarget({ screen: 'documentRequests', params: null }, 'parent')).toEqual({ name: 'documents' });
    expect(routeForTarget({ screen: 'permissionSlips', params: null }, 'parent')).toEqual({ name: 'slips' });
    expect(routeForTarget({ screen: 'exams', params: null }, 'student')).toEqual({ name: 'examTimetable' });
  });

  it('unknown or missing → null', () => {
    expect(routeForTarget({ screen: 'Nowhere', params: null })).toBeNull();
    expect(routeForTarget(undefined)).toBeNull();
  });
});

describe('createLinking', () => {
  it('maps the reset link to auth/signIn', () => {
    const linking = createLinking('skl-student');
    expect(linking.prefixes).toEqual(['skl-student://']);
    expect(linking.config?.screens).toEqual({ auth: { screens: { signIn: RESET_PASSWORD_PATH } } });
  });
});
