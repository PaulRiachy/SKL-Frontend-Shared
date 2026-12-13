// C21 flows on the mock backend through the real AppRoot (as conductNewsFlows.test.tsx): #30 Fees and #32
// receipt, #33 Profile, #34 Edit profile, #35 Settings, #36 Change password, #37 Help, and the biometric lock.
import React from 'react';
import { Alert, Linking } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import * as Keychain from 'react-native-keychain';
import { resetSessionForTests } from '../../api/session';
import { setupMockBackend, waitFor } from '../../mocks/__testutils__/mockApi';
import { db } from '../../mocks/db';
import { DEMO_LOGINS } from '../../mocks/seed/people';
import { setMockScenario } from '../../mocks/scenarios';
import { AppRoot } from '../../navigation/AppRoot';
import { createRoleDrawer } from '../../navigation/createRoleDrawer';
import { prefs, userStorage } from '../../store/mmkv';
import { FeesScreen } from '../fees/screens/FeesScreen';
import { HelpScreen } from '../help/screens/HelpScreen';
import { StudentHomeScreen } from '../home/screens/StudentHomeScreen';
import { PROFILE_ROUTE } from '../profile/routes';
import { StudentProfileScreen } from '../profile/screens/StudentProfileScreen';
import { SettingsScreen } from '../settings/screens/SettingsScreen';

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
    fees: FeesScreen,
    settings: { root: SettingsScreen, details: { [PROFILE_ROUTE]: StudentProfileScreen } },
    help: HelpScreen,
  },
});

let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
const all = (id: string) => renderer!.root.findAll(n => n.props.testID === id);
const has = (id: string) => all(id).length > 0;
const textsOf = (id: string): string[] =>
  all(id)[0]
    .findAll(n => typeof n.props.children === 'string' || typeof n.props.children === 'number')
    .map(n => String(n.props.children).replace(/[⁦-⁩]/g, ''));
const allTexts = () => renderer!.root.findAll(n => typeof n.props.children === 'string').map(n => String(n.props.children));

let openURL: jest.SpyInstance;

beforeEach(() => {
  keychain.__reset();
  userStorage.clearAll();
  prefs.remove('biometrics');
  prefs.remove('appearance');
  prefs.remove('language');
  openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true as never);
});

afterEach(async () => {
  await act(async () => renderer?.unmount());
  renderer = undefined;
  openURL.mockRestore();
});

async function press(id: string) {
  await act(async () => {
    all(id)
      .find(n => typeof n.type !== 'string' && typeof n.props.onPress === 'function')!
      .props.onPress();
  });
}

async function type(id: string, text: string) {
  await act(async () => {
    renderer!.root.findAll(n => n.props.testID === id && n.props.onChangeText)[0].props.onChangeText(text);
  });
}

async function launch() {
  await act(async () => {
    renderer = ReactTestRenderer.create(<AppRoot role="student" drawer={Drawer} appVersion="1.0" />);
  });
}

async function signIn(password = 'secret123') {
  await waitFor(() => expect(has('signIn.submit')).toBe(true), 5000);
  await type('signIn.email', DEMO_LOGINS.student);
  await type('signIn.password', password);
  await press('signIn.submit');
  await waitFor(() => expect(has('drawer.item.fees')).toBe(true), 5000);
}

async function openKey(key: string, ready: string) {
  await launch();
  await signIn();
  await press(`drawer.item.${key}`);
  await waitFor(() => expect(has(ready)).toBe(true), 5000);
}

describe('#30 fees, #32 receipt', () => {
  it('balance, no Pay button, invoices, history, receipt PDF', async () => {
    await openKey('fees', 'fees.row.fee-0');
    expect(textsOf('fees.hero')).toEqual(
      expect.arrayContaining(['Outstanding balance', '2 items to pay', 'Next due 30 Nov · USD', '$1,770']),
    );
    expect(textsOf('fees.managed')).toContain('Fees are managed by a parent account');
    expect(textsOf('fees.row.fee-1')).toEqual(expect.arrayContaining(['School bus — 1st term', '$320', 'Unpaid']));
    expect(allTexts().some(s => /\bpay now\b|checkout/i.test(s))).toBe(false);

    await press('fees.row.fee-2');
    await waitFor(() => expect(has('receipt.details')).toBe(true));
    expect(textsOf('receipt.details')).toEqual(expect.arrayContaining(['Amount', '$1,450', 'Paid', 'Card']));
    await press('receipt.download');
    await waitFor(() => expect(openURL).toHaveBeenCalledWith(expect.stringContaining('AlArz_Receipt_ARZ-FO-1074.pdf')));
  });

  it('empty scenario', async () => {
    setMockScenario('empty');
    await openKey('fees', 'fees.empty');
  });
});

describe('#33 profile', () => {
  it('opens from the Home identity card; hero, details and contacts', async () => {
    await launch();
    await signIn();
    await waitFor(() => expect(has('home.hero.identity')).toBe(true), 5000);
    await press('home.hero.identity');
    await waitFor(() => expect(has('profile.hero')).toBe(true), 5000);
    expect(textsOf('profile.hero')).toEqual(
      expect.arrayContaining(['OH', 'Omar Haddad', 'EB9 B · Student ARZ-S-1041', '15.6/20 · 1st term average']),
    );
    expect(textsOf('profile.personal')).toEqual(
      expect.arrayContaining(['EB9 B · Brevet class', 'Ms. Khoury', '97%', 'Brevet · June 2027', 'o.haddad@alarz.edu.lb']),
    );
    expect(textsOf('profile.contacts')).toEqual(expect.arrayContaining(['Father', '+961 3 445 908', 'Achrafieh, Beirut']));
  });
});

