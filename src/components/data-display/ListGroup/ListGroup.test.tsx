// Blueprint C31 ListGroup + ListRow: label, dividers between rows only, inset to the text, trailing parts.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { palette } from '../../../theme';
import { Toggle } from '../../primitives/Toggle';
import { ListGroup } from './ListGroup';

it('renders the label and puts dividers under every row but the last', async () => {
  const onPress = jest.fn();
  await renderWithProviders(
    <ListGroup
      label="Preferences"
      rows={[
        { key: 'lang', title: 'Language', value: 'English', icon: 'book', chevron: true, onPress, testID: 'settings.language' },
        { key: 'fee', title: 'Term 1', subtitle: 'Due 1 Dec', badge: { label: 'Paid', tone: 'success' }, testID: 'fees.t1' },
      ]}
    />,
  );
  expect(screen.getByRole('header', { name: 'Preferences' })).toBeOnTheScreen();
  expect(screen.getByTestId('settings.language.content')).toHaveStyle({ borderBottomWidth: 1, borderBottomColor: palette.light.border });
  expect(screen.getByTestId('fees.t1.content')).not.toHaveStyle({ borderBottomWidth: 1 });
  await fireEvent.press(screen.getByRole('button', { name: 'Language, English' }));
  expect(onPress).toHaveBeenCalled();
  expect(screen.getByLabelText('Term 1, Due 1 Dec, Paid')).toBeOnTheScreen();
});

it('mirrors the chevron in RTL', async () => {
  await renderWithProviders(
    <ListGroup rows={[{ key: 'a', title: 'اللغة', chevron: true, onPress: () => {}, testID: 'row' }]} />,
    { language: 'ar' },
  );
  expect(screen.getByTestId('row.chevron', { includeHiddenElements: true })).toHaveStyle({ transform: [{ scaleX: -1 }] });
});

it('keeps a trailing Toggle reachable for screen readers', async () => {
  await renderWithProviders(
    <ListGroup
      rows={[{ key: 'hw', title: 'Homework', trailing: <Toggle value accessibilityLabel="Homework alerts" onChange={() => {}} /> }]}
    />,
  );
  expect(screen.getByRole('switch', { name: 'Homework alerts' })).toBeOnTheScreen();
});

it('a disabled row does not fire', async () => {
  const onPress = jest.fn();
  await renderWithProviders(<ListGroup rows={[{ key: 'a', title: 'Locked', onPress, disabled: true }]} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Locked' }));
  expect(onPress).not.toHaveBeenCalled();
});
