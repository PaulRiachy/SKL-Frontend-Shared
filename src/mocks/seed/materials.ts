// Class materials seed (prototype S `materials` @1928: MAT_LESSONS / MAT_REVISION / MAT_BOOKS; spec #27 #79).
// Lesson ids match seed/agenda.ts AGENDA_LESSONS (the agenda opens a lesson's materials). The prototype's ten
// EB9 B lessons are followed by older generated lessons so the 20-per-page cursor has a second page.
// The teacher name comes from the class's teaching assignment (handlers/timetable.ts `teacherOf`).
// "New" is per viewer: MATERIAL_SEEN lists what each user had already opened (ADR-024).
// No native imports (the Postman export loads this in Node).
import type { MaterialCategory, MaterialKind, MaterialSection } from '../../api/types/materials';
import type { BoardKey } from './materialBoards';

export type { MaterialSection };

export interface SeedLesson {
  lessonId: string;
  classId: string;
  date: string;
  period: number;
  subjectCode: string;
  lesson: string;
  /** Students marked absent for this lesson (the missed-class card). */
  absentStudentIds: string[];
}

export interface SeedMaterial {
  materialId: string;
  classId: string;
  section: MaterialSection;
  /** Lesson materials only. */
  lessonId?: string;
  subjectCode: string;
  title: string;
  kind: MaterialKind;
  category: MaterialCategory;
  /** Files only (links have a url). */
  fileId?: string;
  sizeBytes?: number;
  pages?: number;
  durationSec?: number;
  url?: string;
  /** Board photos: which seeded chalkboard PNG (seed/materialBoards.ts). */
  board?: BoardKey;
  /** C35: hidden by the teacher (students and parents no longer see it). */
  hidden?: boolean;
}

const EB9 = 'cls-eb9b';
const EB6 = 'cls-eb6a';
const OMAR = 'stu-1041';

const KB = 1000;
const MB = 1000 * 1000;

/** The prototype's lessons, newest first (L1–L10). */
const PROTOTYPE_LESSONS: SeedLesson[] = [
  { lessonId: 'les-82', classId: EB9, date: '2026-11-16', period: 2, subjectCode: 'M', lesson: 'Ch.4 Thales’ theorem — converse', absentStudentIds: [] },
  { lessonId: 'les-79', classId: EB9, date: '2026-11-13', period: 1, subjectCode: 'Fr', lesson: 'Le Petit Prince, ch.6–8', absentStudentIds: [] },
  { lessonId: 'les-76', classId: EB9, date: '2026-11-12', period: 3, subjectCode: 'M', lesson: 'Ch.4 Thales’ theorem', absentStudentIds: [] },
  { lessonId: 'les-77', classId: EB9, date: '2026-11-12', period: 5, subjectCode: 'Ph', lesson: 'Measuring density (lab)', absentStudentIds: [] },
  { lessonId: 'les-74', classId: EB9, date: '2026-11-11', period: 4, subjectCode: 'Bi', lesson: 'Ch.2 The reflex arc', absentStudentIds: [] },
  { lessonId: 'les-71', classId: EB9, date: '2026-11-10', period: 2, subjectCode: 'M', lesson: 'Ch.3 Radicals — rationalising denominators', absentStudentIds: [] },
  { lessonId: 'les-67', classId: EB9, date: '2026-11-09', period: 6, subjectCode: 'Hi', lesson: 'Lebanon’s regions', absentStudentIds: [] },
  { lessonId: 'les-62', classId: EB9, date: '2026-11-06', period: 2, subjectCode: 'M', lesson: 'Ch.3 Radicals — simplifying', absentStudentIds: [OMAR] },
  { lessonId: 'les-63', classId: EB9, date: '2026-11-06', period: 3, subjectCode: 'Ar', lesson: 'نص «الأرز»', absentStudentIds: [OMAR] },
  { lessonId: 'les-64', classId: EB9, date: '2026-11-06', period: 5, subjectCode: 'En', lesson: 'Reading — “My Lebanon”', absentStudentIds: [OMAR] },
];

