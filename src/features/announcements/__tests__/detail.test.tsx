// P65 announcement detail: the post passed by the list shows whole; an id the feed doesn't have says so.
import React from 'react';
import { screen, waitFor } from '@testing-library/react-native';
import type { Announcement } from '../../../api/types/announcements';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { setupMockBackend, signInAs } from '../../../mocks/__testutils__/mockApi';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { AnnouncementDetailScreen } from '../screens/AnnouncementDetailScreen';

let mockParams: { id: string; announcement?: Announcement } = { id: 'x' };
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useRoute: () => ({ params: mockParams }),
  useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn(), canGoBack: () => true }),
}));

jest.mock('../../../hooks/useStudentScope', () => ({ useStudentScope: () => ({ studentId: undefined }) }));

setupMockBackend();

const post: Announcement = {
  id: 'ann-test',
  by: { name: 'Ms. Khoury', detail: 'Maths EB9 B' },
  scope: 'class',
  tag: null,
  isHighlighted: false,
  title: 'Detail title',
  body: 'The whole body, not three lines.',
  attachments: [],
  status: 'published',
  at: '2026-11-16T07:21:00Z',
  audienceLabel: null,
};

it('shows the post it was given, in full', async () => {
  await signInAs(DEMO_LOGINS.student);
  mockParams = { id: post.id, announcement: post };
  await renderWithProviders(<AnnouncementDetailScreen />, { navigation: true });
  expect(await screen.findByText('Detail title')).toBeOnTheScreen();
  expect(screen.getByText('The whole body, not three lines.')).toBeOnTheScreen();
});

it('an id that is not in the feed ends on the "not available" state', async () => {
  await signInAs(DEMO_LOGINS.student);
  mockParams = { id: 'does-not-exist' };
  await renderWithProviders(<AnnouncementDetailScreen />, { navigation: true });
  await waitFor(() => expect(screen.getByTestId('newsDetail.missing')).toBeOnTheScreen(), { timeout: 8000 });
});
