// Teacher gradebook seed (C31, spec #41–#48; ADR-039). Ms. Khoury's three Maths classes, 1st term, each with the
// prototype's four assessments (teacher-app.html `ASMT`): three published, the "1st term exam" a draft. EB9 B
// reuses Omar's assessment ids and scores from seed/grades.ts, so the gradebook and his #14/#15 agree (the
// gradebook handler writes back to `db.grades`). The named students carry the prototype scores; the padded
// roster rows (seed/rosters.ts) have made-up scores that keep every class average at CLASS_STATS (13.9 / 12.6 /
// 14.4), guarded by mocks/__tests__/seed.test.ts. Marc Daher (EB9 B) was absent for the quiz: absent ≠ 0.
import type { AssessmentSource, AssessmentStatus, AssessmentType } from '../../api/types/grades';
import { ROSTERS } from './rosters';

export interface SeedGradebookAssessment {
  id: string;
  title: string;
  type: AssessmentType;
  maxScore: number;
  weightPct: number;
  /** The date shown to students and parents (#15). */
  date: string;
  status: AssessmentStatus;
  source: AssessmentSource;
  publishedAt: string | null;
}

export interface SeedScore {
  score: number | null;
  isAbsent: boolean;
  feedback: string | null;
}

export interface SeedGradebook {
  classId: string;
  subjectCode: string;
  termId: string;
  assessments: SeedGradebookAssessment[];
  /** assessmentId → studentId → score. A student with no row is not marked. */
  scores: Record<string, Record<string, SeedScore>>;
}

/** [quiz /20, test /40, homework /10]: the exam (draft) is not marked yet. */
type Marks = [number | null, number, number];

const EB9B: Record<string, Marks> = {
  'Aya Hassan': [17, 34, 9],
  'Karim Mansour': [14, 29, 8],
  'Lina Tannous': [11, 20, 7],
  'Nour Bishara': [8, 16, 5],
  'Omar Haddad': [18, 35, 10],
  'Rana Saad': [19, 36, 10],
  'Sami Farah': [14, 23, 6],
  'Tala Aoun': [13.5, 22, 7],
  'Adam Khoury': [17, 32, 8],
  'Celine Haddad': [12, 24, 6],
  'Charbel Rizk': [15, 31, 7],
  'Christa Abboud': [10, 18, 5],
  'Elie Gemayel': [16, 32, 8],
  'Hadi Chahine': [14, 29, 7],
  'Jana Moussa': [13, 24, 6],
  'Joy Karam': [18, 36, 9],
  'Joseph Sfeir': [11, 23, 5],
  'Layal Haber': [15, 28, 8],
  'Marc Daher': [null, 32, 8],
  'Mira Azar': [12, 25, 6],
  'Nadim Saliba': [14, 26, 7],
  'Perla Nakhle': [17, 34, 9],
  'Rayan Hobeika': [13, 27, 6],
  'Reem Osman': [9, 16, 5],
  'Serge Bou Khalil': [15, 30, 7],
  'Sara Atallah': [16, 33, 8],
  'Tony Fakhoury': [13, 24, 6],
  'Yasmina Harb': [14, 28, 7],
};

const EB9A: Record<string, Marks> = {
  'Bassam Khalil': [12, 24, 6],
  'Dana Fares': [16, 32, 8],
  'Elias Murr': [9, 19, 5],
  'Farah Nassar': [14, 28, 7],
  'Ghassan Rizk': [11, 21, 6],
  'Hoda Sleiman': [17, 35, 9],
  'Ziad Karam': [7, 15, 4],
  'Alain Bassil': [15.5, 30, 8],
  'Carine Aoun': [10.5, 21, 6],
  'Fadi Sarkis': [13.5, 29, 7],
  'Georges Tabet': [8.5, 16, 5],
  'Hiba Mrad': [14.5, 29, 7],
  'Jad Kanaan': [12.5, 27, 7],
  'Karen Khater': [11.5, 22, 6],
  'Lea Maalouf': [16.5, 33, 9],
  'Majd Hamdan': [9.5, 21, 5],
  'Maria Chidiac': [13.5, 26, 7],
  'Nabil Zgheib': [14.5, 29, 7],
  'Nayla Ghanem': [10.5, 23, 6],
  'Paul Rahme': [12.5, 24, 6],
  'Rita Hayek': [15.5, 31, 8],
  'Samer Issa': [11.5, 25, 6],
  'Stephanie Kassab': [7.5, 14, 4],
  'Tarek Yazbek': [13.5, 27, 7],
  'Wael Najjar': [14.5, 31, 8],
  'Zeina Halabi': [11.5, 22, 6],
};

