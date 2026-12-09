// Report-card snapshots (C17, spec #49–#51). Omar's EB8 cards come from the student prototype (`reportCards`
// @955–971: marks, class averages, comments, attendance, homeroom); Maya's EB5 T3 card is made up. The
// current term (1st term 2026–2027) has no snapshot: it stays locked until TERMS.reportCardReleaseAt.
// Server text that follows Accept-Language (term labels, attendance line) is a Record<Locale, string>;
// teachers' comments stay as written.
import type { Locale } from '../../api/types/common';
import type { Mention } from '../../utils/format';

type L10n = Record<Locale, string>;

export interface SeedReportCardSubject {
  code: string;
  teacher: string;
  mark: number;
  classAverage: number;
  comment: string;
}

export interface SeedReportCard {
  id: string;
  studentId: string;
  term: L10n;
  year: string;
  className: string;
  classSize: number;
  rank: number;
  version: number;
  subjects: SeedReportCardSubject[];
  generalAverage: number;
  mention: Mention;
  attendance: L10n;
  conduct: Mention;
  effort: Mention;
  homeroom: { name: string; comment: string };
  coordinator: string;
  coordinatorApproved: boolean;
  /** Parent acknowledgement (#52, C25). */
  acknowledgedBy: string | null;
  acknowledgedAt: string | null;
}

const COORDINATOR = 'Mrs. Nada Frem';

const EB8_TEACHERS: Record<string, string> = {
  M: 'Ms. Dana Khoury',
  Ar: 'Mr. Bilal Itani',
  Fr: 'Mr. Sami Daccache',
  En: 'Ms. Lara Zein',
  Ph: 'Mr. Karim Aoun',
  Bi: 'Dr. Hana Rahal',
  Hi: 'Ms. Rita Salameh',
};
const EB8_CODES = ['M', 'Ar', 'Fr', 'En', 'Ph', 'Bi', 'Hi'];

function eb8Subjects(marks: number[], averages: number[], comments: string[]): SeedReportCardSubject[] {
  return EB8_CODES.map((code, i) => ({
    code,
    teacher: EB8_TEACHERS[code],
    mark: marks[i],
    classAverage: averages[i],
    comment: comments[i],
  }));
}

const term = (n: 1 | 2 | 3): L10n =>
  ({
    1: { en: '1st term', fr: '1er trimestre', ar: 'الفصل الأول' },
    2: { en: '2nd term', fr: '2e trimestre', ar: 'الفصل الثاني' },
    3: { en: '3rd term', fr: '3e trimestre', ar: 'الفصل الثالث' },
  })[n];

const attendance = (present: number, days: number, late: number, excused: number): L10n => ({
  en: `${present} of ${days} days · ${late} late · ${excused} excused`,
  fr: `${present} jours sur ${days} · ${late} retard(s) · ${excused} justifiée(s)`,
  ar: `${present} من ${days} يومًا · ${late} تأخير · ${excused} غياب مبرَّر`,
});

