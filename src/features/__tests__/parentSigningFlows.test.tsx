// C25 flows through the real AppRoot on the mock backend: sign one agenda day and view it, sign all, the 409 and a
// failed export, excuse a late arrival, acknowledge a report card, acknowledge a conduct note and reply to one.
import React from 'react';
import { TextInput } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import * as Keychain from 'react-native-keychain';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { setupMockBackend, waitFor } from '../../mocks/__testutils__/mockApi';
import { db } from '../../mocks/db';
import { DEMO_LOGINS } from '../../mocks/seed/people';
import { AppRoot } from '../../navigation/AppRoot';
import { createRoleDrawer } from '../../navigation/createRoleDrawer';
import { openDrawerKey } from '../../navigation/openDrawerKey';
import { exportSignature, SignatureExportError } from '../../services/signatureImage';
import { resetStubPickerForTests } from '../../services/attachmentPicker';
import { userStorage } from '../../store/mmkv';
import { AgendaScreen } from '../agenda/screens/AgendaScreen';
import { AttendanceScreen } from '../attendance/screens/AttendanceScreen';
import { ConductScreen } from '../conduct/screens/ConductScreen';
import { ParentHomeScreen } from '../home/screens/ParentHomeScreen';
import { ReportCardScreen } from '../reportCards/screens/ReportCardScreen';
import { REPORT_CARD_ROUTE, ReportCardsScreen } from '../reportCards/screens/ReportCardsScreen';

jest.mock('@gorhom/bottom-sheet', () => ({
  ...require('@gorhom/bottom-sheet/mock'),
  BottomSheetFooter: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('../../api/files', () => require('../../mocks/__testutils__/rnUpload').filesMock());
jest.mock('../../services/signatureImage', () => ({
  ...jest.requireActual('../../services/signatureImage'),
  exportSignature: jest.fn(),
}));

jest.setTimeout(30_000);
setupMockBackend();

const keychain = Keychain as unknown as typeof Keychain & { __reset: () => void };
const exporter = exportSignature as jest.Mock;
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
    reportCards: { root: ReportCardsScreen, details: { [REPORT_CARD_ROUTE]: ReportCardScreen } },
    conduct: ConductScreen,
  },
  childSwitcher: true,
  withoutChild: ['home'],
});

let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
const all = (id: string) => renderer!.root.findAll(n => n.props.testID === id);
const has = (id: string) => all(id).length > 0;
const leaves = (n: ReactTestRenderer.ReactTestInstance): string[] => n.children.flatMap(c => (typeof c === 'string' ? [c] : leaves(c)));
const textsOf = (id: string): string => (has(id) ? leaves(all(id)[0]).join(' | ') : '');
const pressable = (id: string) => all(id).find(n => typeof n.type !== 'string' && typeof n.props.onPress === 'function');
const disabled = (id: string) => !!pressable(id)!.props.disabled;

async function press(id: string) {
  await waitFor(() => expect(pressable(id)).toBeDefined());
  await act(async () => {
    pressable(id)!.props.onPress();
  });
}

async function type(id: string, text: string) {
  await act(async () => {
    renderer!.root.findAllByType(TextInput).find(i => i.props.testID === id)!.props.onChangeText(text);
  });
}

async function draw() {
  await act(async () => {
    fireGestureHandler(getByGestureTestId('signSheet.pad.pan') as never, [{ x: 5, y: 5 }, { x: 50, y: 40 }, { x: 90, y: 10 }] as never);
  });
}

async function open(key: string, params?: Record<string, unknown>) {
  await act(async () => openDrawerKey(nav, key, params));
}

async function signIn(childId?: string) {
  await act(async () => {
    renderer = ReactTestRenderer.create(<AppRoot role="parent" drawer={Drawer} />);
  });
  await waitFor(() => expect(has('signIn.submit')).toBe(true), 5000);
  await type('signIn.email', DEMO_LOGINS.parent);
  await type('signIn.password', 'secret123');
  await press('signIn.submit');
  await waitFor(() => expect(has('home.forChild')).toBe(true), 5000);
  if (childId) {
    await press('home.hero.identity');
    await press(`childSwitcher.${childId}`);
    await waitFor(() => expect(textsOf('home.hero.identity')).toContain('Maya Haddad'));
  }
}

