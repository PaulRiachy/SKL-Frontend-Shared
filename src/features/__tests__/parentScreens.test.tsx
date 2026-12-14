// C24: every shared screen in the parent app, on the mock backend and through the real AppRoot. For Omar and for
// Maya: the child's own data, and the active child in every request that is about a child. Then the parts only a
// parent has: states to sign or acknowledge, Message teacher, a notification about the other child, My profile.
import React from 'react';
import { TextInput } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import * as Keychain from 'react-native-keychain';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { setupMockBackend, waitFor } from '../../mocks/__testutils__/mockApi';
import { db } from '../../mocks/db';
import { DEMO_LOGINS } from '../../mocks/seed/people';
import { AppRoot } from '../../navigation/AppRoot';
import { createRoleDrawer } from '../../navigation/createRoleDrawer';
import { openDrawerKey } from '../../navigation/openDrawerKey';
import { userStorage } from '../../store/mmkv';
import { AgendaScreen } from '../agenda/screens/AgendaScreen';
import { SchoolNewsScreen } from '../announcements/screens/SchoolNewsScreen';
import { AttendanceScreen } from '../attendance/screens/AttendanceScreen';
import { CalendarScreen } from '../calendar/screens/CalendarScreen';
import { ACTIVE_CHILD_KEY } from '../children/ActiveChildProvider';
import { ConductScreen } from '../conduct/screens/ConductScreen';
import { ExamTimetableScreen } from '../exams/screens/ExamTimetableScreen';
import { FeesScreen } from '../fees/screens/FeesScreen';
import { GradesScreen } from '../grades/screens/GradesScreen';
import { HelpScreen } from '../help/screens/HelpScreen';
import { ParentHomeScreen } from '../home/screens/ParentHomeScreen';
import { HomeworkScreen } from '../homework/screens/HomeworkScreen';
import { MaterialsScreen } from '../materials/screens/MaterialsScreen';
import { CHAT_ROUTE } from '../messaging/routes';
import { ChatScreen } from '../messaging/screens/ChatScreen';
import { MessagesScreen } from '../messaging/screens/MessagesScreen';
import { NotificationsScreen } from '../notifications/screens/NotificationsScreen';
import { ParentProfileScreen } from '../profile/screens/ParentProfileScreen';
import { REPORT_CARD_ROUTE, ReportCardsScreen } from '../reportCards/screens/ReportCardsScreen';
import { ReportCardScreen } from '../reportCards/screens/ReportCardScreen';
import { SettingsScreen } from '../settings/screens/SettingsScreen';
import { TimetableScreen } from '../timetable/screens/TimetableScreen';

// The library's mock leaves the footer out; "Message teacher" lives there.
jest.mock('@gorhom/bottom-sheet', () => {
  const mock = require('@gorhom/bottom-sheet/mock');
  const { createElement, Fragment } = require('react');
  class BottomSheetModal extends mock.BottomSheetModal {
    render() {
      return createElement(Fragment, null, super.render(), this.props.footerComponent?.({}));
    }
  }
  return { ...mock, BottomSheetModal, BottomSheetFooter: ({ children }: { children: React.ReactNode }) => children };
});

jest.setTimeout(30_000);
setupMockBackend();

const keychain = Keychain as unknown as typeof Keychain & { __reset: () => void };

const OMAR = 'stu-1041';
const MAYA = 'stu-3188';

let nav: NavigationProp<ParamListBase>;
function Home() {
  nav = useNavigation<NavigationProp<ParamListBase>>();
  return <ParentHomeScreen />;
}

const Drawer = createRoleDrawer({
  screens: {
    home: Home,
    agenda: AgendaScreen,
    attendance: AttendanceScreen,
    grades: GradesScreen,
    materials: MaterialsScreen,
    reportCards: { root: ReportCardsScreen, details: { [REPORT_CARD_ROUTE]: ReportCardScreen } },
    homework: HomeworkScreen,
    examTimetable: ExamTimetableScreen,
    timetable: TimetableScreen,
    conduct: ConductScreen,
    messages: { root: MessagesScreen, details: { [CHAT_ROUTE]: ChatScreen } },
    notifications: NotificationsScreen,
    news: SchoolNewsScreen,
    calendar: CalendarScreen,
    fees: FeesScreen,
    profile: ParentProfileScreen,
    settings: SettingsScreen,
    help: HelpScreen,
  },
  childSwitcher: true,
  withoutChild: ['home', 'notifications', 'profile', 'settings', 'help'],
});

