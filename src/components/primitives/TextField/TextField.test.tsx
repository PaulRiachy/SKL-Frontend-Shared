// Blueprint C14 TextField: change, error, read-only (lock, not editable), password show/hide, LTR values.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { palette } from '../../../theme';
import { TextField, type TextFieldHandle } from './TextField';

it('reports changes and keeps the testID on the input', async () => {
  const onChange = jest.fn();
  await renderWithProviders(<TextField label="Phone" value="" onChange={onChange} type="phone" testID="profile.phone" />);
  await fireEvent.changeText(screen.getByTestId('profile.phone'), '+961 3 123 456');
  expect(onChange).toHaveBeenCalledWith('+961 3 123 456');
  expect(screen.getByTestId('profile.phone')).toHaveProp('keyboardType', 'phone-pad');
  expect(screen.getByTestId('profile.phone')).toHaveStyle({ writingDirection: 'ltr' });
});

it('shows the error message and a danger border', async () => {
  await renderWithProviders(<TextField label="Email" value="x" onChange={() => {}} error="Enter a valid email" testID="f" />);
  expect(screen.getByTestId('f.error')).toHaveTextContent('Enter a valid email');
  expect(screen.getByTestId('f.box')).toHaveStyle({ borderColor: palette.light.danger });
});

it('read-only: not editable, grey fill and a lock icon', async () => {
  await renderWithProviders(<TextField label="Name" value="Omar Haddad" onChange={() => {}} readOnly testID="profile.name" />);
  // Plain text that wraps, not an input: nothing to type into and the full value stays readable.
  expect(screen.getByTestId('profile.name')).not.toHaveProp('onChangeText');
  expect(screen.getByLabelText('Name, Omar Haddad')).toBeOnTheScreen();
  expect(screen.getByTestId('profile.name.box')).toHaveStyle({ backgroundColor: palette.light.bg });
  expect(screen.getByTestId('profile.name.lock', { includeHiddenElements: true })).toBeOnTheScreen();
});

it('password: hidden by default, the eye button reveals it', async () => {
  await renderWithProviders(<TextField label="Password" value="secret1" onChange={() => {}} type="password" testID="pw" />);
  expect(screen.getByTestId('pw')).toHaveProp('secureTextEntry', true);
  await fireEvent.press(screen.getByRole('button', { name: 'Show password, Password' }));
  expect(screen.getByTestId('pw')).toHaveProp('secureTextEntry', false);
  expect(screen.getByRole('button', { name: 'Hide password, Password' })).toBeOnTheScreen();
});

it('translates the requirement and the password button in French', async () => {
  await renderWithProviders(
    <TextField label="Mot de passe" value="" onChange={() => {}} type="password" requirement="required" />,
    { language: 'fr' },
  );
  expect(screen.getByText('· Obligatoire', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Afficher le mot de passe, Mot de passe' })).toBeOnTheScreen();
});

it('the ref reaches the input, so "next" can move between fields (C22)', async () => {
  const ref = React.createRef<TextFieldHandle>();
  await renderWithProviders(<TextField ref={ref} label="New password" value="" onChange={() => {}} type="password" />);
  expect(typeof ref.current?.focus).toBe('function');
});
