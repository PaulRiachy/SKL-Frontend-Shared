// C08 shell, end to end on the mock backend: boot → sign in → CMS drawer with badges (unknown keys
// hidden) → logout confirmation → back to sign-in.
import React from 'react';
import { Alert, TextInput } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import * as Keychain from 'react-native-keychain';
import { setupMockBackend, waitFor } from '../../mocks/__testutils__/mockApi';
import { DEMO_LOGINS } from '../../mocks/seed/people';
import { userStorage } from '../../store/mmkv';
import { AppRoot } from '../AppRoot';
import { createRoleDrawer } from '../createRoleDrawer';
import { createPlaceholderScreen } from '../PlaceholderScreen';

setupMockBackend();

const keychain = Keychain as unknown as typeof Keychain & { __reset: () => void };

// The app maps only some CMS keys: the others (timetable, homework…) must not appear.
const Drawer = createRoleDrawer({
  screens: {
    home: createPlaceholderScreen('home'),
    agenda: createPlaceholderScreen('agenda'),
    grades: createPlaceholderScreen('grades'),
  },
});

let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
const byId = (id: string) => renderer!.root.findAll(n => n.props.testID === id && typeof n.type !== 'string');
const has = (id: string) => renderer!.root.findAll(n => n.props.testID === id).length > 0;

beforeEach(() => {
  keychain.__reset();
  userStorage.clearAll();
});

afterEach(async () => {
  await act(async () => renderer?.unmount());
  renderer = undefined;
  jest.restoreAllMocks();
});

async function press(id: string) {
  await act(async () => {
    byId(id)[0].props.onPress();
  });
}

test('sign in reaches the CMS drawer, and logout (confirmed) returns to sign-in', async () => {
  await act(async () => {
    renderer = ReactTestRenderer.create(<AppRoot role="student" drawer={Drawer} />);
  });
  await waitFor(() => expect(has('signIn.submit')).toBe(true), 5000);

  const inputs = renderer!.root.findAllByType(TextInput);
  await act(async () => {
    inputs.find(i => i.props.testID === 'signIn.email')!.props.onChangeText(DEMO_LOGINS.student);
    inputs.find(i => i.props.testID === 'signIn.password')!.props.onChangeText('secret123');
  });
  await press('signIn.submit');

  await waitFor(() => expect(has('home.placeholder')).toBe(true), 5000);
  await waitFor(() => expect(has('drawer.item.agenda')).toBe(true), 5000);
  expect(has('drawer.item.home')).toBe(true);
  expect(has('drawer.item.grades')).toBe(true);
  expect(has('drawer.item.timetable')).toBe(false); // CMS key the app doesn't map
  await waitFor(() => expect(has('drawer.badge.agenda')).toBe(true));
  expect(has('drawer.badge.grades')).toBe(false);

  // Navigating from the drawer.
  await press('drawer.item.grades');
  await waitFor(() => expect(has('grades.placeholder')).toBe(true));

  // Logout asks first; cancelling keeps the session.
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await press('drawer.logout');
  expect(alert).toHaveBeenCalledTimes(1);
  const buttons = alert.mock.calls[0][2]!;
  expect(buttons.map(b => b.style)).toEqual(['cancel', 'destructive']);
  expect(has('drawer.logout')).toBe(true);

  await act(async () => {
    buttons[1].onPress!();
  });
  await waitFor(() => expect(has('signIn.submit')).toBe(true), 5000);
  expect(has('drawer.logout')).toBe(false);
});

test('a parent account cannot enter the student app', async () => {
  await act(async () => {
    renderer = ReactTestRenderer.create(<AppRoot role="student" drawer={Drawer} />);
  });
  await waitFor(() => expect(has('signIn.submit')).toBe(true), 5000);
  const inputs = renderer!.root.findAllByType(TextInput);
  await act(async () => {
    inputs.find(i => i.props.testID === 'signIn.email')!.props.onChangeText(DEMO_LOGINS.parent);
    inputs.find(i => i.props.testID === 'signIn.password')!.props.onChangeText('secret123');
  });
  await press('signIn.submit');
  await waitFor(() => expect(has('signIn.error')).toBe(true));
  const error = renderer!.root.findAll(n => n.props.testID === 'signIn.error')[0];
  // The error is a Callout (C13): its title text sits inside.
  const texts = error.findAll(n => typeof n.props.children === 'string').map(n => n.props.children);
  expect(texts).toContain("This account isn't a student account.");
  expect(has('home.placeholder')).toBe(false);
});