let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
const all = (id: string) => renderer!.root.findAll(n => n.props.testID === id);
const has = (id: string) => all(id).length > 0;
const leaves = (n: ReactTestRenderer.ReactTestInstance): string[] => n.children.flatMap(c => (typeof c === 'string' ? [c] : leaves(c)));
const textsOf = (id: string): string => (has(id) ? leaves(all(id)[0]).join(' | ') : '');
const pressable = (id: string) => all(id).find(n => typeof n.type !== 'string' && typeof n.props.onPress === 'function');

async function press(id: string) {
  await act(async () => {
    pressable(id)!.props.onPress();
  });
}

async function type(id: string, text: string) {
  await act(async () => {
    renderer!.root.findAllByType(TextInput).find(i => i.props.testID === id)!.props.onChangeText(text);
  });
}

async function open(key: string) {
  await act(async () => openDrawerKey(nav, key));
}

async function signIn(childId?: string) {
  await act(async () => {
    renderer = ReactTestRenderer.create(<AppRoot role="parent" drawer={Drawer} />);
  });
  await waitFor(() => expect(has('signIn.submit')).toBe(true), 5000);
  await type('signIn.email', DEMO_LOGINS.parent);
  await type('signIn.password', 'secret123');
  await press('signIn.submit');
  await waitFor(() => expect(has('home.hero.greeting')).toBe(true), 5000);
  await waitFor(() => expect(has('home.forChild')).toBe(true), 5000);
  if (childId && childId !== OMAR) {
    await press('home.hero.identity');
    await waitFor(() => expect(has(`childSwitcher.${childId}`)).toBe(true));
    await press(`childSwitcher.${childId}`);
    await waitFor(() => expect(textsOf('home.hero.identity')).toContain('Maya Haddad'));
  }
}

beforeEach(() => {
  keychain.__reset();
  userStorage.clearAll();
});

afterEach(async () => {
  await act(async () => renderer?.unmount());
  renderer = undefined;
  jest.restoreAllMocks();
});

/** key → [testID, text for Omar, text for Maya]. The header carries the child on every one of them. */
const SCREENS: [key: string, screen: string, part: string, omar: string, maya: string][] = [
  ['agenda', 'agenda', 'agenda.day', 'Thales', 'Fractions'],
  ['attendance', 'attendance', 'attendance.hero', '32 of 33 days', '1 excused'],
  ['grades', 'grades', 'grades.hero', '15.6', '16.4'],
  ['materials', 'materials', 'materials', 'converse of Thales', 'la description'],
  ['reportCards', 'reportCards', 'reportCards.list', '14.7/20', '/20'],
  ['homework', 'homework', 'homework', "Thales' theorem worksheet", 'Plant cell drawing'],
  ['examTimetable', 'exams', 'exams', 'French', 'Room 12'],
  ['timetable', 'timetable', 'timetable', 'Ms. Khoury', 'Ms. Nassif'],
  ['conduct', 'conduct', 'conduct.list', 'Ms. Salameh', 'Detention on Friday'],
  ['messages', 'messages', 'messages.list', 'Ms. Khoury', 'Ms. Abi Nader'],
  ['calendar', 'calendar', 'calendar.list', 'Thales', 'Plant cell'],
  ['fees', 'fees', 'fees.hero', '$1,770', '$1,160'],
];

describe.each([
  ['Omar', OMAR],
  ['Maya', MAYA],
])('every shared screen for %s', (firstName, studentId) => {
  it('shows the data of the child, and asks for no other child', async () => {
    await signIn(studentId);
    const call = jest.spyOn(api, 'call');
    for (const [key, screen, part, omar, maya] of SCREENS) {
      await open(key);
      const expected = studentId === OMAR ? omar : maya;
      await waitFor(() => expect(textsOf(part)).toContain(expected), 5000);
      const header = textsOf(`${screen}.header`);
      expect(`${key}: ${header}`).toContain(firstName);
    }
    await open('news');
    await waitFor(() => expect(has('news.list')).toBe(true), 5000);

    const asked = call.mock.calls.map(([def, options]) => {
      const o = (options ?? {}) as { path?: Record<string, unknown>; query?: Record<string, unknown> };
      return { path: def.path, inPath: def.path.includes('{studentId}'), id: o.path?.studentId ?? o.query?.studentId };
    });
    const aboutChild = asked.filter(a => a.inPath || a.path.includes('studentId='));
    expect(aboutChild.length).toBeGreaterThan(SCREENS.length);
    expect(aboutChild.filter(a => a.id !== studentId)).toEqual([]);
  });
});