/** Older EB9 B lessons (one handout each) so the list has a second page. Generated, not in the prototype. */
const OLDER: [string, number, string, string][] = [
  ['2026-11-05', 1, 'Fr', 'Le discours rapporté'],
  ['2026-11-05', 4, 'M', 'Ch.3 Radicals — definition'],
  ['2026-11-04', 2, 'Ph', 'Mass and volume'],
  ['2026-11-04', 6, 'En', 'Grammar — reported speech'],
  ['2026-11-03', 3, 'Bi', 'Ch.2 The nervous system'],
  ['2026-11-03', 5, 'Hi', 'The Ottoman period'],
  ['2026-11-02', 1, 'Ar', 'الجملة الاسمية'],
  ['2026-11-02', 2, 'M', 'Ch.2 Powers — review'],
  ['2026-10-30', 4, 'Fr', 'Le Petit Prince, ch.1–5'],
  ['2026-10-30', 6, 'Ph', 'States of matter'],
  ['2026-10-29', 2, 'M', 'Ch.2 Powers — scientific notation'],
  ['2026-10-29', 5, 'Bi', 'Ch.1 The cell — review'],
  ['2026-10-28', 3, 'En', 'Writing — a formal letter'],
  ['2026-10-27', 1, 'Hi', 'Mount Lebanon'],
];

export const LESSONS: SeedLesson[] = [
  ...PROTOTYPE_LESSONS,
  ...OLDER.map(([date, period, subjectCode, lesson], i) => ({
    lessonId: `les-${40 + i}`,
    classId: EB9,
    date,
    period,
    subjectCode,
    lesson,
    absentStudentIds: [],
  })),
  // EB6 A (Maya): one lesson so the parent's second child has a "new" material.
  { lessonId: 'les-601', classId: EB6, date: '2026-11-16', period: 3, subjectCode: 'Fr6', lesson: 'La description', absentStudentIds: [] },
];

type Item = Omit<SeedMaterial, 'classId' | 'section' | 'lessonId' | 'subjectCode' | 'fileId' | 'category'> & {
  category?: MaterialCategory;
};

const board = (materialId: string, title: string, key: BoardKey): Item => ({
  materialId, title, kind: 'boardPhoto', board: key, sizeBytes: 412 * KB,
});
const pdf = (materialId: string, title: string, pages: number, sizeBytes: number, category?: MaterialCategory): Item => ({
  materialId, title, kind: 'pdf', pages, sizeBytes, category,
});
const slides = (materialId: string, title: string, pages: number, category?: MaterialCategory): Item => ({
  materialId, title, kind: 'slides', pages, sizeBytes: pages * 140 * KB, category,
});
const video = (materialId: string, title: string, durationSec: number, sizeBytes: number, category?: MaterialCategory): Item => ({
  materialId, title, kind: 'video', durationSec, sizeBytes, category,
});
const link = (materialId: string, title: string, url: string): Item => ({ materialId, title, kind: 'link', url });

/** lessonId → items, in the prototype order (a1–a18 → mat-501…mat-518). */
const LESSON_ITEMS: Record<string, Item[]> = {
  'les-82': [board('mat-501', 'Board — converse of Thales', 'thalesConv'), pdf('mat-502', 'Exercises 1–6 — converse of Thales', 2, 280 * KB)],
  'les-79': [pdf('mat-503', 'Questions de lecture — ch.6 à 8', 1, 120 * KB)],
  'les-76': [slides('mat-504', 'Thales’ theorem — key ideas', 12), video('mat-505', 'Thales’ theorem explained', 290, 18 * MB)],
  'les-77': [pdf('mat-506', 'Lab sheet — measuring density', 2, 190 * KB), board('mat-507', 'Board — ρ = m / V', 'density')],
  'les-74': [slides('mat-508', 'The reflex arc', 10), video('mat-509', 'How a reflex works', 220, 14 * MB)],
  'les-71': [board('mat-510', 'Board — rationalising denominators', 'rationalise'), pdf('mat-511', 'Exercises p.84 — hints', 1, 95 * KB)],
  'les-67': [pdf('mat-512', 'Map — Lebanon’s regions', 1, 410 * KB), link('mat-520', 'CRDP interactive map', 'https://www.crdp.org/maps')],
  'les-62': [
    board('mat-514', 'Board — simplifying radicals', 'simplify'),
    pdf('mat-515', 'Class notes — simplifying radicals', 3, 520 * KB),
    video('mat-516', 'Simplifying radicals in 5 minutes', 310, 20 * MB),
  ],
  'les-63': [pdf('mat-517', 'شرح النص وأسئلة الفهم', 2, 230 * KB)],
  'les-64': [pdf('mat-518', 'Vocabulary list — My Lebanon', 1, 88 * KB)],
  'les-601': [pdf('mat-601', 'Fiche — la description', 1, 110 * KB)],
};

