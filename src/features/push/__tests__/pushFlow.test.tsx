// C39 end to end on the mock backend: registration, foreground pushes, taps in every app state, sign-out.
import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import * as Keychain from 'react-native-keychain';
import notifee from 'react-native-notify-kit';
import * as messaging from '@react-native-firebase/messaging';
import { useRoute } from '@react-navigation/native';
import { onlineManager } from '@tanstack/react-query';
import { useAuth, type AuthContextValue } from '../../../auth/AuthProvider';
import { useActiveChild } from '../../../hooks/useActiveChild';
import { i18n, initI18n } from '../../../i18n';
import { db, find } from '../../../mocks/db';
import { setupMockBackend, waitFor } from '../../../mocks/__testutils__/mockApi';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { AppRoot } from '../../../navigation/AppRoot';
import { createRoleDrawer } from '../../../navigation/createRoleDrawer';
import { prefs, userStorage } from '../../../store/mmkv';
import { registerPushBackground } from '../background';
import { roleThemes } from '../../../theme/roleThemes';
import { clearTap } from '../tapInbox';

jest.setTimeout(20_000);
setupMockBackend();

type Emitter = { __emit: (name: string, payload: unknown) => unknown };
const fcm = messaging as unknown as Emitter & Record<'getToken' | 'deleteToken' | 'getInitialNotification', jest.Mock>;
const kit = jest.requireMock('react-native-notify-kit') as Emitter;
const display = notifee.displayNotification as jest.Mock;
const keychain = Keychain as unknown as typeof Keychain & { __reset: () => void };

let auth: AuthContextValue;
let opened: { key: string; params: unknown; child?: string } | null;

function probe(key: string) {
  return function Probe() {
    const { params } = useRoute();
    const { studentId } = useActiveChild();
    auth = useAuth();
    opened = { key, params, child: studentId };
    return <Text>{key}</Text>;
  };
}
const screens = { home: probe('home'), homework: probe('homework'), grades: probe('grades'), notifications: probe('notifications') };
const Inner = { student: createRoleDrawer({ screens }), parent: createRoleDrawer({ screens, childSwitcher: true }) };

let renderer: ReactTestRenderer.ReactTestRenderer | undefined;

async function mountApp(role: 'student' | 'parent' = 'student') {
  const Drawer = Inner[role];
  await act(async () => {
    renderer = ReactTestRenderer.create(<AppRoot role={role} drawer={Drawer} />);
  });
  await waitFor(() => expect(renderer!.root.findAll(n => n.props.testID === 'signIn.submit').length).toBeGreaterThan(0), 5000);
}

async function signIn(email: string) {
  const inputs = renderer!.root.findAll(n => typeof n.type !== 'string' && typeof n.props.onChangeText === 'function');
  await act(async () => {
    inputs.find(i => i.props.testID === 'signIn.email')!.props.onChangeText(email);
    inputs.find(i => i.props.testID === 'signIn.password')!.props.onChangeText('secret123');
  });
  await act(async () => {
    renderer!.root.findAll(n => n.props.testID === 'signIn.submit' && typeof n.type !== 'string')[0].props.onPress();
  });
  await waitFor(() => expect(opened).not.toBeNull(), 5000);
}

const tokens = () => db.devices.map(d => d.pushToken);
const tapOpened = (id: string, data: object) => act(async () => {
    fcm.__emit('opened', { messageId: id, data, notification: { title: 'T' } });
  });

beforeEach(() => {
  keychain.__reset();
  userStorage.clearAll();
  prefs.remove('lastPushTap');
  prefs.remove('pushTokenStale');
  initI18n('en');
  opened = null;
  clearTap();
  jest.spyOn(console, 'info').mockImplementation(() => undefined);
  jest.clearAllMocks();
});

afterEach(async () => {
  await act(async () => renderer?.unmount());
  renderer = undefined;
  onlineManager.setOnline(true);
});

