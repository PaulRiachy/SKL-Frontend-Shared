// Blueprint C66 SettingsGroup: a switch per toggle row, links press, a failed save flips back.
import React from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { SettingsGroup } from './SettingsGroup';

it('toggle, link and info rows', async () => {
  const onChange = jest.fn();
  const onPress = jest.fn();
  await renderWithProviders(
    <SettingsGroup
      label="Notifications"
      testID="g"
      rows={[
        { kind: 'toggle', key: 'push', label: 'Push', icon: 'bell', value: true, onChange },
        { kind: 'link', key: 'lang', label: 'Language', icon: 'globe', value: 'English', onPress },
        { kind: 'info', key: 'version', label: 'Version', icon: 'info', value: '1.0' },
      ]}
    />,
  );
  expect(screen.getByRole('header', { name: 'Notifications' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('switch', { name: 'Push' }));
  expect(onChange).toHaveBeenCalledWith(false);
  await fireEvent.press(screen.getByRole('button', { name: 'Language, English' }));
  expect(onPress).toHaveBeenCalled();
  expect(screen.getByLabelText('Version, 1.0')).toBeOnTheScreen();
});

it('a rejected save flips the switch back and reports it', async () => {
  const onError = jest.fn();
  await renderWithProviders(
    <SettingsGroup
      label="Notifications"
      testID="g"
      rows={[{ kind: 'toggle', key: 'push', label: 'Push', icon: 'bell', value: true, onChange: () => Promise.reject(new Error('x')), onError }]}
    />,
  );
  await fireEvent.press(screen.getByTestId('g.push.switch'));
  await waitFor(() => expect(onError).toHaveBeenCalled());
  expect(screen.getByTestId('g.push.switch')).toBeChecked();
});
