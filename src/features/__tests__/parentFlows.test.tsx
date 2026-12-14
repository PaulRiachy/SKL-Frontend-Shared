// C23 parent flows on the mock backend, through the real AppRoot: Home for both children, the #39 switcher from
// the hero, the Home tile and the drawer, what a switch resets, and the stored choice (cold start, logout).
import React, { useState } from 'react';
import { Text as RNText, TextInput } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import * as Keychain from 'react-native-keychain';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { clearMockHandlers } from '../../api/transport/mock';
import { installMocks } from '../../mocks';
import { setupMockBackend, waitFor } from '../../mocks/__testutils__/mockApi';
import { db } from '../../mocks/db';
import { setMockScenario } from '../../mocks/scenarios';
import { DEMO_LOGINS } from '../../mocks/seed/people';
import { useActiveChild } from '../../hooks/useActiveChild';
import { AppRoot } from '../../navigation/AppRoot';
import { createRoleDrawer } from '../../navigation/createRoleDrawer';
import { createPlaceholderScreen } from '../../navigation/PlaceholderScreen';
import { userStorage } from '../../store/mmkv';
import { ACTIVE_CHILD_KEY } from '../children/ActiveChildProvider';
import { ParentHomeScreen } from '../home/screens/ParentHomeScreen';

jest.mock('@gorhom/bottom-sheet', () => ({
  ...require('@gorhom/bottom-sheet/mock'),
  BottomSheetFooter: ({ children }: { children: React.ReactNode }) => children,
}));

jest.setTimeout(20_000);
setupMockBackend();

const keychain = Keychain as unknown as typeof Keychain & { __reset: () => void };

/** A root with local state and a detail above it, to see what a child switch resets. */
function GradesProbe() {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { studentId } = useActiveChild();
  const [filter, setFilter] = useState('all');
  return (
    <>
      <RNText testID="grades.child">{studentId}</RNText>
      <RNText testID="grades.filter" onPress={() => setFilter('maths')}>
        {filter}
      </RNText>
      <RNText testID="grades.open" onPress={() => navigation.navigate('grades.detail')}>
        open
      </RNText>
    </>
  );
}
function GradesDetail() {
  const { setActiveChild } = useActiveChild();
  return (
    <RNText testID="grades.detail" onPress={() => setActiveChild('stu-3188')}>
      detail
    </RNText>
  );
}

const Drawer = createRoleDrawer({
  screens: {
    home: ParentHomeScreen,
    grades: { root: GradesProbe, details: { 'grades.detail': GradesDetail } },
    agenda: createPlaceholderScreen('agenda'),
    attendance: createPlaceholderScreen('attendance'),
    slips: createPlaceholderScreen('slips'),
    fees: createPlaceholderScreen('fees'),
    notifications: createPlaceholderScreen('notifications'),
  },
  childSwitcher: true,
  withoutChild: ['home', 'notifications'],
});

let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
const all = (id: string) => renderer!.root.findAll(n => n.props.testID === id);
const pressable = (id: string) => all(id).find(n => typeof n.type !== 'string' && typeof n.props.onPress === 'function')!;
const has = (id: string) => all(id).length > 0;
/** The strings on screen under a testID, in order. */
const leaves = (n: ReactTestRenderer.ReactTestInstance): string[] => n.children.flatMap(c => (typeof c === 'string' ? [c] : leaves(c)));
const textsOf = (id: string): string => leaves(all(id)[0]).join(' | ');

async function press(id: string) {
  await act(async () => {
    pressable(id).props.onPress();
  });
}

async function type(id: string, text: string) {
  await act(async () => {
    renderer!.root.findAllByType(TextInput).find(i => i.props.testID === id)!.props.onChangeText(text);
  });
}

async function boot() {
  await act(async () => {
    renderer = ReactTestRenderer.create(<AppRoot role="parent" drawer={Drawer} />);
  });
}

async function signIn() {
  await boot();
  await waitFor(() => expect(has('signIn.submit')).toBe(true), 5000);
  await type('signIn.email', DEMO_LOGINS.parent);
  await type('signIn.password', 'secret123');
  await press('signIn.submit');
  await waitFor(() => expect(has('home.hero.greeting')).toBe(true), 5000);
}

async function unmount() {
  await act(async () => renderer?.unmount());
  renderer = undefined;
}

beforeEach(() => {
  keychain.__reset();
  userStorage.clearAll();
});

afterEach(unmount);

