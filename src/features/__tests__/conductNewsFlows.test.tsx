// C19 flows on the mock backend through the real AppRoot (as materialsFlows.test.tsx): #20 Conduct notes
// (hero, counts, chips, footer, empty) and #10 School news (cards, paging, attachment → viewer, CTA).
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import * as Keychain from 'react-native-keychain';
import { setupMockBackend, waitFor } from '../../mocks/__testutils__/mockApi';
import { DEMO_LOGINS } from '../../mocks/seed/people';
import { setMockScenario } from '../../mocks/scenarios';
import { userStorage } from '../../store/mmkv';
import { AppRoot } from '../../navigation/AppRoot';
import { createRoleDrawer } from '../../navigation/createRoleDrawer';
import { createPlaceholderScreen } from '../../navigation/PlaceholderScreen';
import { StudentHomeScreen } from '../home/screens/StudentHomeScreen';
import { MaterialViewerScreen } from '../materials/screens/MaterialViewerScreen';
import { viewerRouteFor } from '../materials/viewerRoute';
import { clearFileUrlCache } from '../../api/files';
import { resetOfflineFilesForTests } from '../../services/offlineFiles';
import { ConductScreen } from '../conduct/screens/ConductScreen';
import { SchoolNewsScreen } from '../announcements/screens/SchoolNewsScreen';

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
    conduct: ConductScreen,
    news: { root: SchoolNewsScreen, details: { [viewerRouteFor('news')]: MaterialViewerScreen } },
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
    .map(n => String(n.props.children).replace(/[\u2066-\u2069]/g, ''));

beforeEach(() => {
  keychain.__reset();
  userStorage.clearAll();
  resetOfflineFilesForTests();
  clearFileUrlCache();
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

async function signInAndOpen(key: 'conduct' | 'news', ready: string) {
  await act(async () => {
    renderer = ReactTestRenderer.create(<AppRoot role="student" drawer={Drawer} />);
  });
  await waitFor(() => expect(has('signIn.submit')).toBe(true), 5000);
  await act(async () => {
    renderer!.root.findAll(n => n.props.testID === 'signIn.email' && n.props.onChangeText)[0].props.onChangeText(DEMO_LOGINS.student);
    renderer!.root.findAll(n => n.props.testID === 'signIn.password' && n.props.onChangeText)[0].props.onChangeText('secret123');
  });
  await press('signIn.submit');
  await waitFor(() => expect(has(`drawer.item.${key}`)).toBe(true), 5000);
  await press(`drawer.item.${key}`);
  await waitFor(() => expect(has(ready)).toBe(true), 5000);
}

describe('#20 conduct notes', () => {
  it('grade hero, term counts, notes newest first, footer', async () => {
    await signInAndOpen('conduct', 'conduct.note.cn-805');
    expect(textsOf('conduct.hero')).toEqual(expect.arrayContaining(['Conduct grade', 'Very good', 'Set by Ms. Khoury (homeroom)']));
    expect(textsOf('conduct.summary')).toEqual(expect.arrayContaining(['2', 'Positive', 'Concerns', '0', 'Warnings']));
    expect(textsOf('conduct.note.cn-802')).toEqual(
      expect.arrayContaining(['Homework', 'Concern', 'Map exercise not handed in.', 'Ms. Salameh · Wed 11 Nov', 'Parent notified']),
    );
    expect(has('conduct.note.cn-805.notified')).toBe(false);
    expect(textsOf('conduct.footer')).toContain('If you have questions, talk to Ms. Khoury (homeroom).');
    expect(has('conduct.note.cn-805.acknowledge')).toBe(false);
  });

  it('chips filter on the phone; Warnings shows "No notes here"', async () => {
    await signInAndOpen('conduct', 'conduct.note.cn-805');
    await press('conduct.chips.concern');
    await waitFor(() => expect(has('conduct.note.cn-805')).toBe(false));
    expect(has('conduct.note.cn-803')).toBe(true);
    expect(has('conduct.note.cn-802')).toBe(true);
    await press('conduct.chips.warning');
    await waitFor(() => expect(has('conduct.noMatch')).toBe(true));
    expect(textsOf('conduct.noMatch')).toContain('No notes here');
    await press('conduct.chips.all');
    await waitFor(() => expect(has('conduct.note.cn-801')).toBe(true));
  });

  it('empty scenario', async () => {
    await act(async () => setMockScenario('empty'));
    await signInAndOpen('conduct', 'conduct.empty');
  });
});

describe('#10 school news', () => {
  it('cards, then an attachment opens in the viewer', async () => {
    await signInAndOpen('news', 'news.card.ann-31');
    expect(textsOf('news.card.ann-31')).toEqual(
      expect.arrayContaining(['K', 'Ms. Khoury · Maths EB9 B', '20 min ago', 'Radicals quiz results are in 📊']),
    );
    expect(textsOf('news.card.ann-30')).toEqual(expect.arrayContaining(['Al-Arz Administration', 'Yesterday', 'School']));
    expect(textsOf('news.card.ann-29')).toContain('Weather');
    await press('news.card.ann-28.attachment.1');
    await waitFor(() => expect(has('viewer')).toBe(true), 5000);
    expect(textsOf('viewer.title')).toContain('Lab layout.png');
  });

  it('the CTA opens its drawer key', async () => {
    await signInAndOpen('news', 'news.card.ann-30');
    await press('news.card.ann-30.cta');
    await waitFor(() => expect(has('calendar.placeholder')).toBe(true), 5000);
  });

  it('the next page loads at the end of the list', async () => {
    await signInAndOpen('news', 'news.card.ann-31');
    // FlatList only mounts the first rows: check the list's data, not the rendered cards.
    const list = () => all('news.list').find(n => typeof n.props.onEndReached === 'function')!;
    expect(list().props.data).toHaveLength(20);
    await act(async () => {
      list().props.onEndReached();
    });
    await waitFor(() => expect(list().props.data).toHaveLength(23), 5000);
    expect(list().props.data[22].id).toBe('ann-18');
  });

  it('a next page that fails waits for Try again, instead of asking again at every layout (C22)', async () => {
    await signInAndOpen('news', 'news.card.ann-31');
    const list = () => all('news.list').find(n => typeof n.props.onEndReached === 'function')!;
    await act(async () => setMockScenario('offline'));
    await act(async () => list().props.onEndReached());
    await waitFor(() => expect(has('news.moreError')).toBe(true), 8000);
    await act(async () => list().props.onEndReached());
    expect(has('news.moreError')).toBe(true);
    expect(has('news.more')).toBe(false);
  }, 20000);

  it('empty scenario', async () => {
    await act(async () => setMockScenario('empty'));
    await signInAndOpen('news', 'news.empty');
  });
});
