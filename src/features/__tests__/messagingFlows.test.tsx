// C20 flows on the mock backend through the real AppRoot (as conductNewsFlows.test.tsx): #08 Messages
// (rows, unread, start sheet, empty) and #09 Chat (thread, send, fake reply over the mock hub, new thread).
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import * as Keychain from 'react-native-keychain';
import { setupMockBackend, waitFor } from '../../mocks/__testutils__/mockApi';
import { db } from '../../mocks/db';
import { setMockReplyDelay } from '../../mocks/realtime';
import { MOCK_REPLY_TEXT } from '../../mocks/seed/messaging';
import { DEMO_LOGINS } from '../../mocks/seed/people';
import { setMockScenario } from '../../mocks/scenarios';
import { userStorage } from '../../store/mmkv';
import { AppRoot } from '../../navigation/AppRoot';
import { createRoleDrawer } from '../../navigation/createRoleDrawer';
import { createPlaceholderScreen } from '../../navigation/PlaceholderScreen';
import { StudentHomeScreen } from '../home/screens/StudentHomeScreen';
import { CHAT_ROUTE } from '../messaging/routes';
import { ChatScreen } from '../messaging/screens/ChatScreen';
import { MessagesScreen } from '../messaging/screens/MessagesScreen';

jest.mock('@gorhom/bottom-sheet', () => ({
  ...require('@gorhom/bottom-sheet/mock'),
  BottomSheetFooter: ({ children }: { children: React.ReactNode }) => children,
}));

setupMockBackend();
jest.setTimeout(20_000);

const keychain = Keychain as unknown as typeof Keychain & { __reset: () => void };

const Drawer = createRoleDrawer({
  screens: {
    home: StudentHomeScreen,
    messages: { root: MessagesScreen, details: { [CHAT_ROUTE]: ChatScreen } },
    calendar: createPlaceholderScreen('calendar'),
    examTimetable: createPlaceholderScreen('examTimetable'),
    settings: createPlaceholderScreen('settings'),
  },
});

let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
const all = (id: string) => renderer!.root.findAll(n => n.props.testID === id);
const byId = (id: string) => renderer!.root.findAll(n => n.props.testID === id && typeof n.type !== 'string');
const has = (id: string) => all(id).length > 0;
const textsOf = (id: string): string[] =>
  all(id)[0]
    .findAll(n => typeof n.props.children === 'string' || typeof n.props.children === 'number')
    .map(n => String(n.props.children).replace(/[⁦-⁩]/g, ''));
const allTexts = () => textsOf('chat.list');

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
    byId(id).find(n => typeof n.props.onPress === 'function')!.props.onPress();
  });
}

async function type(id: string, text: string) {
  await act(async () => {
    all(id).find(n => typeof n.props.onChangeText === 'function')!.props.onChangeText(text);
  });
}

async function signInAndOpenMessages(ready: string) {
  await act(async () => {
    renderer = ReactTestRenderer.create(<AppRoot role="student" drawer={Drawer} />);
  });
  await waitFor(() => expect(has('signIn.submit')).toBe(true), 5000);
  await type('signIn.email', DEMO_LOGINS.student);
  await type('signIn.password', 'secret123');
  await press('signIn.submit');
  await waitFor(() => expect(has('drawer.item.messages')).toBe(true), 5000);
  await press('drawer.item.messages');
  await waitFor(() => expect(has(ready)).toBe(true), 5000);
}

describe('#08 messages', () => {
  it('teacher threads newest first with the unread pill; the + sheet lists class teachers without a thread', async () => {
    await signInAndOpenMessages('messages.row.cnv-88');
    expect(textsOf('messages.row.cnv-88')).toEqual(expect.arrayContaining(['Ms. Khoury', '09:12', 'By Monday. Keep it up!', '1']));
    expect(has('messages.row.cnv-88.unread')).toBe(true);
    expect(has('messages.row.cnv-90.unread')).toBe(false);
    expect(textsOf('messages.row.cnv-90')).toEqual(expect.arrayContaining(['Mr. Daccache', 'Yesterday']));
    await press('messages.new');
    await waitFor(() => expect(has('messages.startSheet.u-302')).toBe(true));
    expect(has('messages.startSheet.u-301')).toBe(false);
    expect(textsOf('messages.startSheet.u-302')).toEqual(expect.arrayContaining(['Mr. Itani', 'Arabic']));
  });

  it('empty: the empty state offers "Message a teacher"', async () => {
    setMockScenario('empty');
    await signInAndOpenMessages('messages.empty');
    expect(textsOf('messages.empty')).toEqual(expect.arrayContaining(['No messages yet', 'Message a teacher']));
  });
});

describe('#09 chat', () => {
  it('opens the thread (day lines, read), sends, and shows the teacher’s fake reply', async () => {
    setMockReplyDelay(50);
    await signInAndOpenMessages('messages.row.cnv-88');
    await press('messages.row.cnv-88');
    await waitFor(() => expect(has('chat.message.msg-3')).toBe(true), 5000);
    expect(allTexts()).toEqual(expect.arrayContaining(['Today', 'By Monday. Keep it up!', 'Merci Miss!']));
    expect(db.conversations.find(c => c.id === 'cnv-88')!.readAt['u-1041']).toBe('2026-11-16T07:12:30Z');
    await type('chat.composer.input', 'See you Monday');
    await press('chat.composer.send');
    await waitFor(() => expect(allTexts()).toContain('See you Monday'), 5000);
    await waitFor(() => expect(allTexts()).toContain(MOCK_REPLY_TEXT), 5000);
    // Received while open → refetched → read on the server.
    await waitFor(() => expect(db.conversations.find(c => c.id === 'cnv-88')!.messages.slice(-1)[0].at).toBe(db.conversations.find(c => c.id === 'cnv-88')!.readAt['u-1041']), 5000);
  });

  it('new thread from the sheet: hint, first send creates it', async () => {
    setMockReplyDelay(null);
    await signInAndOpenMessages('messages.row.cnv-88');
    await press('messages.new');
    await waitFor(() => expect(has('messages.startSheet.u-302')).toBe(true));
    await press('messages.startSheet.u-302');
    await waitFor(() => expect(has('chat.newThreadHint')).toBe(true), 5000);
    await type('chat.composer.input', 'Bonjour Mr. Itani');
    await press('chat.composer.send');
    await waitFor(() => expect(has('chat.list') && allTexts().includes('Bonjour Mr. Itani')).toBe(true), 5000);
    expect(db.conversations.some(c => c.teacherUserId === 'u-302' && c.memberUserId === 'u-1041')).toBe(true);
  });
});