describe('device registration', () => {
  it('signs in with the token; registers again on a new token and on a language change', async () => {
    await mountApp();
    expect(fcm.getToken).not.toHaveBeenCalled(); // no token while signed out
    await signIn(DEMO_LOGINS.student);
    await waitFor(() => expect(tokens()[0]).toMatch(/^fcm-/));
    await waitFor(() => expect(fcm.getToken).toHaveBeenCalledTimes(2)); // login, then PushProvider
    fcm.getToken.mockResolvedValueOnce('rotated');
    await act(async () => {
      fcm.__emit('token', 'rotated');
    });
    await waitFor(() => expect(tokens()).toEqual(['rotated']));
    await act(async () => {
      await i18n.changeLanguage('fr');
    });
    await waitFor(() => expect(db.devices[0].locale).toBe('fr'));
  });

  it('403 DEVICE_FORBIDDEN at login: a new token, one retry', async () => {
    const taken = (await fcm.getToken()) as string;
    db.devices.push({ userId: 'u-201', familyId: 'f', pushToken: taken, platform: 'android', locale: 'en' });
    await mountApp();
    await signIn(DEMO_LOGINS.student);
    await waitFor(() => expect(db.devices.find(d => d.userId === 'u-1041')?.pushToken).toMatch(/^fcm-/));
    expect(db.devices.find(d => d.userId === 'u-1041')?.pushToken).not.toBe(taken);
    expect(fcm.deleteToken).toHaveBeenCalledTimes(1);
  });

  it('offline: sent on reconnect', async () => {
    await mountApp();
    fcm.getToken.mockRejectedValueOnce(new Error('offline')).mockRejectedValueOnce(new Error('offline'));
    await signIn(DEMO_LOGINS.student);
    await waitFor(() => expect(fcm.getToken).toHaveBeenCalledTimes(2)); // login, then PushProvider
    expect(tokens()).toEqual([null]);
    await act(async () => {
      onlineManager.setOnline(false);
      onlineManager.setOnline(true);
    });
    await waitFor(() => expect(tokens()[0]).toMatch(/^fcm-/));
  });

  it('signing out deletes the token and the notifications; a failed deletion is retried', async () => {
    await mountApp();
    await signIn(DEMO_LOGINS.student);
    await waitFor(() => expect(tokens()[0]).toMatch(/^fcm-/));
    fcm.deleteToken.mockRejectedValueOnce(new Error('offline'));
    await act(async () => auth.signOut());
    await waitFor(() => expect(fcm.deleteToken).toHaveBeenCalledTimes(1));
    expect(notifee.cancelAllNotifications).toHaveBeenCalled();
    expect(prefs.get('pushTokenStale')).toBe('on');
    await act(async () => renderer?.unmount());
    await mountApp(); // next start, signed out
    await waitFor(() => expect(prefs.get('pushTokenStale')).toBeUndefined());
    expect(fcm.deleteToken).toHaveBeenCalledTimes(2);
  });
});

describe('pushes and taps', () => {
  it('foreground: shown with its channel, and a tap opens the target', async () => {
    await mountApp();
    await signIn(DEMO_LOGINS.student);
    const data = { screen: 'Homework', homeworkId: 'hw-1' };
    await act(async () => {
      fcm.__emit('message', { messageId: 'm-1', data, notification: { title: 'New homework', body: 'Maths' } });
    });
    await waitFor(() => expect(display).toHaveBeenCalledWith(expect.objectContaining({ id: 'm-1', title: 'New homework', data })));
    expect(display.mock.calls[0][0].android.channelId).toBe('general');
    await act(async () => {
      kit.__emit('foreground', { type: 1, detail: { notification: { id: 'm-1', data } } });
    });
    await waitFor(() => expect(opened).toMatchObject({ key: 'homework', params: { homeworkId: 'hw-1' } }));
  });

  it('background: opens once; an unknown screen opens Notifications', async () => {
    await mountApp();
    await signIn(DEMO_LOGINS.student);
    await tapOpened('m-2', { screen: 'Grades' });
    await waitFor(() => expect(opened?.key).toBe('grades'));
    await tapOpened('m-3', { screen: 'Spaceship' });
    await waitFor(() => expect(opened?.key).toBe('notifications'));
    opened = null;
    await tapOpened('m-3', { screen: 'Grades' });
    expect(opened).toBeNull();
  });

  it('closed and signed out: the tap waits for sign-in', async () => {
    fcm.getInitialNotification.mockResolvedValueOnce({ messageId: 'm-4', data: { screen: 'Grades' }, notification: {} });
    await mountApp();
    expect(opened).toBeNull();
    await signIn(DEMO_LOGINS.student);
    await waitFor(() => expect(opened?.key).toBe('grades'));
  });

  it('parent: switches to the child first; a child that is not linked opens Notifications', async () => {
    await mountApp('parent');
    await signIn(DEMO_LOGINS.parent);
    await waitFor(() => expect(opened?.child).toBeDefined(), 5000);
    const active = opened!.child;
    const other = find.childrenOf('u-201').find(l => l.studentId !== active)!.studentId;
    await tapOpened('p-1', { screen: 'Grades', studentId: other });
    await waitFor(() => expect(opened).toMatchObject({ key: 'grades', child: other }));
    await tapOpened('p-2', { screen: 'Grades', studentId: 'stu-unknown' });
    await waitFor(() => expect(opened?.key).toBe('notifications'));
  });

  it('data-only push in the background: we show it; one with a notification block, the system does', async () => {
    registerPushBackground('student');
    await fcm.__emit('background', { messageId: 'b-1', data: { screen: 'Messages', title: 'Ms. Khoury', body: 'Hello' } });
    expect(display).toHaveBeenCalledWith(expect.objectContaining({ id: 'b-1', title: 'Ms. Khoury' }));
    expect(display.mock.calls[0][0].android).toMatchObject({ channelId: 'messages', color: roleThemes.student.light.accent });
    await fcm.__emit('background', { messageId: 'b-2', data: {}, notification: { title: 'x' } });
    expect(display).toHaveBeenCalledTimes(1);
  });
});