/** Revision (prototype MAT_REVISION): subjectCode → items. `extra` → studyResource. */
const REVISION: Record<string, Item[]> = {
  M: [
    pdf('mat-701', '1st term exam 2025 — Maths EB9 (with solutions)', 4, 610 * KB, 'pastPaper'),
    pdf('mat-702', 'Brevet 2024 — Mathematics (MEHE, 1st session)', 3, 480 * KB, 'pastPaper'),
    pdf('mat-703', 'Brevet 2024 — Mathematics solutions', 4, 540 * KB, 'pastPaper'),
    slides('mat-704', 'Summary — Radicals & Thales', 8, 'summary'),
  ],
  Ph: [
    pdf('mat-705', 'Brevet 2024 — Physics & Chemistry', 3, 450 * KB, 'pastPaper'),
    video('mat-712', 'Ohm’s law demo', 581, 36 * MB, 'studyResource'),
  ],
  Bi: [
    pdf('mat-706', 'Summary — the nervous system', 2, 300 * KB, 'summary'),
    video('mat-711', 'Reflex arc explained', 690, 42 * MB, 'studyResource'),
  ],
  Fr: [
    pdf('mat-707', 'Brevet 2024 — Français, rédaction', 2, 260 * KB, 'pastPaper'),
    pdf('mat-714', 'Le discours rapporté — fiche', 2, 240 * KB, 'studyResource'),
  ],
  Ar: [pdf('mat-708', 'الشهادة المتوسطة 2024 — اللغة العربية', 3, 390 * KB, 'pastPaper')],
  En: [
    pdf('mat-709', 'Brevet 2024 — English', 3, 350 * KB, 'pastPaper'),
    pdf('mat-710', 'The Prophet — study guide', 6, 820 * KB, 'studyResource'),
  ],
  Hi: [video('mat-713', 'Independence of Lebanon (1943) — recorded class', 2472, 150 * MB, 'studyResource')],
};

/** EB6 A (Maya, C24): made up, so the tabs are not empty for the second child. */
const REVISION_EB6: Record<string, Item[]> = {
  M6: [pdf('mat-751', '1st term exam 2025 — Maths EB6 (with solutions)', 3, 420 * KB, 'pastPaper'), slides('mat-752', 'Summary — Fractions & decimals', 6, 'summary')],
  Fr6: [pdf('mat-753', 'Conjugaison — présent et imparfait', 2, 210 * KB, 'studyResource')],
  Sc6: [pdf('mat-754', 'Summary — plant and animal cells', 2, 260 * KB, 'summary')],
};

/** Textbooks (prototype MAT_BOOKS): sample pages of the CRDP books. */
const TEXTBOOKS: [string, string, number, number][] = [
  ['M', 'Mathematics EB9 — CRDP textbook', 12, 2.4 * MB],
  ['Ph', 'Physics & Chemistry EB9 — CRDP textbook', 8, 1.9 * MB],
  ['Bi', 'Life & Earth Sciences EB9 — CRDP textbook', 8, 2.1 * MB],
  ['Fr', 'Français EB9 — manuel CRDP', 7, 1.6 * MB],
  ['En', 'English EB9 — CRDP textbook', 6, 1.3 * MB],
  ['Ar', 'القراءة العربية — الصف التاسع', 8, 1.8 * MB],
  ['Hi', 'History & Geography EB9 — CRDP textbook', 6, 1.5 * MB],
];

