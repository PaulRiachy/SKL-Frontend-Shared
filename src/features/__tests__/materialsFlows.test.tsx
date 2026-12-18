// C18 flows on the mock backend through the real AppRoot (as studentFlows.test.tsx): #27 Class materials (tabs,
// subject chips, missed-class card, Save offline, the link sheet), #28 Material viewer (board photo → Next → PDF,
// the view recorded), #29 Library (a book opens in the viewer), #13 a handed-in file opens in the viewer.
// Gestures, real PDF/video rendering and RTL layout are covered by Detox.
import React from 'react';
import { Linking } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import * as Keychain from 'react-native-keychain';
import { onlineManager } from '@tanstack/react-query';
import { setupMockBackend, waitFor } from '../../mocks/__testutils__/mockApi';
import { db } from '../../mocks/db';
import { DEMO_LOGINS } from '../../mocks/seed/people';
import { setMockScenario } from '../../mocks/scenarios';
import { BottomSheet } from '../../components/overlays/BottomSheet';
import { userStorage } from '../../store/mmkv';
import { offlineIndex } from '../../store/offlineIndex';
import { AppRoot } from '../../navigation/AppRoot';
import { createRoleDrawer } from '../../navigation/createRoleDrawer';
import { createPlaceholderScreen } from '../../navigation/PlaceholderScreen';
import { AgendaScreen } from '../agenda/screens/AgendaScreen';
import { HomeworkScreen } from '../homework/screens/HomeworkScreen';
import { StudentHomeScreen } from '../home/screens/StudentHomeScreen';
import { LibraryScreen } from '../library/screens/LibraryScreen';
import { MaterialsScreen } from '../materials/screens/MaterialsScreen';
import { MaterialViewerScreen } from '../materials/screens/MaterialViewerScreen';
import { viewerRouteFor } from '../materials/viewerRoute';
import { resetOfflineFilesForTests } from '../../services/offlineFiles';
import { clearFileUrlCache } from '../../api/files';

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
    agenda: AgendaScreen,
    homework: { root: HomeworkScreen, details: { [viewerRouteFor('homework')]: MaterialViewerScreen } },
    materials: { root: MaterialsScreen, details: { [viewerRouteFor('materials')]: MaterialViewerScreen } },
    library: { root: LibraryScreen, details: { [viewerRouteFor('library')]: MaterialViewerScreen } },
    settings: createPlaceholderScreen('settings'),
  },
});

let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
const all = (id: string) => renderer!.root.findAll(n => n.props.testID === id);
const byId = (id: string) => renderer!.root.findAll(n => n.props.testID === id && typeof n.type !== 'string');
const has = (id: string) => all(id).length > 0;
/** Rendered strings under the first node with this testID, without the LTR isolation marks (isoLTR). */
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
    // The first node with this testID and a press handler (wrappers pass the testID down).
    byId(id).find(n => typeof n.props.onPress === 'function')!.props.onPress();
  });
}

async function signInAndOpen(key: 'materials' | 'library' | 'homework', ready: string) {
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

describe('#27 class materials', () => {
  it('by lesson: missed-class card, today’s lesson with 2 new, the absent lessons', async () => {
    await signInAndOpen('materials', 'materials.lesson.les-82');
    expect(textsOf('materials.missed.2026-11-06')).toEqual(
      expect.arrayContaining(['Missed a class?', 'You were absent on Fri 6 Nov (excused)', 'Mathematics · Ch.3 Radicals — simplifying']),
    );
    expect(textsOf('materials.day.2026-11-16')).toContain('Today · Mon 16 Nov');
    expect(textsOf('materials.lesson.les-82')).toEqual(
      expect.arrayContaining(['Mathematics · P2', 'Ch.4 Thales’ theorem — converse', '2 new']),
    );
    expect(has('materials.lesson.les-62.absent')).toBe(true);
    expect(has('materials.item.mat-501.new')).toBe(true);
    expect(textsOf('materials.item.mat-502')).toContain('PDF · 280 KB');
  });

  it('a lesson tapped in the Agenda is highlighted, also when another tab was left open', async () => {
    await signInAndOpen('materials', 'materials.lesson.les-82');
    await press('materials.tabs.textbooks');
    await waitFor(() => expect(has('materials.textbooks')).toBe(true), 5000);
    await press('drawer.item.agenda');
    await waitFor(() => expect(has('agenda.week.prev')).toBe(true), 5000);
    await press('agenda.week.prev');
    await waitFor(() => expect(has('agenda.week.2026-11-10')).toBe(true), 5000);
    await press('agenda.week.2026-11-10');
    await waitFor(() => expect(has('agenda.day.period.2')).toBe(true), 5000);
    await press('agenda.day.period.2');
    const highlighted = () => byId('materials.lesson.les-71').some(n => n.props.highlighted === true);
    await waitFor(() => expect(highlighted()).toBe(true), 5000);
    // Only for a moment, and not again by itself.
    await waitFor(() => expect(highlighted()).toBe(false), 5000);
  });

  it('tabs and subject chips', async () => {
    await signInAndOpen('materials', 'materials.lesson.les-82');
    await press('materials.chips.sub-fr');
    await waitFor(() => expect(has('materials.lesson.les-79')).toBe(true), 5000);
    await waitFor(() => expect(has('materials.lesson.les-82')).toBe(false), 5000);
    await press('materials.tabs.revision');
    await waitFor(() => expect(has('materials.revision')).toBe(true), 5000);
    expect(has('materials.item.mat-707')).toBe(true);
    expect(has('materials.item.mat-701')).toBe(false);
    expect(textsOf('materials.item.mat-707')).toContain('Past paper · PDF · 260 KB');
    await press('materials.chips.all');
    await press('materials.tabs.textbooks');
    await waitFor(() => expect(has('materials.textbooks')).toBe(true), 5000);
    expect(has('materials.item.mat-bk-m')).toBe(true);
  });

  it('Save offline: the row turns "Saved offline" and the index has the file', async () => {
    await signInAndOpen('materials', 'materials.item.mat-502.download');
    await press('materials.item.mat-502.download');
    await waitFor(() => expect(has('materials.item.mat-502.saved')).toBe(true), 5000);
    expect(offlineIndex.get('fil-502')).toMatchObject({ contentType: 'application/pdf', path: '/data/skl/files/materials/fil-502.pdf' });
    await waitFor(() => expect(textsOf('toast.message')).toContain('Saved offline ✓'));
  });

  it('a link opens the sheet; Open link leaves the app and records the view', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await signInAndOpen('materials', 'materials.item.mat-520');
    await press('materials.item.mat-520');
    await waitFor(() => expect(has('materials.link.url')).toBe(true), 5000);
    expect(textsOf('materials.link.url').join('')).toContain('https://www.crdp.org/maps');
    // The bottom-sheet mock doesn't render footers: press Open link through the sheet's `footer` prop.
    const sheet = renderer!.root.findAll(n => n.type === BottomSheet && n.props.visible)[0];
    const buttons = React.Children.toArray((sheet.props.footer as React.ReactElement<{ children: React.ReactNode }>).props.children) as React.ReactElement<{ testID: string; onPress: () => void }>[];
    await act(async () => buttons.find(b => b.props.testID === 'materials.link.open')!.props.onPress());
    await waitFor(() => expect(open).toHaveBeenCalledWith('https://www.crdp.org/maps'));
    await waitFor(() => expect(db.materialViews['u-1041']).toContain('mat-520'));
  });

  it('empty scenario: the tabs stay, with the empty state', async () => {
    await act(async () => setMockScenario('empty'));
    await signInAndOpen('materials', 'materials.empty');
    expect(has('materials.tabs')).toBe(true);
  });
});