describe('what only a parent sees', () => {
  it('agenda: the days to sign open the first one; the own note is shown', async () => {
    await signIn();
    await open('agenda');
    await waitFor(() => expect(textsOf('agenda.toSign')).toContain('1 day to sign'));
    expect(textsOf('agenda.toSign')).toContain('Fri 13 Nov');
    expect(textsOf('agenda.signature.unsigned')).toContain('Please sign this evening');
    await press('agenda.toSign');
    await waitFor(() => expect(textsOf('agenda.dayTitle')).toBe('Fri 13 Nov'));
    expect(textsOf('agenda.signature.unsigned')).toContain('This page is waiting for your signature.');
    await act(async () => openDrawerKey(nav, 'agenda', { date: '2026-11-10' }));
    await waitFor(() => expect(textsOf('agenda.signature.note')).toContain('Omar will hand in the map tomorrow'));
  });

  it('agenda: nothing to sign, no banner', async () => {
    const signed = { signerUserId: 'u-201', signer: 'Fadi Haddad', signedAt: '2026-11-13T18:00:00Z', variant: 1 as const };
    db.agendaSignatures[MAYA] = { '2026-11-12': signed, '2026-11-13': signed };
    await signIn(MAYA);
    await open('agenda');
    await waitFor(() => expect(has('agenda.day')).toBe(true));
    expect(has('agenda.toSign')).toBe(false);
  });

  it('attendance: the late arrival still to explain', async () => {
    await signIn();
    await open('attendance');
    await waitFor(() => expect(has('attendance.alert.att-8841')).toBe(true));
    expect(textsOf('attendance.alert.att-8841')).toBe('Late arrival · Thu 12 Nov | Period 1 · Arabic · 12 min late · No reason given yet | Give a reason');
  });

  it('report cards and conduct: what is signed and what is not', async () => {
    await signIn();
    await open('reportCards');
    await waitFor(() => expect(textsOf('reportCards.list')).toContain('Signature needed'));
    expect(textsOf('reportCards.content')).toContain('Acknowledged');
    await open('conduct');
    await waitFor(() => expect(textsOf('conduct.list')).toContain('Reply | Acknowledge'));
  });

  it('fees: no "managed by a parent" notice', async () => {
    await signIn();
    await open('fees');
    await waitFor(() => expect(has('fees.hero')).toBe(true));
    expect(has('fees.managed')).toBe(false);
  });

  it('badges and the home row agree with the screens', async () => {
    await signIn();
    for (const id of [OMAR, MAYA]) {
      const [badges, agenda, homework, cards, conduct, chats] = await Promise.all([
        api.call(endpoints.config.badges, { query: { studentId: id } }),
        api.call(endpoints.agenda.forStudent, { path: { studentId: id }, query: { weekOf: '2026-11-16' } }),
        api.call(endpoints.homework.forStudent, { path: { studentId: id } }),
        api.call(endpoints.reportCards.forStudent, { path: { studentId: id } }),
        api.call(endpoints.conduct.forStudent, { path: { studentId: id } }),
        api.call(endpoints.messaging.conversations, { query: { studentId: id } }),
      ]);
      expect(badges).toMatchObject({
        agendaUnsigned: agenda.unsignedDates.length,
        missingHomework: homework.counts.missing,
        unackedReportCards: cards.items.filter(c => !c.acknowledged).length,
        unackedConductNotes: conduct.items.filter(n => n.type !== 'positive' && !n.acknowledged).length,
        messages: chats.items.reduce((n, c) => n + c.unread, 0),
      });
    }
    expect(textsOf('home.forChild.agendaUnsigned')).toContain('Fri 13 Nov');
    expect(textsOf('home.forChild.agendaUnsigned')).not.toContain('Mon 16 Nov');
  });

  it('my profile: identity, contact and the children', async () => {
    await signIn();
    await open('profile');
    await waitFor(() => expect(has('profile.hero')).toBe(true));
    expect(textsOf('profile.hero')).toContain('Mr. Fadi Haddad');
    expect(textsOf('profile.hero')).toContain('Parent · 2 children · Al-Arz School');
    expect(textsOf('profile.contact')).toContain('haddad.family@gmail.com');
    expect(textsOf(`profile.children.${MAYA}`)).toBe('Maya Haddad | EB6 A');
    await press('profile.edit');
    await waitFor(() => expect(has('editProfile')).toBe(true));
  });
});

