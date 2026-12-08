// C13 flows on the mock backend, through the real AppRoot (as shell.test.tsx): sign-in validation and
// errors, the forgot / reset sheet, Home tiles and cards opening their drawer keys, and a notification tap
// marking the row read and opening its target. Device behaviour (gestures, RTL) is covered by Detox.
import React from 'react';
import { TextInput } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import * as Keychain from 'react-native-keychain';
import { setupMockBackend, waitFor } from '../../mocks/__testutils__/mockApi';
import { db } from '../../mocks/db';
import { DEMO_LOGINS } from '../../mocks/seed/people';
import { setMockScenario } from '../../mocks/scenarios';
import { userStorage } from '../../store/mmkv';
import { AppRoot } from '../../navigation/AppRoot';
import { createRoleDrawer } from '../../navigation/createRoleDrawer';
import { createPlaceholderScreen } from '../../navigation/PlaceholderScreen';
import { StudentHomeScreen } from '../home/screens/StudentHomeScreen';
import { NotificationsScreen } from '../notifications/screens/NotificationsScreen';

jest.mock('@gorhom/bottom-sheet', () => ({
  ...require('@gorhom/bottom-sheet/mock'),
  BottomSheetFooter: ({ children }: { children: React.ReactNode }) => children,
}));

setupMockBackend();

const keychain = Keychain as unknown as typeof Keychain & { __reset: () => void };

const Drawer = createRoleDrawer({
  screens: {
    home: StudentHomeScreen,
    notifications: NotificationsScreen,
    timetable: createPlaceholderScreen('timetable'),
    grades: createPlaceholderScreen('grades'),
    homework: createPlaceholderScreen('homework'),
    agenda: createPlaceholderScreen('agenda'),
    materials: createPlaceholderScreen('materials'),
    attendance: createPlaceholderScreen('attendance'),
    examTimetable: createPlaceholderScreen('examTimetable'),
    settings: createPlaceholderScreen('settings'),
  },
});

let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
const all = (id: string) => renderer!.root.findAll(n => n.props.testID === id);
const byId = (id: string) => renderer!.root.findAll(n => n.props.testID === id && typeof n.type !== 'string');
const has = (id: string) => all(id).length > 0;
/** Every string rendered under the first node with this testID. */
const textsOf = (id: string): string[] =>
  all(id)[0]
    .findAll(n => typeof n.props.children === 'string' || typeof n.props.children === 'number')
    .map(n => String(n.props.children));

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

async function type(id: string, text: string) {
  await act(async () => {
    renderer!.root.findAllByType(TextInput).find(i => i.props.testID === id)!.props.onChangeText(text);
  });
}

async function boot() {
  await act(async () => {
    renderer = ReactTestRenderer.create(<AppRoot role="student" drawer={Drawer} />);
  });
  await waitFor(() => expect(has('signIn.submit')).toBe(true), 5000);
}

async function signInAsStudent() {
  await boot();
  await type('signIn.email', DEMO_LOGINS.student);
  await type('signIn.password', 'secret123');
  await press('signIn.submit');
  await waitFor(() => expect(has('home.hero.greeting')).toBe(true), 5000);
}

describe('#01 sign in', () => {
  it('checks the fields on the phone before any request', async () => {
    await boot();
    await type('signIn.email', 'not-an-email');
    await type('signIn.password', '123');
    await press('signIn.submit');
    expect(textsOf('signIn.email.error')).toContain('Enter a valid email');
    expect(textsOf('signIn.password.error')).toContain('At least 6 characters');
    expect(has('signIn.error')).toBe(false);
  });

  it('shows the server error for a locked account', async () => {
    await boot();
    await type('signIn.email', 'locked@alarz.edu.lb');
    await type('signIn.password', 'secret123');
    await press('signIn.submit');
    await waitFor(() => expect(has('signIn.error')).toBe(true));
  });
});