describe('#04 home, parent', () => {
  it('shows the primary child first: hero, KPIs, for-child rows, activity and fees', async () => {
    await signIn();
    await waitFor(() => expect(has('home.forChild')).toBe(true));
    await waitFor(() => expect(textsOf('home.hero.greeting')).toBe('Hello, Mr. Fadi Haddad'));
    expect(textsOf('home.hero.identity')).toContain('Omar Haddad');
    expect(textsOf('home.hero.identity')).toContain('EB9 B · #ARZ-S-1041');
    expect(textsOf('home.kpi.attendance')).toContain('97');
    expect(textsOf('home.kpi.average')).toContain('15.6');
    expect(textsOf('home.forChildTitle')).toContain('For Omar');
    expect(textsOf('home.forChild.nextExam')).toContain('in 10 d');
    expect(has('home.forChild.missingHomework')).toBe(true);
    expect(textsOf('home.recent.0')).toContain('Checked in · 07:41');
    expect(textsOf('home.fees')).toContain('$1,770 in fees due');
  });

  it('a row opens its module; a row without a screen in the app is not a link', async () => {
    await signIn();
    await waitFor(() => expect(has('home.forChild')).toBe(true));
    // No `meetings` key in this drawer.
    expect(pressable('home.forChild.meeting')).toBeUndefined();
    await press('home.forChild.agendaUnsigned');
    await waitFor(() => expect(has('agenda.placeholder')).toBe(true));
  });

  it('empty scenario: says so in both lists', async () => {
    setMockScenario('empty');
    await signIn();
    await waitFor(() => expect(has('home.forChild.none')).toBe(true));
    expect(has('home.recent.none')).toBe(true);
  });

  it('no active term → empty state, not an error', async () => {
    db.school.activeTermId = 'none';
    await signIn();
    await waitFor(() => expect(has('home.noTerm')).toBe(true));
    expect(has('home.error')).toBe(false);
  });

  it('no linked children → explains it, nothing to switch', async () => {
    db.guardianLinks = [];
    await signIn();
    await waitFor(() => expect(has('home.noChildren')).toBe(true));
    expect(pressable('home.hero.identity')).toBeUndefined();
    expect(textsOf('home.hero.identity')).toContain('Fadi Haddad');
  });
});

describe('#39 child switcher', () => {
  it('switches from the hero: Home, badges and the stored choice follow', async () => {
    await signIn();
    await waitFor(() => expect(has('home.forChild')).toBe(true));
    await press('home.hero.identity');
    await waitFor(() => expect(has('childSwitcher.stu-3188')).toBe(true));
    expect(textsOf('childSwitcher.count')).toContain("You're linked to 2 children");
    expect(has('toast')).toBe(false); // "Signed in ✓" would cover the last card
    expect(all('childSwitcher.stu-1041').find(n => n.props.accessibilityState)!.props.accessibilityState).toMatchObject({ checked: true });

    await press('childSwitcher.stu-3188');
    await waitFor(() => expect(has('home.kpi.average') && textsOf('home.kpi.average')).toContain('16.4'));
    expect(textsOf('home.hero.identity')).toContain('Maya Haddad');
    expect(textsOf('home.forChildTitle')).toContain('For Maya');
    expect(textsOf('home.fees')).toContain('$1,160');
    expect(has('home.forChild.missingHomework')).toBe(false);
    expect(textsOf('toast')).toContain('Now viewing Maya');
    expect(userStorage.getString(ACTIVE_CHILD_KEY)).toBe('stu-3188');
  });

  it('choosing the current child only closes the sheet', async () => {
    await signIn();
    await waitFor(() => expect(has('home.forChild')).toBe(true));
    await press('home.hero.identity');
    await waitFor(() => expect(has('childSwitcher.stu-1041')).toBe(true));
    await press('childSwitcher.stu-1041');
    expect(userStorage.getString(ACTIVE_CHILD_KEY)).toBeUndefined();
  });

  it('opens from the drawer without changing section; the header counts the children', async () => {
    await signIn();
    await waitFor(() => expect(has('drawer.item.children')).toBe(true));
    await waitFor(() => expect(textsOf('drawer.header')).toContain('Parent · 2 children · '));
    await press('drawer.item.children');
    await waitFor(() => expect(has('childSwitcher.stu-3188')).toBe(true));
    expect(has('home.hero.greeting')).toBe(true);
  });

  it('closes open details and resets the root screens of the other sections', async () => {
    await signIn();
    await waitFor(() => expect(has('home.kpi.average')).toBe(true));
    await press('home.kpi.average');
    await waitFor(() => expect(has('grades.filter')).toBe(true));
    await press('grades.filter');
    expect(textsOf('grades.filter')).toBe('maths');
    await press('grades.open');
    await waitFor(() => expect(has('grades.detail')).toBe(true));

    await press('grades.detail');
    await waitFor(() => expect(has('grades.detail')).toBe(false));
    expect(textsOf('grades.child')).toBe('stu-3188');
    expect(textsOf('grades.filter')).toBe('all');
  });
});

describe('the stored choice', () => {
  it('is used on the next start', async () => {
    await signIn();
    await waitFor(() => expect(has('home.forChild')).toBe(true));
    await unmount();
    userStorage.set(ACTIVE_CHILD_KEY, 'stu-3188');
    clearMockHandlers();
    installMocks({ latencyMs: [0, 0] });
    await boot();
    await waitFor(() => expect(has('home.forChild')).toBe(true), 5000);
    expect(textsOf('home.hero.identity')).toContain('Maya Haddad');
  });

  it('falls back to the primary child when the stored one is no longer linked', async () => {
    userStorage.set(ACTIVE_CHILD_KEY, 'stu-9999');
    await signIn();
    await waitFor(() => expect(has('home.forChild')).toBe(true), 5000);
    expect(textsOf('home.hero.identity')).toContain('Omar Haddad');
  });
});