beforeEach(() => {
  keychain.__reset();
  userStorage.clearAll();
  resetStubPickerForTests();
  exporter.mockReset().mockResolvedValue({ uri: 'file:///cache/sig.png', name: 'sig.png', type: 'image/png', sizeBytes: 900 });
});

afterEach(async () => {
  await act(async () => renderer?.unmount());
  renderer = undefined;
});

describe('#23 sign the agenda', () => {
  it('one day: Sign waits for ink and the tick; then the page is signed and can be viewed (#24)', async () => {
    await signIn();
    await open('agenda');
    await press('agenda.toSign');
    await press('agenda.sign');
    await waitFor(() => expect(has('signSheet.pad')).toBe(true));
    expect(textsOf('signSheet.child')).toBe('Omar Haddad · EB9 B');
    expect(textsOf('signSheet.days')).toContain('7 periods');
    expect(disabled('signSheet.submit')).toBe(true);
    await draw();
    expect(disabled('signSheet.submit')).toBe(true);
    await press('signSheet.read');
    expect(disabled('signSheet.submit')).toBe(false);
    await type('signSheet.name', ' ');
    expect(disabled('signSheet.submit')).toBe(true);
    await type('signSheet.name', 'Fadi Haddad');
    await type('signSheet.note', 'Seen, thank you.');
    await press('signSheet.submit');
    await waitFor(() => expect(textsOf('toast')).toContain('Agenda signed ✓'));
    await waitFor(() => expect(has('agenda.signature.signed')).toBe(true));
    expect(has('signSheet.pad')).toBe(false);
    expect(has('agenda.toSign')).toBe(false);
    await press('agenda.signature.view');
    await waitFor(() => expect(textsOf('signatureSheet.details')).toContain('Signed by Fadi Haddad'));
    expect(textsOf('signatureSheet.note')).toContain('Seen, thank you.');
    await open('home');
    await waitFor(() => expect(has('home.forChild.agendaUnsigned')).toBe(false));
  });

  it('sign all: both of Maya’s days with one signature', async () => {
    await signIn(MAYA);
    await open('agenda');
    await waitFor(() => expect(textsOf('agenda.toSign')).toContain('2 days to sign'));
    expect(textsOf('agenda.signAll')).toBe('Sign all (2)');
    await press('agenda.signAll');
    await waitFor(() => expect(textsOf('signSheet.days')).toContain('Pages to sign'));
    await draw();
    await press('signSheet.read');
    await press('signSheet.submit');
    await waitFor(() => expect(textsOf('toast')).toContain('2 days signed ✓'));
    await waitFor(() => expect(has('agenda.toSign')).toBe(false));
    expect(Object.keys(db.agendaSignatures[MAYA])).toEqual(['2026-11-12', '2026-11-13']);
  });

  it('a failed export stays in the sheet; signed meanwhile by the other parent closes it', async () => {
    await signIn();
    await open('agenda', { date: '2026-11-13' });
    await press('agenda.sign');
    await waitFor(() => expect(has('signSheet.pad')).toBe(true));
    await draw();
    await press('signSheet.read');
    exporter.mockRejectedValueOnce(new SignatureExportError());
    await press('signSheet.submit');
    await waitFor(() => expect(textsOf('signSheet.error')).toContain('We couldn’t read your signature'));
    db.agendaSignatures['stu-1041']['2026-11-13'] = { signerUserId: 'u-202', signer: 'Rania Haddad', signedAt: '2026-11-13T18:00:00Z', variant: 2 };
    await press('signSheet.submit');
    await waitFor(() => expect(textsOf('toast')).toContain('This page is already signed.'));
    await waitFor(() => expect(textsOf('agenda.signature.signedBy')).toContain('Rania Haddad'));
    expect(has('signSheet.pad')).toBe(false);
  });
});

it('#23 sign all: when one day was signed meanwhile, says nothing was saved and shows the days left', async () => {
  await signIn(MAYA);
  await open('agenda');
  await press('agenda.signAll');
  await waitFor(() => expect(has('signSheet.pad')).toBe(true));
  await draw();
  await press('signSheet.read');
  db.agendaSignatures[MAYA] = { '2026-11-12': { signerUserId: 'u-202', signer: 'Rania Haddad', signedAt: '2026-11-12T18:00:00Z', variant: 2 } };
  await press('signSheet.submit');
  await waitFor(() => expect(textsOf('toast')).toContain('so nothing was saved'));
  await waitFor(() => expect(textsOf('agenda.toSign')).toContain('1 day to sign'));
  expect(has('agenda.signAll')).toBe(false);
});

