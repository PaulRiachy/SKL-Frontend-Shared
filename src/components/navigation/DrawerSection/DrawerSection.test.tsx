// Blueprint C11 DrawerSection: caps label as a header, or a divider only.
import React from 'react';
import { screen } from '@testing-library/react-native';
import { Text } from '../../primitives/Text';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { DrawerSection } from './DrawerSection';

it('shows its label as a header above the rows', async () => {
  await renderWithProviders(
    <DrawerSection label="Academics" testID="s">
      <Text>Row</Text>
    </DrawerSection>,
  );
  expect(screen.getByRole('header', { name: 'Academics' })).toBeOnTheScreen();
  expect(screen.queryByTestId('s.divider')).toBeNull();
});

it('draws a divider when asked, without a label', async () => {
  await renderWithProviders(
    <DrawerSection divider testID="s">
      <Text>Row</Text>
    </DrawerSection>,
  );
  expect(screen.getByTestId('s.divider')).toBeOnTheScreen();
  expect(screen.queryByRole('header')).toBeNull();
});
