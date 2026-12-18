// Exam timetable seed (spec #56, prototype S `exams` @1832, data @936–952): the 1st term exam session per
// grade, seats, completed tests, rules and official exams. Matches home (French Thu 26 Nov 08:00 Hall A for
// Omar; Mathematics Mon 30 Nov 08:00 Room 12 for Maya) and the calendar ("1st term exams begin/end").
// Session names, rules and official exam names are server text that follows Accept-Language (like the CMS
// labels, ADR-020); syllabus text stays as the teacher wrote it.
import type { Locale } from '../../api/types/common';

type L10n = Record<Locale, string>;

export interface SeedExamSession {
  termId: string;
  grade: string;
  name: L10n;
  from: string;
  to: string;
}

export interface SeedExamItem {
  id: string;
  termId: string;
  /** Classes sitting the exam. */
  classIds: string[];
  subjectCode: string;
  date: string;
  start: string;
  end: string;
  room: string;
  syllabus: string;
  /** Teachers invigilating it. */
  invigilatorIds: string[];
}

export const EXAM_SESSIONS: SeedExamSession[] = [
  {
    termId: 'term-1',
    grade: 'EB9',
    name: { en: '1st term exams', fr: 'Examens du 1er trimestre', ar: 'امتحانات الفصل الأول' },
    from: '2026-11-26',
    to: '2026-12-04',
  },
  {
    termId: 'term-1',
    grade: 'EB6',
    name: { en: '1st term exams', fr: 'Examens du 1er trimestre', ar: 'امتحانات الفصل الأول' },
    from: '2026-11-30',
    to: '2026-12-04',
  },
];

const EB9 = ['cls-eb9a', 'cls-eb9b'];

export const EXAM_ITEMS: SeedExamItem[] = [
  { id: 'ex-freb9', termId: 'term-1', classIds: EB9, subjectCode: 'Fr', date: '2026-11-26', start: '08:00', end: '10:00', room: 'Hall A', syllabus: 'Compréhension de texte, grammaire et production écrite.', invigilatorIds: ['u-301'] },
  { id: 'ex-areb9', termId: 'term-1', classIds: EB9, subjectCode: 'Ar', date: '2026-11-27', start: '08:00', end: '10:00', room: 'Hall A', syllabus: 'Text analysis (تحليل نص), grammar (قواعد) and composition (تعبير).', invigilatorIds: [] },
  { id: 'ex-meb9', termId: 'term-1', classIds: EB9, subjectCode: 'M', date: '2026-11-30', start: '08:00', end: '10:00', room: 'Hall A', syllabus: 'Real numbers & radicals, factorisation and identities, Thales’ theorem. Bring your geometry set and calculator.', invigilatorIds: ['u-301'] },
  { id: 'ex-bieb9', termId: 'term-1', classIds: EB9, subjectCode: 'Bi', date: '2026-12-01', start: '08:00', end: '09:30', room: 'Hall A', syllabus: 'The cell, human immunity and the nervous system.', invigilatorIds: [] },
  { id: 'ex-pheb9', termId: 'term-1', classIds: EB9, subjectCode: 'Ph', date: '2026-12-02', start: '08:00', end: '09:30', room: 'Hall A', syllabus: 'Electric circuits, density and states of matter. Formula sheet provided.', invigilatorIds: ['u-301'] },
  { id: 'ex-eneb9', termId: 'term-1', classIds: EB9, subjectCode: 'En', date: '2026-12-03', start: '08:00', end: '10:00', room: 'Hall A', syllabus: 'Reading comprehension + essay. Set text: The Prophet by Khalil Gibran.', invigilatorIds: [] },
  { id: 'ex-hieb9', termId: 'term-1', classIds: EB9, subjectCode: 'Hi', date: '2026-12-04', start: '08:00', end: '09:30', room: 'Hall A', syllabus: 'Lebanon under the Mandate and independence (1943), geography of Lebanon, state institutions.', invigilatorIds: [] },
  // EB6 A (Maya): Mathematics first, as on her home card.
  { id: 'ex-meb6', termId: 'term-1', classIds: ['cls-eb6a'], subjectCode: 'M6', date: '2026-11-30', start: '08:00', end: '09:30', room: 'Room 12', syllabus: 'Fractions, decimals and the area of shapes.', invigilatorIds: [] },
  { id: 'ex-freb6', termId: 'term-1', classIds: ['cls-eb6a'], subjectCode: 'Fr6', date: '2026-12-01', start: '08:00', end: '09:30', room: 'Room 12', syllabus: 'Lecture, conjugaison (présent, passé composé) et rédaction.', invigilatorIds: [] },
  { id: 'ex-areb6', termId: 'term-1', classIds: ['cls-eb6a'], subjectCode: 'Ar6', date: '2026-12-02', start: '08:00', end: '09:30', room: 'Room 12', syllabus: 'قراءة وفهم، قواعد وتعبير.', invigilatorIds: [] },
  { id: 'ex-sceb6', termId: 'term-1', classIds: ['cls-eb6a'], subjectCode: 'Sc6', date: '2026-12-03', start: '08:00', end: '09:00', room: 'Room 12', syllabus: 'Plant and animal cells, food chains.', invigilatorIds: [] },
];

