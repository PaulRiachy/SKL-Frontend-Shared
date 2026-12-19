// C13 + C14 + C15 + C16 + C17 flows on the mock backend, through the real AppRoot (as shell.test.tsx): sign-in validation and
// errors, the forgot / reset sheet, Home tiles and cards opening their drawer keys, and a notification tap
// marking the row read and opening its target. Device behaviour (gestures, RTL) is covered by Detox.
import React from 'react';
import { Linking, TextInput } from 'react-native';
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
import { AgendaScreen } from '../agenda/screens/AgendaScreen';
import { AttendanceScreen } from '../attendance/screens/AttendanceScreen';
import { CalendarScreen } from '../calendar/screens/CalendarScreen';
import { ExamTimetableScreen } from '../exams/screens/ExamTimetableScreen';
import { HomeworkScreen } from '../homework/screens/HomeworkScreen';
import { StudentHomeScreen } from '../home/screens/StudentHomeScreen';
import { NotificationsScreen } from '../notifications/screens/NotificationsScreen';
import { TimetableScreen } from '../timetable/screens/TimetableScreen';
import { GradesScreen } from '../grades/screens/GradesScreen';
import { REPORT_CARD_ROUTE, ReportCardsScreen } from '../reportCards/screens/ReportCardsScreen';
import { ReportCardScreen } from '../reportCards/screens/ReportCardScreen';
import { clearReminders, scheduledReleaseReminders } from '../../services/localReminders';

jest.mock('@gorhom/bottom-sheet', () => ({
  ...require('@gorhom/bottom-sheet/mock'),
  BottomSheetFooter: ({ children }: { children: React.ReactNode }) => children,
}));

setupMockBackend();

// Node's FormData can't carry RN's { uri, name, type } file descriptor: upload as RN would (getParts), C16.
jest.mock('../../api/files', () => {
  const actual = jest.requireActual('../../api/files');
  const { api: client } = jest.requireActual('../../api/client');
  const { endpoints: registry } = jest.requireActual('../../api/endpoints');
  return {
    ...actual,
    uploadFile: jest.fn((file: { uri: string; name: string; type: string }, purpose: string) =>
      client.call(registry.files.upload, {
        body: {
          getParts: () => [
            { fieldName: 'file', uri: file.uri, name: file.name, type: actual.normalizeMimeType(file) },
            { fieldName: 'purpose', string: purpose },
          ],
        },
      }),
    ),
  };
});

const keychain = Keychain as unknown as typeof Keychain & { __reset: () => void };

