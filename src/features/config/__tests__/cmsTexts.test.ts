// ADR-070: what the CMS saves → texts, menus, help content.
import { bundledText, setTextOverrides } from '../../../i18n/cmsOverlay';
import { i18n, initI18n } from '../../../i18n';
import type { Role } from '../../../theme/roleThemes';
import { helpFromConfig, labelOf, schoolNameOf, signInTexts, textOverrides, withSchoolName } from '../cmsTexts';
import { labelTargetsFor } from '../labelMap';
import { normalizeCmsConfig } from '../normalize';

const ROLES: Role[] = ['student', 'parent', 'teacher'];
const LOCALES = ['en', 'fr', 'ar'] as const;
const values = (s: string) => (s.match(/\{\{\w+\}\}/g) ?? []).sort();

describe('label map', () => {
  it.each(ROLES)('%s: every label changes its text in EN, FR and AR and keeps the values in it', role => {
    const targets = labelTargetsFor(role);
    const problems: string[] = [];
    for (const [screen, keys] of Object.entries(targets)) {
      for (const [key, target] of Object.entries(keys)) {
        const count = Array.isArray(target) ? target.length : 1;
        for (const locale of LOCALES) {
          const out = textOverrides(role, locale, { screens: { [screen]: { [key]: 'ZZZ' } } });
          const good = Object.entries(out).filter(
            ([path, v]) => v.includes('ZZZ') && values(v).join() === values(bundledText(locale, path) ?? '').join(),
          );
          if (good.length !== count) {
            problems.push(`${locale} ${screen}.${key}: ${JSON.stringify(out)}`);
          }
        }
      }
    }
    expect(problems).toEqual([]);
  });
});

describe('textOverrides', () => {
  it('replaces the greeting but keeps the name; empty and unknown labels change nothing', () => {
    const labels = { screens: { home: { greeting: 'Welcome', averageTitle: '  ', nope: 'x' }, agenda: { subtitle: 'Week of 16 Nov' } } };
    expect(textOverrides('student', 'en', labels)).toEqual({ 'home.greeting': 'Welcome, {{name}} 👋' });
    expect(textOverrides('parent', 'ar', labels)).toEqual({ 'home.parent.greeting': 'Welcome، {{name}}' });
    expect(textOverrides('student', 'en', null)).toEqual({});
  });

  it('uses the text of the role where the app has one per role, and drops i18next syntax', () => {
    const labels = { screens: { login: { title: 'Hello {{x}}$t(y' } } };
    expect(textOverrides('parent', 'en', labels)).toEqual({ 'auth.greeting_parent': 'Hello xy' });
    expect(labelOf(labels, 'login', 'title')).toBe('Hello xy');
  });

  it('school name: Branding, unless the sign-in screen has its own; Arabic only from nameAr', () => {
    expect(withSchoolName({}, 'Cedar School')).toEqual({ 'auth.school': 'Cedar School' });
    expect(withSchoolName({ 'auth.school': 'Al Arz School' }, 'Cedar School')).toEqual({ 'auth.school': 'Cedar School' });
    expect(withSchoolName({ 'auth.school': 'My name' }, 'Cedar School')).toEqual({ 'auth.school': 'My name' });
    expect(schoolNameOf({ name: 'A', schoolName: 'B' }, 'fr')).toBe('B');
    expect(schoolNameOf({ name: 'A' }, 'ar')).toBe('');
    expect(signInTexts({ 'auth.email': 'E', 'home.greeting': 'G' })).toEqual({ 'auth.email': 'E' });
  });
});

describe('setTextOverrides', () => {
  it('t() gives the CMS text, then the bundled one when it is removed', () => {
    initI18n('en');
    const own = i18n.t('homework.title');
    setTextOverrides('en', { 'homework.title': 'Assignments' });
    expect(i18n.t('homework.title')).toBe('Assignments');
    expect(i18n.t('homework.chips.all')).toBe(bundledText('en', 'homework.chips.all'));
    setTextOverrides('en', {});
    expect(i18n.t('homework.title')).toBe(own);
  });
});

describe('menus', () => {
  const item = (cms: ReturnType<typeof normalizeCmsConfig>, key: string) => cms.sidebar.flatMap(g => g.items).find(i => i.key === key);

  it('drawer: names from the screen titles, headings, hidden items', () => {
    const cms = normalizeCmsConfig(
      {
        labels: { screens: { 'exam-timetable': { title: 'Exam dates' }, drawer: { academics: 'Studies', services: 'Services' } } },
        ui: { drawerVisibility: { 'drawer.fees': false, 'drawer.library': true } },
      },
      'student',
      'en',
    );
    expect(item(cms, 'examTimetable')?.label).toBe('Exam dates');
    expect(item(cms, 'fees')?.isEnabled).toBe(false);
    expect(item(cms, 'library')?.isEnabled).toBe(true);
    expect(cms.sidebar.map(g => g.label)).toEqual([null, 'Studies', 'Communication', 'Services', 'Account']);
  });

  it('a sidebar that is an object, as the CMS saves it, is not a menu', () => {
    const cms = normalizeCmsConfig({ sidebar: { visibility: {} } as never }, 'student', 'en');
    expect(cms.sidebar.length).toBeGreaterThan(1);
  });

  it('tiles: label, order, hidden, and a shortcut our list lacks', () => {
    const home = {
      feesLabel: 'Payments', visible_fees: 'true', order_fees: '1',
      agendaLabel: 'Agenda', visible_agenda: 'false', order_agenda: '2',
      newsLabel: 'News', visible_news: 'true', order_news: '3',
      examsLabel: 'Tests', visible_exams: 'true', order_exams: '4',
    };
    const { items } = normalizeCmsConfig({ labels: { screens: { home } } }, 'parent', 'en').quickAccess;
    const shown = items.filter(i => i.isEnabled).sort((a, b) => a.sortOrder - b.sortOrder);
    expect(shown.slice(0, 4).map(i => [i.key, i.label])).toEqual([
      ['fees', 'Payments'], ['news', 'News'], ['examTimetable', 'Tests'], ['children', 'Children'],
    ]);
    expect(items.find(i => i.key === 'agenda')?.isEnabled).toBe(false);
  });
});

it('help content comes from the contacts and FAQs of the CMS', () => {
  const help = helpFromConfig(
    { schoolName: 'Cedar', phone: '+961 1 200 450', hours: 'Mon–Fri' },
    { faqs: [{ id: 'a', question: 'Q1', answer: 'A1' }, { question: '', answer: 'x' }] },
    'ar',
  );
  expect(help.school).toEqual({ name: 'Cedar', location: '', officeHours: ['Mon–Fri'], phone: '+961 1 200 450', email: '' });
  expect(help.faqs).toEqual([{ id: 'a', question: 'Q1', answer: 'A1', sortOrder: 0 }]);
});