const TEXTBOOKS_EB6: typeof TEXTBOOKS = [
  ['M6', 'Mathematics EB6 — CRDP textbook', 10, 2 * MB],
  ['Fr6', 'Français EB6 — manuel CRDP', 8, 1.7 * MB],
  ['Sc6', 'Sciences EB6 — CRDP textbook', 8, 1.9 * MB],
];

const fileIdOf = (materialId: string) => `fil-${materialId.slice(4)}`;

function withFile(m: Omit<SeedMaterial, 'fileId'>): SeedMaterial {
  return m.kind === 'link' ? m : { ...m, fileId: fileIdOf(m.materialId) };
}

const OLDER_ITEMS: SeedMaterial[] = OLDER.map(([, , subjectCode, lesson], i) =>
  withFile({
    materialId: `mat-${400 + i}`,
    classId: EB9,
    section: 'lesson',
    lessonId: `les-${40 + i}`,
    subjectCode,
    title: `Class notes — ${lesson}`,
    kind: 'pdf',
    category: 'lesson',
    pages: 1 + (i % 3),
    sizeBytes: (150 + i * 20) * KB,
  }),
);

function revisionOf(classId: string, bySubject: Record<string, Item[]>): SeedMaterial[] {
  return Object.entries(bySubject).flatMap(([subjectCode, items]) =>
    items.map(it => withFile({ ...it, category: it.category ?? 'summary', classId, section: 'revision', subjectCode })),
  );
}

function textbooksOf(classId: string, books: typeof TEXTBOOKS): SeedMaterial[] {
  return books.map(([subjectCode, title, pages, sizeBytes]) =>
    withFile({
      materialId: `mat-bk-${subjectCode.toLowerCase()}`,
      classId,
      section: 'textbook',
      subjectCode,
      title,
      kind: 'pdf',
      category: 'textbook',
      pages,
      sizeBytes,
    }),
  );
}

export const MATERIALS: SeedMaterial[] = [
  ...Object.entries(LESSON_ITEMS).flatMap(([lessonId, items]) => {
    const l = LESSONS.find(x => x.lessonId === lessonId)!;
    return items.map(it =>
      withFile({ ...it, category: it.category ?? 'lesson', classId: l.classId, section: 'lesson', lessonId, subjectCode: l.subjectCode }),
    );
  }),
  ...OLDER_ITEMS,
  ...revisionOf(EB9, REVISION),
  ...revisionOf(EB6, REVISION_EB6),
  ...textbooksOf(EB9, TEXTBOOKS),
  ...textbooksOf(EB6, TEXTBOOKS_EB6),
];

/** Materials still "new" for everyone who can see them (prototype MAT_NEW: a1–a3; Maya: one). */
export const NEW_MATERIALS = ['mat-501', 'mat-502', 'mat-503', 'mat-601'];

/** userId → material ids already opened: everything visible except NEW_MATERIALS. */
export function seededMaterialViews(): Record<string, string[]> {
  const seen = (classId: string) =>
    MATERIALS.filter(m => m.classId === classId && !NEW_MATERIALS.includes(m.materialId)).map(m => m.materialId);
  const eb9 = seen(EB9);
  const eb6 = seen(EB6);
  return {
    'u-1041': eb9,
    'u-3188': eb6,
    'u-201': [...eb9, ...eb6],
    'u-202': [...eb9, ...eb6],
  };
}

/** Missed-class reason per student and date (seed/attendance: Omar's excused absence on Fri 6 Nov). */
export const MISSED_REASONS: Record<string, Record<string, string>> = {
  [OMAR]: { '2026-11-06': 'excused' },
};