describe('#28 material viewer', () => {
  it('board photo → Next → PDF; opening records the view and clears the dot', async () => {
    await signInAndOpen('materials', 'materials.item.mat-501');
    await press('materials.item.mat-501');
    await waitFor(() => expect(has('viewer.photo')).toBe(true), 5000);
    expect(textsOf('viewer.title')).toContain('Board — converse of Thales');
    expect(textsOf('viewer.subtitle')).toContain('Board photo');
    expect(textsOf('viewer.photo.caption')).toContain('Mathematics · Mon 16 Nov');
    await waitFor(() => expect(db.materialViews['u-1041']).toContain('mat-501'));

    await press('viewer.next');
    await waitFor(() => expect(has('viewer.pdf')).toBe(true), 5000);
    expect(textsOf('viewer.title')).toContain('Exercises 1–6 — converse of Thales');
    await waitFor(() => expect(textsOf('viewer.subtitle')).toContain('PDF · Page 1 / 3'));

    await press('viewer.close');
    await waitFor(() => expect(has('materials.item.mat-501')).toBe(true), 5000);
    await waitFor(() => expect(has('materials.item.mat-501.new')).toBe(false));
  });
});

describe('#28 offline', () => {
  it('no saved copy and no connection: says so, with Retry', async () => {
    await signInAndOpen('materials', 'materials.item.mat-502');
    await act(async () => setMockScenario('offline'));
    await press('materials.item.mat-502');
    await waitFor(() => expect(has('viewer.error')).toBe(true), 8000);
    expect(textsOf('viewer.error').join(' ')).toContain('You’re offline and this file isn’t saved on your phone.');
    expect(has('viewer.retry')).toBe(true);
    // Back online the link arrives by itself (refetchOnReconnect): the error goes away (C22).
    await act(async () => setMockScenario('default'));
    await act(async () => {
      onlineManager.setOnline(false);
      onlineManager.setOnline(true);
    });
    await waitFor(() => expect(has('viewer.error')).toBe(false), 8000);
  }, 20000);
});

describe('#29 library', () => {
  it('digital books open in the viewer', async () => {
    await signInAndOpen('library', 'library.book.bk-7');
    expect(textsOf('library.book.bk-7')).toEqual(expect.arrayContaining(['Le Petit Prince', 'Antoine de Saint-Exupéry · e-book']));
    await press('library.book.bk-7');
    await waitFor(() => expect(has('viewer.pdf')).toBe(true), 5000);
    expect(textsOf('viewer.title')).toContain('Le Petit Prince');
    // Books are not materials: no view is recorded.
    expect(db.materialViews['u-1041']).not.toContain('bk-7');
  });

  it('empty scenario', async () => {
    await act(async () => setMockScenario('empty'));
    await signInAndOpen('library', 'library.empty');
  });
});

describe('#13 handed-in files', () => {
  it('a marked homework’s file opens in the viewer', async () => {
    await signInAndOpen('homework', 'homework.card.hw-371');
    await press('homework.chips.marked');
    await press('homework.card.hw-371');
    await waitFor(() => expect(has('homeworkSheet.file.fil-hw371')).toBe(true), 5000);
    await press('homeworkSheet.file.fil-hw371');
    await waitFor(() => expect(has('viewer')).toBe(true), 5000);
  });
});
