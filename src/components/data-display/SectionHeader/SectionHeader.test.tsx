// Blueprint C32 SectionHeader: count, danger tone, hint, action link.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { palette } from '../../../theme';
import { SectionHeader } from './SectionHeader';

it('shows the title with its count as a header, and a hint', async () => {
  await renderWithProviders(<SectionHeader title="Missing" count={2} tone="danger" hint="This week" />);
  const title = screen.getByRole('header', { name: 'Missing · 2' });
  expect(title).toHaveStyle({ color: palette.light.dangerOn });
  expect(screen.getByText('This week')).toBeOnTheScreen();
});

it('fires the action link instead of the hint', async () => {
  const onPress = jest.fn();
  await renderWithProviders(
    <SectionHeader title="By subject" hint="ignored" action={{ label: 'See all', onPress, testID: 'grades.seeAll' }} />,
  );
  expect(screen.queryByText('ignored')).toBeNull();
  await fireEvent.press(screen.getByRole('link', { name: 'See all' }));
  expect(onPress).toHaveBeenCalled();
});