describe('messages', () => {
  it('homework → Message teacher starts a chat about the child', async () => {
    await signIn();
    await open('homework');
    await waitFor(() => expect(has('homework.card.hw-366')).toBe(true));
    await press('homework.card.hw-366');
    await waitFor(() => expect(has('homeworkSheet.messageTeacher')).toBe(true));
    expect(has('homeworkSheet.submit')).toBe(false);
    await press('homeworkSheet.messageTeacher');
    await waitFor(() => expect(has('chat.newThreadHint')).toBe(true), 5000);
    expect(textsOf('chat.header')).toContain('Ms. Salameh');
    expect(textsOf('chat.header')).toContain('about Omar');
    await type('chat.composer.input', 'Bonjour');
    await press('chat.composer.send');
    await waitFor(() => expect(db.conversations.some(c => c.teacherUserId === 'u-307' && c.memberUserId === 'u-201' && c.studentId === OMAR)).toBe(true));
  });

  it('a teacher with a thread opens that thread', async () => {
    await signIn();
    await act(async () => openDrawerKey(nav, 'messages', { teacherUserId: 'u-301' }));
    await waitFor(() => expect(has('chat.message.msg-952')).toBe(true), 5000);
  });

  it('a new chat can be started with a teacher of the active child only', async () => {
    await signIn(MAYA);
    await open('messages');
    await waitFor(() => expect(has('messages.list')).toBe(true));
    await press('messages.new');
    await waitFor(() => expect(has('messages.startSheet.u-309')).toBe(true));
    expect(textsOf('messages.startSheet')).toContain("Maya's teachers");
    expect(has('messages.startSheet.u-301')).toBe(false);
  });
});

describe('a notification', () => {
  const row = (id: string) => `notifications.row.${id}`;

  async function openNotifications() {
    await open('notifications');
    await waitFor(() => expect(has('notifications.list')).toBe(true), 5000);
  }

  it('about the other child switches to that child, then opens its target', async () => {
    await signIn();
    await openNotifications();
    await press(row('ntf-43'));
    await waitFor(() => expect(textsOf('materials')).toContain('la description'), 5000);
    expect(textsOf('materials.header')).toContain('Maya Haddad');
    expect(textsOf('toast')).toContain('Now viewing Maya');
    expect(userStorage.getString(ACTIVE_CHILD_KEY)).toBe(MAYA);
    expect(db.notifications.find(n => n.id === 'ntf-43')!.read).toBe(true);
  });

  it('about the active child opens without a switch', async () => {
    await signIn();
    await openNotifications();
    await press(row('ntf-41'));
    await waitFor(() => expect(has('grades.hero')).toBe(true), 5000);
    expect(userStorage.getString(ACTIVE_CHILD_KEY)).toBeUndefined();
  });

  it('with a target in the other child keeps its params through the switch', async () => {
    db.notifications.find(n => n.id === 'ntf-43')!.target = { screen: 'Homework', params: { homeworkId: 'hw-503' } };
    await signIn();
    await openNotifications();
    await press(row('ntf-43'));
    await waitFor(() => expect(textsOf('homeworkSheet')).toContain('Draw a plant cell'), 5000);
  });

  it('about a child that is no longer linked stays here', async () => {
    db.guardianLinks = db.guardianLinks.filter(l => l.studentId !== MAYA);
    await signIn();
    await openNotifications();
    await press(row('ntf-43'));
    await waitFor(() => expect(textsOf('toast')).toContain("can't be opened"));
    expect(has('materials')).toBe(false);
  });
});

describe('no active child', () => {
  it('a section about a child explains it; the account sections still work', async () => {
    db.guardianLinks = [];
    await act(async () => {
      renderer = ReactTestRenderer.create(<AppRoot role="parent" drawer={Drawer} />);
    });
    await waitFor(() => expect(has('signIn.submit')).toBe(true), 5000);
    await type('signIn.email', DEMO_LOGINS.parent);
    await type('signIn.password', 'secret123');
    await press('signIn.submit');
    await waitFor(() => expect(has('home.noChildren')).toBe(true), 5000);
    await open('grades');
    await waitFor(() => expect(has('grades.noChildren')).toBe(true));
    expect(textsOf('grades.header')).toContain('Grades');
    await open('profile');
    await waitFor(() => expect(has('profile.hero')).toBe(true));
  });
});