const Drawer = createRoleDrawer({
  screens: {
    home: StudentHomeScreen,
    notifications: NotificationsScreen,
    timetable: TimetableScreen,
    calendar: CalendarScreen,
    grades: GradesScreen,
    reportCards: { root: ReportCardsScreen, details: { [REPORT_CARD_ROUTE]: ReportCardScreen } },
    homework: HomeworkScreen,
    agenda: AgendaScreen,
    materials: createPlaceholderScreen('materials'),
    attendance: AttendanceScreen,
    examTimetable: ExamTimetableScreen,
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

  it('"I have a code" opens the reset form with a code field that must be filled', async () => {
    await boot();
    await type('signIn.email', DEMO_LOGINS.student);
    await press('signIn.forgot');
    await waitFor(() => expect(has('forgot.submit')).toBe(true));
    await press('forgot.submit');
    await waitFor(() => expect(has('forgot.haveCode')).toBe(true));
    await press('forgot.haveCode');
    await waitFor(() => expect(has('reset.code')).toBe(true));
    await type('reset.password', 'Abcdef1!');
    await type('reset.confirm', 'Abcdef1!');
    await press('reset.submit');
    expect(textsOf('reset.code.error')).toContain('Enter the code');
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
    await waitFor(() => expect(has('timetable.days')).toBe(true));
  });

  it('cards open their module', async () => {
    await signInAsStudent();
    await waitFor(() => expect(has('home.card.attendance')).toBe(true));
    await press('home.card.attendance');
    await waitFor(() => expect(has('attendance.hero')).toBe(true));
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
    await waitFor(() => expect(has('grades.header')).toBe(true));
    await waitFor(() => expect(db.notifications.find(n => n.id === 'ntf-1')!.read).toBe(true));
    expect(db.studentBadges['u-1041'].notifications).toBe(1);
  });

  it('a homework notification opens that homework, and the drawer then opens the plain list', async () => {
    const sheetOpen = () => byId('homeworkSheet').some(n => n.props.visible === true);
    await openFeed();
    await press('notifications.row.ntf-2');
    await waitFor(() => expect(sheetOpen() && has('homeworkSheet.title')).toBe(true), 5000);
    expect(textsOf('homeworkSheet.title').join(' ')).toContain('Map exercise');
    await press('homeworkSheet.close');
    expect(sheetOpen()).toBe(false);
    await press('drawer.item.home');
    await press('drawer.item.homework');
    await waitFor(() => expect(has('homework.stats')).toBe(true), 5000);
    expect(sheetOpen()).toBe(false);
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

describe('#06 timetable', () => {
  async function openTimetable() {
    await signInAsStudent();
    await waitFor(() => expect(has('home.rest.timetable')).toBe(true), 5000);
    await press('home.rest.timetable');
    await waitFor(() => expect(has('timetable.row.P1')).toBe(true), 5000);
  }
  const row = (id: string) => byId(id).find(n => 'period' in n.props)!.props;

  it('today (Mon 16 Nov, 09:41) is selected: P3 is Now, P1–P2 are past, breaks in place', async () => {
    await openTimetable();
    expect(byId('timetable.days.2026-11-16')[0].props.accessibilityState).toEqual({ selected: true });
    expect(has('timetable.today')).toBe(true);
    expect(textsOf('timetable.dayLine').join('')).toContain('Mon 16 Nov');
    expect(row('timetable.row.P3')).toMatchObject({ subject: 'English', now: true, past: false });
    expect(row('timetable.row.P1')).toMatchObject({ subject: 'Arabic', past: true });
    expect(row('timetable.row.P2')).toMatchObject({ subject: 'Mathematics', person: 'Ms. Khoury', room: '204', past: true });
    expect(row('timetable.row.P5')).toMatchObject({ now: false, past: false });
    expect(has('timetable.break.10:20')).toBe(true);
    expect(has('timetable.break.12:20')).toBe(true);
  });

  it('the online lesson (P4) joins through its link', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await openTimetable();
    expect(row('timetable.row.P4')).toMatchObject({ joinUrl: 'https://meet.alarz.edu.lb/eb9b-bio', room: undefined });
    await press('timetable.row.P4.join');
    expect(open).toHaveBeenCalledWith('https://meet.alarz.edu.lb/eb9b-bio');
  });

  it('a day chip filters on the phone: Tuesday in the prototype order, nothing dimmed', async () => {
    await openTimetable();
    await press('timetable.days.2026-11-17');
    await waitFor(() => expect(row('timetable.row.P1').subject).toBe('Physics & Chemistry'));
    expect(row('timetable.row.P1').past).toBe(false);
    expect(row('timetable.row.P7').subject).toBe('Life & Earth Sciences');
    expect(has('timetable.today')).toBe(false);
  });

  it('the header calendar button opens #07', async () => {
    await openTimetable();
    await press('timetable.calendar');
    await waitFor(() => expect(has('calendar.grid')).toBe(true), 5000);
  });

  it('empty scenario: pull to refresh shows the week empty state', async () => {
    await openTimetable();
    setMockScenario('empty');
    await act(async () => {
      await renderer!.root.findAll(n => typeof n.props.onRefresh === 'function')[0].props.onRefresh();
    });
    await waitFor(() => expect(has('timetable.empty')).toBe(true), 5000);
  });
});

describe('#07 calendar', () => {
  async function openCalendar() {
    await signInAsStudent();
    await waitFor(() => expect(has('home.rest.timetable')).toBe(true), 5000);
    await press('home.rest.timetable');
    await waitFor(() => expect(has('timetable.calendar')).toBe(true), 5000);
    await press('timetable.calendar');
    await waitFor(() => expect(has('calendar.list')).toBe(true), 5000);
  }
  const listCount = () => byId('calendar.list')[0].findAll(n => typeof n.props.type === 'string' && 'date' in n.props && typeof n.type !== 'string').length;

  it('November: dots and the upcoming list from today', async () => {
    await openCalendar();
    expect(textsOf('calendar.grid.title')).toContain('November 2026');
    expect(has('calendar.grid.dots.2026-11-18')).toBe(true);
    expect(has('calendar.grid.dots.2026-11-17')).toBe(false);
    expect(textsOf('calendar.listTitle')).toContain('Upcoming');
    expect(listCount()).toBe(6);
  });

  it('tapping a day filters; Show all and a second tap clear it', async () => {
    await openCalendar();
    await press('calendar.grid.day.2026-11-18');
    await waitFor(() => expect(textsOf('calendar.listTitle')).toContain('18 November'));
    expect(listCount()).toBe(2);
    await press('calendar.showAll');
    await waitFor(() => expect(listCount()).toBe(6));
    await press('calendar.grid.day.2026-11-17');
    await waitFor(() => expect(has('calendar.empty')).toBe(true));
    expect(textsOf('calendar.empty')).toContain('No events on 17 November');
  });

  it('next month loads December', async () => {
    await openCalendar();
    await press('calendar.grid.next');
    await waitFor(() => expect(textsOf('calendar.grid.title')).toContain('December 2026'));
    await waitFor(() => expect(listCount()).toBe(4));
    expect(textsOf('calendar.list').join(' ')).toContain('1st term exams end');
  });

  it('a month not loaded yet never reads as "no events" (offline)', async () => {
    await openCalendar();
    setMockScenario('offline');
    // December was prefetched while online; January was not.
    await press('calendar.grid.next');
    await waitFor(() => expect(textsOf('calendar.grid.title')).toContain('December 2026'));
    await press('calendar.grid.next');
    await waitFor(() => expect(textsOf('calendar.grid.title')).toContain('January 2027'));
    expect(has('calendar.empty')).toBe(false);
    expect(has('calendar.list')).toBe(false);
    expect(has('calendar.grid.dots.2027-01-01')).toBe(false);
    // Once it has failed, the grid stays and says so under it, so the student can go back (C22).
    await waitFor(() => expect(has('calendar.monthError')).toBe(true), 8000);
    expect(has('calendar.error')).toBe(false);
    await press('calendar.grid.prev');
    await waitFor(() => expect(has('calendar.list')).toBe(true));
  }, 20000);

  it('a deadline opens the homework screen', async () => {
    await openCalendar();
    await press('calendar.item.2026-11-18.0');
    await waitFor(() => expect(has('homework.stats')).toBe(true), 5000);
  });
});

describe('#22 agenda', () => {
  async function openAgenda() {
    await signInAsStudent();
    await waitFor(() => expect(has('home.card.agenda')).toBe(true), 5000);
    await press('home.card.agenda');
    await waitFor(() => expect(has('agenda.week')).toBe(true), 5000);
  }

  it('opens on today: unsigned, covered lessons, later today, the ask-your-parent block', async () => {
    await openAgenda();
    await waitFor(() => expect(has('agenda.day')).toBe(true), 5000);
    expect(textsOf('agenda.dayTitle')).toContain('Today · Mon 16 Nov');
    expect(textsOf('agenda.dayStatus')).toContain('Not signed yet');
    expect(has('agenda.day.laterToday')).toBe(true);
    expect(has('agenda.signature.unsigned')).toBe(true);
  });

  it('the previous week: Tuesday is signed by Fadi Haddad, without the parent note', async () => {
    await openAgenda();
    await press('agenda.week.prev');
    await waitFor(() => expect(has('agenda.week.2026-11-10')).toBe(true), 5000);
    await press('agenda.week.2026-11-10');
    await waitFor(() => expect(has('agenda.signature.signedBy')).toBe(true), 5000);
    expect(textsOf('agenda.signature.signedBy').join('')).toContain('Signed by Fadi Haddad');
    expect(has('agenda.signature.note')).toBe(false);
    expect(textsOf('agenda.week.signedCount')).toContain('Signed 4/5');
  });

  it('next week: an upcoming day with nothing logged reads "Nothing yet"', async () => {
    await openAgenda();
    await press('agenda.week.next');
    await waitFor(() => expect(has('agenda.week.2026-11-24')).toBe(true), 5000);
    await press('agenda.week.2026-11-24');
    await waitFor(() => expect(has('agenda.nothingYet')).toBe(true), 5000);
    expect(textsOf('agenda.dayStatus')).toContain('Upcoming');
  });

  it('a week that fails keeps the strip, to go back (offline)', async () => {
    await openAgenda();
    await waitFor(() => expect(has('agenda.day')).toBe(true), 5000);
    await act(async () => setMockScenario('offline'));
    // One week back may be prefetched; three are not.
    await press('agenda.week.prev');
    await press('agenda.week.prev');
    await press('agenda.week.prev');
    await waitFor(() => expect(has('agenda.weekError')).toBe(true), 8000);
    expect(has('agenda.error')).toBe(false);
    expect(has('agenda.nothingYet')).toBe(false);
    await press('agenda.week.next');
    await press('agenda.week.next');
    await press('agenda.week.next');
    await waitFor(() => expect(has('agenda.day')).toBe(true));
  }, 20000);
});

describe('#25 attendance', () => {
  it('rate, counts and recent days', async () => {
    await signInAsStudent();
    await waitFor(() => expect(has('home.card.attendance')).toBe(true), 5000);
    await press('home.card.attendance');
    await waitFor(() => expect(has('attendance.days')).toBe(true), 5000);
    expect(textsOf('attendance.hero')).toEqual(expect.arrayContaining(['97%', '32 of 33 days']));
    expect(has('attendance.day.2026-11-12')).toBe(true);
    expect(all('attendance.counts.present')[0].props.accessibilityLabel).toBe('Present: 31');
  });
});

describe('#19 exam timetable', () => {
  async function openExams() {
    await signInAsStudent();
    await waitFor(() => expect(has('home.nextExam.action')).toBe(true), 5000);
    await press('home.nextExam.action');
    await waitFor(() => expect(has('exams.list')).toBe(true), 5000);
  }

  it('next exam, the day-by-day list and the completed tab', async () => {
    await openExams();
    expect(textsOf('exams.next')).toEqual(expect.arrayContaining(['French', 'days away']));
    expect(has('exams.item.ex-freb9')).toBe(true);
    expect(textsOf('exams.item.ex-freb9.countdown')).toContain('in 10 d');
    expect(textsOf('exams.rules')).toContain('Bring your student ID card');
    await act(async () => {
      byId('exams.tabs')[0].props.onChange('done');
    });
    await waitFor(() => expect(has('exams.completed')).toBe(true));
    expect(textsOf('exams.done.0')).toEqual(expect.arrayContaining(['35/40', '17.5/20']));
  });

  it('Add to calendar on a row saves the event and confirms', async () => {
    const calendar = (require('react-native-calendar-events') as { default: { saveEvent: jest.Mock } }).default;
    calendar.saveEvent.mockClear();
    await openExams();
    await press('exams.item.ex-freb9.addToCalendar');
    await waitFor(() => expect(calendar.saveEvent).toHaveBeenCalledWith('French', expect.objectContaining({ startDate: '2026-11-26T06:00:00.000Z' })));
  });

  it('empty scenario shows the exams empty state', async () => {
    await signInAsStudent();
    setMockScenario('empty');
    await waitFor(() => expect(has('home.nextExam.action')).toBe(true), 5000);
    await press('home.nextExam.action');
    await waitFor(() => expect(has('exams.empty')).toBe(true), 5000);
  });
});

/** The KPI tile nests its pressable under a same-testID wrapper: press the node that has onPress. */
async function pressKpi(id: string) {
  // Loading tiles carry the same testID but no onPress: wait for the loaded one.
  await waitFor(() => expect(byId(id).some(n => typeof n.props.onPress === 'function')).toBe(true), 5000);
  await act(async () => {
    byId(id).find(n => typeof n.props.onPress === 'function')!.props.onPress();
  });
}

describe('#12 homework / #13 sheet', () => {
  // Sheet + upload + hand-in + refetch of several modules: longer than the 5 s default.
  jest.setTimeout(20_000);

  async function openHomework() {
    await signInAsStudent();
    await waitFor(() => expect(has('home.hero.kpi.1')).toBe(true), 5000);
    await pressKpi('home.hero.kpi.1');
    await waitFor(() => expect(has('homework.stats')).toBe(true), 5000);
  }

  it('stats, sections in prototype order, chips filter on the phone', async () => {
    await openHomework();
    expect(has('homework.section.missing')).toBe(true);
    expect(has('homework.section.submitted')).toBe(false); // All hides empty sections
    expect(has('homework.card.hw-366')).toBe(true);
    await press('homework.chips.submitted');
    await waitFor(() => expect(has('homework.nothingHere')).toBe(true));
    await press('homework.chips.marked');
    await waitFor(() => expect(has('homework.card.hw-371')).toBe(true));
    expect(has('homework.card.hw-412')).toBe(false);
  });

  it('a marked homework: mark, feedback, the handed-in file, no hand-in', async () => {
    await openHomework();
    await press('homework.card.hw-371');
    await waitFor(() => expect(has('homeworkSheet.feedback')).toBe(true), 5000);
    expect(has('homeworkSheet.mark')).toBe(true);
    expect(has('homeworkSheet.file.fil-hw371')).toBe(true);
    expect(has('homeworkSheet.submit')).toBe(false);
  });

  it('returned for redo: the reason; hand in a photo + a PDF once → Submitted', async () => {
    await openHomework();
    await press('homework.card.hw-412');
    await waitFor(() => expect(has('homeworkSheet.redo')).toBe(true), 5000);
    await press('homeworkSheet.submit');
    await waitFor(() => expect(has('homeworkSheet.dropzone.error')).toBe(true)); // attach first
    // Two pages in one hand-in: a photo, then a PDF.
    await press('homeworkSheet.dropzone.camera');
    await waitFor(() => expect(has('homeworkSheet.dropzone.file.0')).toBe(true));
    await press('homeworkSheet.dropzone.files');
    await waitFor(() => expect(has('homeworkSheet.dropzone.file.1')).toBe(true));
    await press('homeworkSheet.submit');
    await waitFor(() => expect(textsOf('toast.message')).toContain('Homework submitted ✓'), 5000);
    expect(db.homeworkState['hw-412']['stu-1041']).toMatchObject({ status: 'submitted', late: false });
    expect(db.homeworkState['hw-412']['stu-1041'].files?.map(f => f.contentType)).toEqual(['image/jpeg', 'application/pdf']);
    await waitFor(() => expect(has('homework.section.submitted')).toBe(true), 5000);
  });

  it('missing: "Submit late" and the overdue warning; the toast names the teacher', async () => {
    await openHomework();
    await press('homework.card.hw-366');
    await waitFor(() => expect(has('homeworkSheet.overdue')).toBe(true), 5000);
    await press('homeworkSheet.dropzone.camera');
    await waitFor(() => expect(has('homeworkSheet.dropzone.file.0')).toBe(true));
    await press('homeworkSheet.submit');
    await waitFor(() => expect(textsOf('toast.message')).toContain('Submitted late ✓ · Ms. Salameh notified'), 5000);
  });

  it('empty scenario shows the homework empty state', async () => {
    await signInAsStudent();
    setMockScenario('empty');
    await waitFor(() => expect(has('home.hero.kpi.1')).toBe(true), 5000);
    await pressKpi('home.hero.kpi.1');
    await waitFor(() => expect(has('homework.empty')).toBe(true), 5000);
  });
});

describe('#14 grades / #15 subject marks', () => {
  async function openGrades() {
    await signInAsStudent();
    await waitFor(() => expect(has('drawer.item.grades')).toBe(true), 5000);
    await press('drawer.item.grades');
    await waitFor(() => expect(has('grades.ring')).toBe(true), 5000);
  }

  it('hero without rank (setting off), the trend chart and the subjects', async () => {
    await openGrades();
    expect(textsOf('grades.ring')).toEqual(expect.arrayContaining(['15.6', 'General average', 'Very good', '8 subjects']));
    expect(has('grades.ring.rank')).toBe(false);
    expect(textsOf('grades.chart')).toEqual(expect.arrayContaining(['EB8 T1', '13.6', 'This term', '+0.9 since last term']));
    expect(textsOf('grades.subject.sub-m')).toEqual(expect.arrayContaining(['Mathematics', '3 marks', '17.9', 'Excellent']));
    expect(textsOf('grades.subject.sub-pe')).toContain('Not counted');
  });

  it('a subject opens its published marks; the draft exam is not there', async () => {
    await openGrades();
    await press('grades.subject.sub-m');
    await waitFor(() => expect(has('subjectSheet.list')).toBe(true), 5000);
    expect(textsOf('subjectSheet.count')).toContain('3 graded assessments');
    expect(has('subjectSheet.item.asm-94')).toBe(true);
    expect(has('subjectSheet.item.asm-99')).toBe(false);
    expect(textsOf('subjectSheet.item.asm-71')).toEqual(expect.arrayContaining(['35/40', '17.5/20']));
  });

  it('empty scenario shows the grades empty state', async () => {
    await signInAsStudent();
    await waitFor(() => expect(has('drawer.item.grades')).toBe(true), 5000);
    setMockScenario('empty');
    await press('drawer.item.grades');
    await waitFor(() => expect(has('grades.empty')).toBe(true), 5000);
  });
});

describe('#16 report cards / #17 report card', () => {
  jest.setTimeout(20_000);
  beforeEach(() => clearReminders());

  async function openReportCards() {
    await signInAsStudent();
    await waitFor(() => expect(has('drawer.item.reportCards')).toBe(true), 5000);
    await press('drawer.item.reportCards');
    await waitFor(() => expect(has('reportCards.list')).toBe(true), 5000);
  }

  it('the current term is locked with a countdown; Notify me sets a local reminder', async () => {
    await openReportCards();
    expect(textsOf('reportCards.locked.days')).toContain('25'); // 16 Nov → 11 Dec
    await press('reportCards.locked.notify');
    await waitFor(() => expect(scheduledReleaseReminders()).toEqual([expect.objectContaining({ date: '2026-12-11' })]));
    await waitFor(() => expect(textsOf('reportCards.locked.notify')).toContain('Reminder set'));
  });

  it('a released card opens the snapshot and Download PDF opens the signed link', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await openReportCards();
    expect(textsOf('reportCards.item.rc-1041-eb8-t3')).toEqual(expect.arrayContaining(['14.7/20', 'Very good']));
    await press('reportCards.item.rc-1041-eb8-t3');
    await waitFor(() => expect(has('reportCard.subjects')).toBe(true), 5000);
    expect(textsOf('reportCard.subject.sub-ar')).toEqual(expect.arrayContaining(['Arabic', '13.8', '13.0', 'تحسّن ملحوظ في التعبير.']));
    expect(has('reportCard.ring.rank')).toBe(false);
    expect(textsOf('reportCard.coordinator')).toContain('Mrs. Nada Frem');
    await press('reportCard.pdf');
    await waitFor(() => expect(open).toHaveBeenCalledWith(expect.stringContaining('rc-1041-eb8-t3_v1_norank.pdf')));
  });

  it('a PDF that times out once (503) is retried and opens', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await openReportCards();
    await press('reportCards.item.rc-1041-eb8-t1');
    await waitFor(() => expect(has('reportCard.pdf')).toBe(true), 5000);
    await press('reportCard.pdf');
    await waitFor(() => expect(open).toHaveBeenCalledWith(expect.stringContaining('rc-1041-eb8-t1_v1_norank.pdf')), 5000);
    expect(db.reportCardPdfAttempts['rc-1041-eb8-t1']).toBe(2);
  });

  it('empty scenario shows the report cards empty state', async () => {
    await signInAsStudent();
    await waitFor(() => expect(has('drawer.item.reportCards')).toBe(true), 5000);
    setMockScenario('empty');
    await press('drawer.item.reportCards');
    await waitFor(() => expect(has('reportCards.empty')).toBe(true), 5000);
  });
});