/** Released cards, newest first per student. */
export const REPORT_CARDS: SeedReportCard[] = [
  {
    id: 'rc-1041-eb8-t3',
    studentId: 'stu-1041',
    term: term(3),
    year: '2025–2026',
    className: 'EB8 B',
    classSize: 27,
    rank: 6,
    version: 1,
    subjects: eb8Subjects(
      [16.0, 13.8, 13.5, 15.6, 15.0, 15.4, 13.6],
      [13.6, 13.0, 12.6, 13.9, 13.2, 13.8, 12.9],
      [
        'Great progress in geometry.',
        'تحسّن ملحوظ في التعبير.',
        'Des progrès réguliers.',
        'Very good oral presentations.',
        'Careful and precise.',
        'Excellent project on ecosystems.',
        'Good effort, more detail in answers.',
      ],
    ),
    generalAverage: 14.7,
    mention: 'veryGood',
    attendance: attendance(38, 39, 0, 1),
    conduct: 'veryGood',
    effort: 'veryGood',
    homeroom: { name: 'Mr. Karim Aoun', comment: 'Omar made steady progress this year. Well done — ready for the Brevet class.' },
    coordinator: COORDINATOR,
    coordinatorApproved: true,
    acknowledgedBy: null,
    acknowledgedAt: null,
  },
  {
    id: 'rc-1041-eb8-t2',
    studentId: 'stu-1041',
    term: term(2),
    year: '2025–2026',
    className: 'EB8 B',
    classSize: 27,
    rank: 7,
    version: 1,
    subjects: eb8Subjects(
      [15.5, 13.4, 13.0, 15.2, 14.4, 14.9, 13.0],
      [13.4, 12.9, 12.5, 13.8, 13.1, 13.6, 12.8],
      [
        'Good results, keep it up.',
        'يحتاج إلى مزيد من القراءة.',
        'Travail correct, à approfondir.',
        'Good vocabulary.',
        'Good lab reports.',
        'Very good participation.',
        'Learn the lessons more regularly.',
      ],
    ),
    generalAverage: 14.2,
    mention: 'veryGood',
    attendance: attendance(41, 43, 1, 2),
    conduct: 'good',
    effort: 'good',
    homeroom: { name: 'Mr. Karim Aoun', comment: 'A good term. Omar should keep working regularly, especially in languages.' },
    coordinator: COORDINATOR,
    coordinatorApproved: true,
    acknowledgedBy: 'Fadi Haddad',
    acknowledgedAt: '2026-04-08T17:20:00Z',
  },
  {
    id: 'rc-1041-eb8-t1',
    studentId: 'stu-1041',
    term: term(1),
    year: '2025–2026',
    className: 'EB8 B',
    classSize: 27,
    rank: 9,
    version: 1,
    subjects: eb8Subjects(
      [14.8, 12.9, 12.4, 14.6, 13.8, 14.3, 12.4],
      [13.2, 12.7, 12.3, 13.6, 12.9, 13.5, 12.6],
      [
        'Capable — needs more practice.',
        'مستوى مقبول.',
        'Doit participer davantage.',
        'Good start.',
        'Pay attention to units.',
        'Good curiosity in class.',
        'Needs more revision at home.',
      ],
    ),
    generalAverage: 13.6,
    mention: 'good',
    attendance: attendance(35, 37, 2, 0),
    conduct: 'good',
    effort: 'good',
    homeroom: { name: 'Mr. Karim Aoun', comment: 'A promising start to EB8. More focus in class will bring better results.' },
    coordinator: COORDINATOR,
    coordinatorApproved: true,
    acknowledgedBy: 'Rania Haddad',
    acknowledgedAt: '2025-12-20T09:05:00Z',
  },
  {
    id: 'rc-3188-eb5-t3',
    studentId: 'stu-3188',
    term: term(3),
    year: '2025–2026',
    className: 'EB5 A',
    classSize: 25,
    rank: 3,
    version: 1,
    subjects: [
      { code: 'M6', teacher: 'Ms. Joelle Nassif', mark: 16.2, classAverage: 14.1, comment: 'Quick and accurate.' },
      { code: 'Ar6', teacher: 'Ms. Samar Hamdan', mark: 14.6, classAverage: 13.6, comment: 'قراءة جيدة.' },
      { code: 'Fr6', teacher: 'Ms. Carole Abi Nader', mark: 15.6, classAverage: 13.9, comment: 'Très bon travail.' },
      { code: 'En6', teacher: 'Ms. Lara Zein', mark: 17.0, classAverage: 14.4, comment: 'Lovely stories.' },
      { code: 'Sc6', teacher: 'Dr. Hana Rahal', mark: 16.0, classAverage: 14.0, comment: 'Curious and careful.' },
      { code: 'Art', teacher: 'Ms. Rima Sfeir', mark: 17.4, classAverage: 15.2, comment: 'Very creative.' },
    ],
    generalAverage: 16.1,
    mention: 'excellent',
    attendance: attendance(39, 39, 0, 0),
    conduct: 'excellent',
    effort: 'veryGood',
    homeroom: { name: 'Ms. Carole Abi Nader', comment: 'Maya is a joy to teach. A wonderful year.' },
    coordinator: COORDINATOR,
    coordinatorApproved: true,
    acknowledgedBy: null,
    acknowledgedAt: null,
  },
];

/** Cards that exist but are not released yet (detail/pdf → 403 REPORT_CARD_LOCKED). */
export const LOCKED_REPORT_CARDS: { id: string; studentId: string; termId: string }[] = [
  { id: 'rc-1041-eb9-t1', studentId: 'stu-1041', termId: 'term-1' },
  { id: 'rc-3188-eb6-t1', studentId: 'stu-3188', termId: 'term-1' },
];

/** The first PDF request for these cards answers 503 (rendering timed out), the retry succeeds. */
export const SLOW_PDF_CARDS = ['rc-1041-eb8-t1'];
