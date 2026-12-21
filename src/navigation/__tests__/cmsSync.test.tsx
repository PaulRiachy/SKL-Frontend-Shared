// ADR-070, end to end: a config as the backend sends it (labels.screens, theme.accent, sidebar []) reaches a mounted
// app; an edit shows when the app comes back to the front; sign-out gives the app's own look back.
import React from 'react';
import { Alert, AppState, Text, TextInput } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import * as Keychain from 'react-native-keychain';
import { useTranslation } from 'react-i18next';
import { endpoints } from '../../api/endpoints';
import { registerMockHandler } from '../../api/transport/mockRegistry';
import type { CmsConfigWire } from '../../api/types/config';
import { setupMockBackend, waitFor } from '../../mocks/__testutils__/mockApi';
import { DEMO_LOGINS } from '../../mocks/seed/people';
import { prefsStorage, userStorage } from '../../store/mmkv';
import { roleThemes, useTheme } from '../../theme';
import { AppRoot } from '../AppRoot';
import { createRoleDrawer } from '../createRoleDrawer';
import { createPlaceholderScreen } from '../PlaceholderScreen';

setupMockBackend();

function Probe() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return <Text testID="probe">{[t('homework.title'), colors.accent, colors.bg].join('|')}</Text>;
}
const Drawer = createRoleDrawer({
  screens: { home: Probe, homework: createPlaceholderScreen('homework'), fees: createPlaceholderScreen('fees'), grades: createPlaceholderScreen('grades') },
});

let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
const all = (id: string) => renderer!.root.findAll(n => n.props.testID === id && typeof n.type !== 'string');
const has = (id: string) => all(id).length > 0;
const probe = () => all('probe')[0].props.children;
const texts = () => renderer!.root.findAllByType(Text).map(n => n.props.children);

afterEach(async () => {
  await act(async () => renderer?.unmount());
  renderer = undefined;
  jest.restoreAllMocks();
});

test('texts, colours and hidden items follow the CMS, then an edit, then sign-out', async () => {
  (Keychain as unknown as { __reset: () => void }).__reset();
  userStorage.clearAll();
  prefsStorage.clearAll();
  let config: CmsConfigWire = {
    labels: { screens: { homework: { title: 'Assignments' }, login: { signInButton: 'Enter' } } },
    ui: { drawerVisibility: { 'drawer.fees': false } },
    // eslint-disable-next-line no-restricted-syntax -- colours as the CMS sends them
    theme: { accent: '#9f0f0f', background: '#f8fafc', surface: '#ffffff', text: '#0f172a' },
    school: { schoolName: 'Cedar School' },
    quickAccess: {},
    sidebar: [],
  };
  registerMockHandler(endpoints.config.cms, () => ({ body: config }));
  registerMockHandler(endpoints.config.cmsPublic, () => ({ body: { schoolName: 'Cedar School' } }));
  let onAppState: (s: 'active') => void = () => {};
  const listen = jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, fn) => {
    const previous = onAppState;
    onAppState = s => {
      previous(s);
      (fn as (s: string) => void)(s);
    };
    return { remove: () => {} } as never;
  });

  await act(async () => {
    renderer = ReactTestRenderer.create(<AppRoot role="student" drawer={Drawer} />);
  });
  await waitFor(() => expect(has('signIn.submit')).toBe(true), 5000);
  await waitFor(() => expect(texts()).toContain('Cedar School'));
  const inputs = renderer!.root.findAllByType(TextInput);
  await act(async () => {
    inputs.find(i => i.props.testID === 'signIn.email')!.props.onChangeText(DEMO_LOGINS.student);
    inputs.find(i => i.props.testID === 'signIn.password')!.props.onChangeText('secret123');
  });
  await act(async () => all('signIn.submit')[0].props.onPress());

  await waitFor(() => expect(probe()).toBe('Assignments|#9F0F0F|#f8fafc'), 5000);
  await waitFor(() => expect(has('drawer.item.homework')).toBe(true));
  expect(texts()).toContain('Assignments');
  expect(has('drawer.item.grades')).toBe(true);
  expect(has('drawer.item.fees')).toBe(false);

  // Saved in the CMS while the app was in the background.
  config = { ...config, labels: { screens: { homework: { title: 'Tasks' }, login: { signInButton: 'Enter' } } }, ui: {} };
  const now = Date.now();
  jest.spyOn(Date, 'now').mockReturnValue(now + 60_000);
  await act(async () => onAppState('active'));
  (Date.now as jest.Mock).mockRestore();
  await waitFor(() => expect(probe()).toContain('Tasks|'));
  await waitFor(() => expect(has('drawer.item.fees')).toBe(true));

  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await act(async () => all('drawer.logout')[0].props.onPress());
  const buttons = alert.mock.calls[0][2]!;
  await act(async () => buttons[buttons.length - 1].onPress!());
  await waitFor(() => expect(has('signIn.submit')).toBe(true), 5000);
  // The sign-in label stays; the accent is the app's own again.
  expect(all('signIn.submit')[0].props.label).toBe('Enter');
  expect(JSON.stringify(renderer!.toJSON())).toContain(roleThemes.student.light.accentFill);
  listen.mockRestore();
});