describe('#02 forgot / reset', () => {
  it('sends the link and shows the same confirmation', async () => {
    await boot();
    await type('signIn.email', DEMO_LOGINS.student);
    await press('signIn.forgot');
    await waitFor(() => expect(has('forgot.submit')).toBe(true));
    await press('forgot.submit');
    await waitFor(() => expect(has('forgot.sent')).toBe(true));
    expect(textsOf('forgot.sent').join(' ')).toContain(DEMO_LOGINS.student);
    await press('forgot.back');
    await waitFor(() => expect(has('forgot.sent')).toBe(false));
  });

  it('rejects a bad email inline', async () => {
    await boot();
    await press('signIn.forgot');
    await type('forgot.email', 'nope');
    await press('forgot.submit');
    expect(textsOf('forgot.email.error')).toContain('Enter a valid email');
  });
});

describe('#04 home', () => {
  it('hero, KPIs, now and the rest of today from the timetable', async () => {
    await signInAsStudent();
    expect(textsOf('home.hero.greeting').join('')).toContain('Hi, Omar');
    await waitFor(() => expect(has('home.now')).toBe(true));
    // Mock clock: Mon 16 Nov 09:41 Beirut → P3 English is on now; P4–P7 follow.
    expect(textsOf('home.now')).toContain('English');
    expect(has('home.rest.P4')).toBe(true);
    expect(has('home.rest.P7')).toBe(true);
    expect(has('home.rest.P2')).toBe(false);
    expect(textsOf('home.card.agenda.body').join('')).toContain('not signed');
    expect(has('home.nextExam')).toBe(true);
  });

  it('a quick-access tile opens its screen', async () => {
    await signInAsStudent();
    await waitFor(() => expect(has('home.quick')).toBe(true));
    // The grid lays out its pages once it knows its width (no layout pass in Jest).
    await act(async () => {
      all('home.quick').find(n => typeof n.props.onLayout === 'function')!.props.onLayout({ nativeEvent: { layout: { width: 360, height: 200, x: 0, y: 0 } } });
    });
    await waitFor(() => expect(has('home.quick.tile.timetable')).toBe(true));
    await press('home.quick.tile.timetable');
    await waitFor(() => expect(has('timetable.placeholder')).toBe(true));
  });

  it('cards open their module', async () => {
    await signInAsStudent();
    await waitFor(() => expect(has('home.card.attendance')).toBe(true));
    await press('home.card.attendance');
    await waitFor(() => expect(has('attendance.placeholder')).toBe(true));
  });

  it('no active term → empty state, not an error', async () => {
    db.school.activeTermId = 'none';
    await boot();
    await type('signIn.email', DEMO_LOGINS.student);
    await type('signIn.password', 'secret123');
    await press('signIn.submit');
    await waitFor(() => expect(has('home.noTerm')).toBe(true), 5000);
  });
});

describe('#05 notifications', () => {
  async function openFeed() {
    await signInAsStudent();
    await press('home.hero.bell');
    await waitFor(() => expect(has('notifications.row.ntf-1')).toBe(true), 5000);
  }

  it('tapping an unread row marks it read and opens its target', async () => {
    await openFeed();
    expect(has('notifications.row.ntf-1.unread')).toBe(true);
    await press('notifications.row.ntf-1');
    await waitFor(() => expect(has('grades.placeholder')).toBe(true));
    await waitFor(() => expect(db.notifications.find(n => n.id === 'ntf-1')!.read).toBe(true));
    expect(db.studentBadges['u-1041'].notifications).toBe(1);
  });

  it('mark all as read clears every unread dot', async () => {
    await openFeed();
    await press('notifications.markAll');
    await waitFor(() => expect(has('notifications.row.ntf-1.unread')).toBe(false));
    expect(has('notifications.row.ntf-2.unread')).toBe(false);
    expect(db.studentBadges['u-1041'].notifications).toBe(0);
  });

  it('empty scenario shows the empty state', async () => {
    await signInAsStudent();
    setMockScenario('empty');
    await press('home.hero.bell');
    await waitFor(() => expect(has('notifications.empty')).toBe(true), 5000);
  });
});