/** studentId → seat for the session. */
export const EXAM_SEATS: Record<string, string> = {
  'stu-1041': 'B-14',
  'stu-3188': 'A-07',
};

export interface SeedCompletedExam {
  name: L10n;
  subjectCode: string;
  date: string;
  result: string;
  outOf20: number;
}

/** studentId → termId → completed tests (marked). */
export const COMPLETED_EXAMS: Record<string, Record<string, SeedCompletedExam[]>> = {
  'stu-1041': {
    'term-1': [
      {
        name: { en: 'Mathematics — Test 1', fr: 'Mathématiques — Contrôle 1', ar: 'الرياضيات — الفرض 1' },
        subjectCode: 'M',
        date: '2026-10-23',
        result: '35/40',
        outOf20: 17.5,
      },
      {
        name: { en: 'French — Production écrite', fr: 'Français — Production écrite', ar: 'اللغة الفرنسية — Production écrite' },
        subjectCode: 'Fr',
        date: '2026-10-22',
        result: '29/40',
        outOf20: 14.5,
      },
    ],
  },
};

/** grade → exam rules. */
export const EXAM_RULES: Record<string, { title: L10n }[]> = {
  EB9: [
    { title: { en: 'Arrive by 07:40 and wait outside Hall A', fr: 'Arrive avant 07:40 et attends devant la salle A', ar: 'احضر قبل 07:40 وانتظر خارج القاعة A' } },
    { title: { en: 'Bring your student ID card', fr: 'Apporte ta carte d’élève', ar: 'أحضر بطاقة التلميذ' } },
    { title: { en: 'No phones — hand them in at the door', fr: 'Pas de téléphone — à déposer à l’entrée', ar: 'ممنوع الهواتف — تُسلَّم عند الباب' } },
    { title: { en: 'Write in blue pen only', fr: 'Écris uniquement au stylo bleu', ar: 'الكتابة بقلم أزرق فقط' } },
    {
      title: {
        en: 'Calculators only for Maths and Physics (non-programmable)',
        fr: 'Calculatrice uniquement en maths et en physique (non programmable)',
        ar: 'الآلة الحاسبة للرياضيات والفيزياء فقط (غير قابلة للبرمجة)',
      },
    },
    {
      title: {
        en: 'Exam days end at 12:00 · regular classes resume Mon 7 Dec',
        fr: 'Les jours d’examen finissent à 12:00 · reprise des cours lundi 7 déc.',
        ar: 'تنتهي أيام الامتحانات عند 12:00 · تُستأنف الدروس الاثنين 7 كانون الأول',
      },
    },
  ],
  EB6: [
    { title: { en: 'Arrive by 07:40 and wait outside your exam room', fr: 'Arrive avant 07:40 et attends devant ta salle', ar: 'احضر قبل 07:40 وانتظر خارج قاعة الامتحان' } },
    { title: { en: 'Bring a pencil case with a blue pen', fr: 'Apporte une trousse avec un stylo bleu', ar: 'أحضر مقلمة فيها قلم أزرق' } },
  ],
};

/** grade → official exams (EB9: the Brevet). */
export const OFFICIAL_EXAMS: Record<string, { name: L10n; month: string }[]> = {
  EB9: [
    { name: { en: 'Brevet mock exam (blanc)', fr: 'Brevet blanc', ar: 'امتحان البريفيه التجريبي' }, month: '2027-03' },
    { name: { en: 'Official Brevet exams (MEHE)', fr: 'Examens officiels du Brevet (MEHE)', ar: 'امتحانات البريفيه الرسمية (وزارة التربية)' }, month: '2027-06' },
  ],
};