describe('#35 settings, #34 edit profile', () => {
  it('a switch saves; a failed save flips back', async () => {
    await openKey('settings', 'settings.notify.grades.switch');
    expect(has('settings.notify.fees')).toBe(false); // not a student key
    const checked = () =>
      all('settings.notify.grades.switch').find(n => n.props.accessibilityState)!.props.accessibilityState.checked;
    const before = checked();
    await press('settings.notify.grades.switch');
    await waitFor(() => expect(allTexts()).toContain(before ? 'Grades posted off' : 'Grades posted on'));
    expect(checked()).toBe(!before);
    setMockScenario('offline');
    await press('settings.notify.grades.switch');
    await waitFor(() => expect(checked()).toBe(!before));
  });

  it('the phone is checked, saved as E.164; name and email are read-only', async () => {
    await openKey('settings', 'settings.notify.grades.switch');
    await press('settings.identity');
    await waitFor(() => expect(has('editProfile.save')).toBe(true));
    expect(has('editProfile.name')).toBe(true);
    expect(all('editProfile.name').some(n => n.props.onChangeText)).toBe(false);
    await type('editProfile.phone', '12');
    await press('editProfile.save');
    expect(allTexts().some(s => s.startsWith('Use the international format'))).toBe(true);
    await type('editProfile.phone', '+961 70 555 111');
    await press('editProfile.save');
    await waitFor(() => expect(has('editProfile.save')).toBe(false));
    expect(db.users.find(u => u.id === 'u-1041')!.phone).toBe('+96170555111');
  });

  it('appearance is stored on the phone; the privacy policy opens outside; version', async () => {
    await openKey('settings', 'settings.about.privacy');
    await press('settings.preferences.appearance');
    await waitFor(() => expect(has('settings.preferences.appearanceSheet.dark')).toBe(true));
    await press('settings.preferences.appearanceSheet.dark');
    expect(prefs.get('appearance')).toBe('dark');
    await press('settings.about.privacy');
    await waitFor(() => expect(openURL).toHaveBeenCalledWith(expect.stringMatching(/^https:/)));
    expect(textsOf('settings.about.version')).toContain('1.0');
  });

  it('log out confirms and returns to sign-in', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
      buttons?.find(b => b.style === 'destructive')?.onPress?.();
    });
    await openKey('settings', 'settings.logout');
    await press('settings.logout');
    await waitFor(() => expect(has('signIn.submit')).toBe(true), 5000);
    expect(alert).toHaveBeenCalledTimes(1);
    alert.mockRestore();
  });
});

describe('#36 change password', () => {
  it('local checks, wrong password, then signed out with a notice; the new password works', async () => {
    await openKey('settings', 'settings.security.password');
    await press('settings.security.password');
    await waitFor(() => expect(has('password.submit')).toBe(true));
    await type('password.current', 'nope');
    await type('password.new', 'newpass123');
    await type('password.confirm', 'different');
    await press('password.submit');
    expect(has('password.confirm.error')).toBe(true);
    await type('password.confirm', 'newpass123');
    await press('password.submit');
    await waitFor(() => expect(has('password.current.error')).toBe(true));
    await type('password.current', 'secret123');
    await press('password.submit');
    await waitFor(() => expect(has('signIn.passwordChanged')).toBe(true), 5000);
    await signIn('newpass123');
  });
});

describe('#37 help', () => {
  it('school card, call, email, FAQ accordion', async () => {
    await openKey('help', 'help.school');
    await press('help.call');
    await waitFor(() => expect(openURL).toHaveBeenCalledWith(expect.stringMatching(/^tel:\+961/)));
    await press('help.mail');
    await waitFor(() => expect(openURL).toHaveBeenCalledWith(expect.stringMatching(/^mailto:/)));
    const first = renderer!.root.findAll(n => /^help\.faq\.[^.]+$/.test(n.props.testID ?? '') && n.props.onPress)[0].props.testID;
    expect(has(`${first}.answer`)).toBe(false);
    await press(first);
    expect(has(`${first}.answer`)).toBe(true);
  });
});

describe('biometric lock', () => {
  it('turned on in Settings; the next start asks, a canceled scan stays, a good one opens Home', async () => {
    await openKey('settings', 'settings.security.biometrics.switch');
    await waitFor(() => expect(textsOf('settings.security.biometrics')).toContain('Asked each time the app starts'));
    await press('settings.security.biometrics.switch');
    await waitFor(() => expect(prefs.get('biometrics')).toBe('on'));

    await act(async () => renderer!.unmount());
    resetSessionForTests();
    const read = Keychain.getGenericPassword as jest.Mock;
    const real = read.getMockImplementation()!;
    let cancel = true;
    read.mockImplementation(async o => {
      if (cancel && o.service === 'skl.student.unlock') {
        throw new Error('canceled');
      }
      return real(o);
    });
    await launch();
    await waitFor(() => expect(has('lock.message')).toBe(true), 5000);
    expect(has('drawer.item.fees')).toBe(false);
    cancel = false;
    await press('lock.unlock');
    await waitFor(() => expect(has('drawer.item.fees')).toBe(true), 5000);
    read.mockImplementation(real);
  });
});