const S1B: Record<string, Marks> = {
  'Amir Chami': [14, 30, 8],
  'Carla Obeid': [18, 37, 10],
  'Jad Habib': [13, 26, 7],
  'Maya Zoghbi': [10, 20, 5],
  'Rami Daou': [12, 23, 6],
  'Yara Sabbagh': [16, 33, 9],
  'Anthony Boutros': [17.5, 33, 9],
  'Bechara Feghali': [12.5, 25, 7],
  'Christelle Medawar': [15.5, 32, 8],
  'Dima Akl': [10.5, 19, 6],
  'Elissa Wehbe': [16.5, 33, 8],
  'Fouad Nehme': [14.5, 30, 8],
  'Ghadi Sakr': [13.5, 25, 7],
  'Joanna Matar': [18.5, 37, 10],
  'Karim Assaf': [11.5, 24, 6],
  'Lara Daccache': [15.5, 29, 8],
  'Michel Ayoub': [16.5, 33, 8],
  'Nour Hajj': [12.5, 26, 7],
  'Ralph Khalife': [14.5, 27, 7],
  'Rania Jaber': [17.5, 35, 9],
  'Salim Torbey': [13.5, 28, 7],
  'Tania Kfoury': [9.5, 17, 5],
  'Walid Zein': [15.5, 31, 8],
  'Yorgo Massoud': [16.5, 34, 9],
};

/** Feedback seeded on a few quiz scores (spec #54/#55 examples). */
const FEEDBACK: Record<string, string> = {
  'Aya Hassan': 'Very clean steps.',
  'Omar Haddad': 'Very clean proof on Q3.',
};

const ABSENT_ON_QUIZ = new Set(['Marc Daher']);

function assessments(ids: [string, string, string, string]): SeedGradebookAssessment[] {
  const [quiz, test, homework, exam] = ids;
  return [
    { id: quiz, title: 'Quiz — Radicals & real numbers', type: 'quiz', maxScore: 20, weightPct: 15, date: '2026-11-05', status: 'published', source: 'manual', publishedAt: '2026-11-06T08:30:00Z' },
    { id: test, title: 'Test 1 — Factorisation & identities', type: 'test', maxScore: 40, weightPct: 30, date: '2026-10-23', status: 'published', source: 'manual', publishedAt: '2026-10-26T08:30:00Z' },
    { id: homework, title: "Homework — Thales' theorem", type: 'homework', maxScore: 10, weightPct: 5, date: '2026-11-10', status: 'published', source: 'manual', publishedAt: '2026-11-12T08:30:00Z' },
    { id: exam, title: '1st term exam', type: 'exam', maxScore: 20, weightPct: 40, date: '2026-11-30', status: 'draft', source: 'manual', publishedAt: null },
  ];
}

function build(classId: string, ids: [string, string, string, string], marks: Record<string, Marks>): SeedGradebook {
  const list = assessments(ids);
  const scores: SeedGradebook['scores'] = Object.fromEntries(list.map(a => [a.id, {}]));
  for (const row of ROSTERS[classId] ?? []) {
    const m = marks[row.fullName];
    if (!m) {
      continue;
    }
    m.forEach((score, i) => {
      const id = list[i].id;
      if (score !== null) {
        scores[id][row.studentId] = { score, isAbsent: false, feedback: i === 0 ? (FEEDBACK[row.fullName] ?? null) : null };
      } else if (i === 0 && ABSENT_ON_QUIZ.has(row.fullName)) {
        scores[id][row.studentId] = { score: null, isAbsent: true, feedback: null };
      }
    });
  }
  return { classId, subjectCode: 'M', termId: 'term-1', assessments: list, scores };
}

/** The raw marks per class, by full name (seed test). */
export const GRADEBOOK_MARKS: Record<string, Record<string, Marks>> = { 'cls-eb9b': EB9B, 'cls-eb9a': EB9A, 'cls-s1b': S1B };

export const GRADEBOOKS: SeedGradebook[] = [
  build('cls-eb9b', ['asm-88', 'asm-71', 'asm-94', 'asm-99'], EB9B),
  build('cls-eb9a', ['asm-9a-q', 'asm-9a-t', 'asm-9a-h', 'asm-9a-x'], EB9A),
  build('cls-s1b', ['asm-s1-q', 'asm-s1-t', 'asm-s1-h', 'asm-s1-x'], S1B),
];
