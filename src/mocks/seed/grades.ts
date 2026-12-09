// Grades seed (C17, spec #39–#40). Omar's 1st-term assessments come from the student prototype (`subjects`
// @896); Maya's set is made up to match her home tile (16.4). Coefficients are ours (the prototype has
// none); they keep the coefficient-weighted general averages at STUDENT_STATS (15.6 / 16.4), guarded by
// mocks/__tests__/seed.test.ts. A null score = not marked yet; `draft` work never reaches S/P.
import type { AssessmentType } from '../../api/types/grades';

export interface SeedAssessment {
  id: string;
  name: string;
  type: AssessmentType;
  max: number;
  weightPct: number;
  date: string;
  score: number | null;
  draft?: boolean;
}

export interface SeedSubjectGrades {
  subjectId: string;
  /** SUBJECTS code (name and colour come from there). */
  code: string;
  coefficient: number;
  assessments: SeedAssessment[];
}

/** studentId → termId → subjects, in report-card order. */
export const GRADES: Record<string, Record<string, SeedSubjectGrades[]>> = {
  'stu-1041': {
    'term-1': [
      {
        subjectId: 'sub-m',
        code: 'M',
        coefficient: 4,
        assessments: [
          { id: 'asm-88', name: 'Quiz — Radicals & real numbers', type: 'quiz', max: 20, weightPct: 15, date: '2026-11-05', score: 18 },
          { id: 'asm-71', name: 'Test 1 — Factorisation & identities', type: 'test', max: 40, weightPct: 30, date: '2026-10-23', score: 35 },
          { id: 'asm-94', name: "Homework — Thales' theorem", type: 'homework', max: 10, weightPct: 5, date: '2026-11-10', score: 10 },
          { id: 'asm-99', name: '1st term exam', type: 'exam', max: 20, weightPct: 40, date: '2026-11-30', score: null, draft: true },
        ],
      },
      {
        subjectId: 'sub-ar',
        code: 'Ar',
        coefficient: 4,
        assessments: [
          { id: 'asm-82', name: 'Composition (تعبير كتابي)', type: 'test', max: 20, weightPct: 30, date: '2026-11-06', score: 14 },
          { id: 'asm-75', name: 'Grammar quiz (قواعد)', type: 'quiz', max: 20, weightPct: 15, date: '2026-10-28', score: 15 },
        ],
      },
      {
        subjectId: 'sub-fr',
        code: 'Fr',
        coefficient: 4,
        assessments: [
          { id: 'asm-86', name: 'Dictée', type: 'quiz', max: 20, weightPct: 15, date: '2026-11-04', score: 13 },
          { id: 'asm-70', name: 'Production écrite', type: 'test', max: 40, weightPct: 30, date: '2026-10-22', score: 29 },
        ],
      },
      {
        subjectId: 'sub-en',
        code: 'En',
        coefficient: 3,
        assessments: [
          { id: 'asm-90', name: 'Reading response', type: 'quiz', max: 20, weightPct: 15, date: '2026-11-09', score: 16 },
          { id: 'asm-76', name: 'Essay — My Lebanon', type: 'test', max: 40, weightPct: 35, date: '2026-10-27', score: 33 },
        ],
      },
      {
        subjectId: 'sub-ph',
        code: 'Ph',
        coefficient: 3,
        assessments: [
          { id: 'asm-78', name: 'Test — Electric circuits', type: 'test', max: 40, weightPct: 30, date: '2026-10-30', score: 31 },
          { id: 'asm-96', name: 'Lab report — Density', type: 'project', max: 20, weightPct: 15, date: '2026-11-12', score: 17 },
        ],
      },
      {
        subjectId: 'sub-bi',
        code: 'Bi',
        coefficient: 3,
        assessments: [
          { id: 'asm-74', name: 'Test — Human immunity', type: 'test', max: 40, weightPct: 30, date: '2026-10-26', score: 33 },
          { id: 'asm-92', name: 'Quiz — Cells', type: 'quiz', max: 20, weightPct: 10, date: '2026-11-11', score: 17 },
        ],
      },
      {
        subjectId: 'sub-hi',
        code: 'Hi',
        coefficient: 2,
        assessments: [
          { id: 'asm-77', name: 'Test — Independence of Lebanon (1943)', type: 'test', max: 40, weightPct: 30, date: '2026-10-29', score: 28 },
          { id: 'asm-97', name: 'Civics quiz — Institutions', type: 'quiz', max: 20, weightPct: 15, date: '2026-11-12', score: 14 },
        ],
      },
      {
        subjectId: 'sub-pe',
        code: 'PE',
        coefficient: 0,
        assessments: [{ id: 'asm-80', name: 'Athletics — 100 m and long jump', type: 'test', max: 20, weightPct: 100, date: '2026-11-03', score: 16 }],
      },
    ],
  },
  'stu-3188': {
    'term-1': [
      {
        subjectId: 'sub-m6',
        code: 'M6',
        coefficient: 4,
        assessments: [
          { id: 'asm-601', name: 'Quiz — Fractions', type: 'quiz', max: 20, weightPct: 20, date: '2026-11-02', score: 17 },
          { id: 'asm-602', name: 'Test — Decimals', type: 'test', max: 40, weightPct: 30, date: '2026-11-10', score: 34 },
        ],
      },
      {
        subjectId: 'sub-ar6',
        code: 'Ar6',
        coefficient: 4,
        assessments: [{ id: 'asm-611', name: 'Reading (قراءة)', type: 'test', max: 20, weightPct: 30, date: '2026-11-05', score: 15 }],
      },
      {
        subjectId: 'sub-fr6',
        code: 'Fr6',
        coefficient: 4,
        assessments: [{ id: 'asm-621', name: 'Dictée', type: 'quiz', max: 20, weightPct: 20, date: '2026-11-04', score: 16 }],
      },
      {
        subjectId: 'sub-en6',
        code: 'En6',
        coefficient: 3,
        assessments: [{ id: 'asm-631', name: 'Spelling test', type: 'quiz', max: 20, weightPct: 20, date: '2026-11-09', score: 17.5 }],
      },
      {
        subjectId: 'sub-sc6',
        code: 'Sc6',
        coefficient: 3,
        assessments: [
          { id: 'asm-641', name: 'Project — Plant growth', type: 'project', max: 20, weightPct: 25, date: '2026-11-12', score: 16.5 },
          { id: 'asm-642', name: 'Quiz — Food chains', type: 'quiz', max: 20, weightPct: 10, date: '2026-11-13', score: null },
        ],
      },
      {
        subjectId: 'sub-art',
        code: 'Art',
        coefficient: 1,
        assessments: [{ id: 'asm-651', name: 'Portfolio — Autumn colours', type: 'project', max: 20, weightPct: 50, date: '2026-11-06', score: 18 }],
      },
    ],
  },
};

/** Past term averages (oldest first) and the student's current rank, as stored on the term_averages rows. */
export const TERM_HISTORY: Record<string, { trend: { term: string; average: number }[]; rank: Record<string, number> }> = {
  'stu-1041': {
    trend: [
      { term: 'EB8 T1', average: 13.6 },
      { term: 'EB8 T2', average: 14.2 },
      { term: 'EB8 T3', average: 14.7 },
    ],
    rank: { 'term-1': 4 },
  },
  'stu-3188': {
    trend: [
      { term: 'EB5 T1', average: 15.2 },
      { term: 'EB5 T2', average: 15.8 },
      { term: 'EB5 T3', average: 16.1 },
    ],
    rank: { 'term-1': 2 },
  },
};