it('#26 excuse: needs something, sends a reason, then offers to change it', async () => {
  await signIn();
  await open('attendance');
  await press('attendance.alert.att-8841.explain');
  await waitFor(() => expect(textsOf('excuseSheet.subtitle')).toBe('Thu 12 Nov · sent to the school office'));
  await press('excuseSheet.submit');
  expect(textsOf('excuseSheet.error')).toContain('Choose a reason');
  await press('excuseSheet.reason.trafficTransportDelay');
  expect(has('excuseSheet.error')).toBe(false);
  await press('excuseSheet.file.files');
  await waitFor(() => expect(textsOf('excuseSheet.file')).toContain('work.pdf'));
  await press('excuseSheet.submit');
  await waitFor(() => expect(textsOf('toast')).toContain('Reason sent to the school ✓'));
  await waitFor(() => expect(textsOf('attendance.alert.att-8841')).toContain('Reason sent to the office'));
  expect(textsOf('attendance.alert.att-8841.explain')).toBe('Change the reason');
  expect(db.files.some(f => f.purpose === 'excuse')).toBe(true);
  // Reviewed while the sheet is open: the office's answer wins.
  await press('attendance.alert.att-8841.explain');
  await waitFor(() => expect(has('excuseSheet.replaces')).toBe(true));
  db.attendance['stu-1041']['term-1'].pendingAlerts[0].excuseStatus = 'approved';
  await press('excuseSheet.reason.familyReason');
  await press('excuseSheet.submit');
  await waitFor(() => expect(textsOf('toast')).toContain('already been reviewed'));
  await waitFor(() => expect(has('attendance.alert.att-8841.explain')).toBe(false));
});

it('#18 report card: the tick is required, then the card is acknowledged', async () => {
  await signIn();
  const card = db.reportCards.find(c => c.studentId === 'stu-1041' && !c.acknowledgedBy)!;
  await open('reportCards');
  await waitFor(() => expect(textsOf('reportCards.list')).toContain('Signature needed'));
  await act(async () => {
    nav.navigate('reportCards', { screen: REPORT_CARD_ROUTE, params: { reportCardId: card.id } });
  });
  await press('reportCard.acknowledge');
  await press('ackSheet.submit');
  expect(textsOf('ackSheet.tick')).toContain('Please tick the box to sign.');
  await press('ackSheet.read');
  await press('ackSheet.submit');
  await waitFor(() => expect(textsOf('toast')).toContain('Report card acknowledged ✓'));
  await waitFor(() => expect(has('reportCard.acknowledged')).toBe(true));
  expect(has('reportCard.acknowledge')).toBe(false);
  expect(card.acknowledgedBy).toBe('Fadi Haddad');
});

it('#20/#21 conduct: acknowledge an office note (no reply), reply to a teacher', async () => {
  await signIn();
  await open('conduct');
  await waitFor(() => expect(has('conduct.note.cn-803.acknowledge')).toBe(true));
  expect(has('conduct.note.cn-803.reply')).toBe(false);
  expect(has('conduct.note.cn-805.acknowledge')).toBe(false);
  await press('conduct.note.cn-803.acknowledge');
  await waitFor(() => expect(textsOf('toast')).toContain('Note acknowledged ✓'));
  await waitFor(() => expect(has('conduct.note.cn-803.acknowledged')).toBe(true));
  await press('conduct.note.cn-802.reply');
  await waitFor(() => expect(textsOf('replySheet.note')).toContain('Map exercise not handed in.'));
  const input = () => renderer!.root.findAllByType(TextInput).find(i => i.props.testID === 'replySheet.text')!;
  expect(input().props.value).toBe('Thank you, noted. We will talk to Omar about it.');
  await type('replySheet.text', ' ');
  await press('replySheet.submit');
  expect(textsOf('replySheet.error')).toContain('Write your reply first.');
  await type('replySheet.text', 'He will hand it in tomorrow.');
  await press('replySheet.submit');
  await waitFor(() => expect(textsOf('toast')).toContain('Reply sent to Ms. Salameh ✓'));
  await waitFor(() => expect(has('conduct.note.cn-802.replySent')).toBe(true));
  expect(has('conduct.note.cn-802.acknowledge')).toBe(false);
  expect(db.conversations.some(c => c.messages.some(m => m.text === 'He will hand it in tomorrow.'))).toBe(true);
});
