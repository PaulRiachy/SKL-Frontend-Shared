// The backend sends null for what the school has not recorded: contacts, phone, address, attendance rate, term average.
import React from 'react';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import type { StudentProfile } from '../../../api/types/profiles';
import { Details } from '../screens/StudentProfileScreen';

jest.mock('../../../auth/AuthProvider', () => ({
  ...jest.requireActual('../../../auth/AuthProvider'),
  useAuth: () => ({ user: { studentId: 'stu-1' } }),
}));
jest.mock('../../../hooks/useRole', () => ({ ...jest.requireActual('../../../hooks/useRole'), useRole: () => 'student' }));
jest.mock('../../config/api', () => ({ useCmsConfig: () => ({ data: undefined }) }));
jest.mock('../../home/api', () => ({ useStudentHome: () => ({ data: undefined }) }));

const sparse: StudentProfile = {
  fullName: 'Test Student',
  studentNo: 'SKL-TEST-001',
  class: 'EB9 B (Test)',
  homeroom: 'Test Teacher Parent',
  termAverage: null,
  attendanceRate: null,
  officialExam: null,
  email: 'student@skl.test',
  phone: null,
  contacts: null,
  address: null,
};

it('renders a profile where contacts, phone, address and attendance are null', async () => {
  await renderWithProviders(<Details d={sparse} />);
  expect(screen.getByTestId('profile.personal')).toBeOnTheScreen();
  expect(screen.getByTestId('profile.noContacts')).toBeOnTheScreen();
  expect(screen.queryByText('Attendance')).toBeNull();
});
