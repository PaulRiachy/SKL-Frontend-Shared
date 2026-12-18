// Homework seed (prototype S `homework` @886, spec #30 #31): the six prototype items for EB9 B.
// C15 made the agenda rows; C16 adds instructions, max marks, due times and the per-student hand-ins.
// Ids hw-412 / hw-418 match seed/calendar.ts, hw-371 the spec #22 example. The teacher is the class's
// teaching assignment for the subject (handlers/timetable.ts `teacherOf`).
// The mutable copy of HOMEWORK_STATE lives in `db.homeworkState` (hand-ins write to it).
// No native imports (the Postman export loads this in Node).

export type SeedHomeworkStatus = 'todo' | 'missing' | 'submitted' | 'marked';

export interface SeedHomework {
  homeworkId: string;
  classId: string;
  subjectCode: string;
  title: string;
  /** The agenda day it was set ("Given today"). */
  givenOn: string;
  /** Due date ("Due today"). */
  due: string;
  /** Due instant (UTC). Default: 07:40 Beirut on `due`, the start of the first period (spec example). */
  dueAt: string;
  instructions: string;
  maxScore: number;
  /** The teacher's own files (C41). Their `db.files` rows are `HOMEWORK_ATTACHMENTS`. */
  attachments?: SeedSubmissionFile[];
}

export interface SeedSubmissionFile {
  fileId: string;
  name: string;
  contentType: string;
}

export interface SeedHomeworkState {
  /** Stored status: `submitted` / `marked` once handed in. With no hand-in the CASE rule decides todo/missing. */
  status: SeedHomeworkStatus;
  late?: boolean;
  submissionId?: string;
  submittedAt?: string;
  files?: SeedSubmissionFile[];
  score?: number;
  feedback?: string;
  /** The teacher's userId (feedbackBy is their short name). */
  feedbackByUserId?: string;
  reminderSentAt?: string;
  redo?: { reason: string; at: string };
  /** Hand-ins sent back for redo (#37): kept in the history, no longer active (C33). */
  archived?: SeedArchivedSubmission[];
}

export interface SeedArchivedSubmission {
  submissionId: string;
  submittedAt: string;
  archivedAt: string;
  reason: string;
  files: SeedSubmissionFile[];
}

/** 07:40 Beirut (UTC+2 in November) = 05:40Z. */
const dueAt = (date: string) => `${date}T05:40:00Z`;

export const HOMEWORK: SeedHomework[] = [
  {
    homeworkId: 'hw-412',
    classId: 'cls-eb9b',
    subjectCode: 'M',
    title: "Thales' theorem worksheet",
    givenOn: '2026-11-12',
    due: '2026-11-18',
    dueAt: dueAt('2026-11-18'),
    instructions: "Six problems on Thales' theorem and its converse. Draw clear, labelled figures and justify each ratio.",
    maxScore: 10,
    attachments: [{ fileId: 'fil-hw412-sheet', name: 'thales_worksheet.pdf', contentType: 'application/pdf' }],
  },
  {
    homeworkId: 'hw-418',
    classId: 'cls-eb9b',
    subjectCode: 'M',
    title: 'Factorisation problems',
    givenOn: '2026-11-16',
    due: '2026-11-23',
    dueAt: dueAt('2026-11-23'),
    instructions: 'Problems 3–10 p.61 (CRDP textbook): factorise using the remarkable identities, then solve the equations.',
    maxScore: 10,
  },
  {
    homeworkId: 'hw-366',
    classId: 'cls-eb9b',
    subjectCode: 'Hi',
    title: "Map exercise — Lebanon's regions",
    givenOn: '2026-11-09',
    due: '2026-11-10',
    dueAt: dueAt('2026-11-10'),
    instructions: "On the blank map, label Lebanon's five geographic regions and its main rivers (Litani, Orontes, Nahr Ibrahim…).",
    maxScore: 20,
  },
  {
    homeworkId: 'hw-371',
    classId: 'cls-eb9b',
    subjectCode: 'M',
    title: 'Exercises p.84 — Radicals',
    givenOn: '2026-11-10',
    due: '2026-11-12',
    dueAt: dueAt('2026-11-12'),
    instructions: 'Exercises 1–12 p.84 (CRDP textbook): simplify and rationalise the expressions. Show your working.',
    maxScore: 10,
  },
  {
    homeworkId: 'hw-368',
    classId: 'cls-eb9b',
    subjectCode: 'Fr',
    title: 'Résumé — Le Petit Prince ch.1–5',
    givenOn: '2026-11-09',
    due: '2026-11-13',
    dueAt: dueAt('2026-11-13'),
    instructions: 'Résumé de 150 mots des chapitres 1 à 5 du Petit Prince.',
    maxScore: 20,
  },
  {
    homeworkId: 'hw-369',
    classId: 'cls-eb9b',
    subjectCode: 'Ph',
    title: 'Lab report — Density',
    givenOn: '2026-11-09',
    due: '2026-11-12',
    dueAt: dueAt('2026-11-12'),
    instructions: 'Measure the density of three solids and write a lab report: method, results table and conclusion.',
    maxScore: 20,
  },
  // EB6 A (Maya, C24). hw-503 is the deadline in seed/calendar.ts; home counts one to do.
  {
    homeworkId: 'hw-503',
    classId: 'cls-eb6a',
    subjectCode: 'Sc6',
    title: 'Plant cell drawing',
    givenOn: '2026-11-13',
    due: '2026-11-19',
    dueAt: dueAt('2026-11-19'),
    instructions: 'Draw a plant cell on A4 paper and label the wall, membrane, nucleus, vacuole and chloroplasts.',
    maxScore: 10,
  },
  {
    homeworkId: 'hw-501',
    classId: 'cls-eb6a',
    subjectCode: 'M6',
    title: 'Decimals — exercises p.38',
    givenOn: '2026-11-10',
    due: '2026-11-12',
    dueAt: dueAt('2026-11-12'),
    instructions: 'Exercises 1–8 p.38 (CRDP textbook): order the decimals, then add and subtract them.',
    maxScore: 10,
  },
];

/** The teacher's attachments (C41): open to the class, in the viewer. */
export const HOMEWORK_ATTACHMENTS: (SeedSubmissionFile & { ownerId: string; classId: string })[] = [
  { fileId: 'fil-hw412-sheet', name: 'thales_worksheet.pdf', contentType: 'application/pdf', ownerId: 'u-301', classId: 'cls-eb9b' },
];

/** Seeded hand-in files (db.files rows; the image is a placeholder data URI). */
export const HOMEWORK_FILES: (SeedSubmissionFile & { ownerId: string; studentId: string })[] = [
  { fileId: 'fil-hw371', name: 'omar_haddad_exercises_p84.jpg', contentType: 'image/jpeg', ownerId: 'u-1041', studentId: 'stu-1041' },
  { fileId: 'fil-hw368', name: 'omar_haddad_resume_petit_prince.pdf', contentType: 'application/pdf', ownerId: 'u-1041', studentId: 'stu-1041' },
  { fileId: 'fil-hw369', name: 'omar_haddad_lab_report_density.pdf', contentType: 'application/pdf', ownerId: 'u-1041', studentId: 'stu-1041' },
  // C33: the rest of EB9 B's hand-ins for hw-371 (roster-only students, teacher review demo; prototype h1).
  { fileId: 'fil-hw371-9b01', name: 'aya_hassan_p84.jpg', contentType: 'image/jpeg', ownerId: 'u-9b01', studentId: 'stu-9b01' },
  { fileId: 'fil-hw371-9b02', name: 'karim_mansour_p84.jpg', contentType: 'image/jpeg', ownerId: 'u-9b02', studentId: 'stu-9b02' },
  { fileId: 'fil-hw371-9b03', name: 'lina_tannous_p84.jpg', contentType: 'image/jpeg', ownerId: 'u-9b03', studentId: 'stu-9b03' },
  { fileId: 'fil-hw371-9b06', name: 'rana_saad_p84.jpg', contentType: 'image/jpeg', ownerId: 'u-9b06', studentId: 'stu-9b06' },
  { fileId: 'fil-hw371-9b07', name: 'sami_farah_p84.jpg', contentType: 'image/jpeg', ownerId: 'u-9b07', studentId: 'stu-9b07' },
  { fileId: 'fil-hw371-9b08', name: 'tala_aoun_p84.jpg', contentType: 'image/jpeg', ownerId: 'u-9b08', studentId: 'stu-9b08' },
  { fileId: 'fil-hw501', name: 'maya_haddad_decimals_p38.jpg', contentType: 'image/jpeg', ownerId: 'u-3188', studentId: 'stu-3188' },
];

const file = (id: string): SeedSubmissionFile => {
  const f = HOMEWORK_FILES.find(x => x.fileId === id)!;
  return { fileId: f.fileId, name: f.name, contentType: f.contentType };
};

/** homeworkId → studentId → state. A student with no row has status `todo` (or `missing` once past due). */
export const HOMEWORK_STATE: Record<string, Record<string, SeedHomeworkState>> = {
  // Returned for redo on Sat 14 Nov (spec #37): the hand-in is archived, so the status is back to todo.
  'hw-412': {
    'stu-1041': { status: 'todo', redo: { reason: 'Only problems 1–3 were in the photo. Please hand in all six problems.', at: '2026-11-14T09:15:00Z' } },
  },
  'hw-418': { 'stu-1041': { status: 'todo' } },
  'hw-366': { 'stu-1041': { status: 'missing', reminderSentAt: '2026-11-11T15:00:00Z' } },
  'hw-371': {
    'stu-9b01': { status: 'marked', late: false, submissionId: 'sub-371-9b01', submittedAt: '2026-11-11T18:10:00Z', files: [file('fil-hw371-9b01')], score: 9, feedback: 'Good work — check ex. 7 again.', feedbackByUserId: 'u-301' },
    'stu-9b02': { status: 'submitted', late: false, submissionId: 'sub-371-9b02', submittedAt: '2026-11-11T19:40:00Z', files: [file('fil-hw371-9b02')] },
    'stu-9b03': { status: 'marked', late: true, submissionId: 'sub-371-9b03', submittedAt: '2026-11-12T16:05:00Z', files: [file('fil-hw371-9b03')], score: 6, feedback: 'Good work — check ex. 7 again.', feedbackByUserId: 'u-301' },
    'stu-9b06': { status: 'submitted', late: false, submissionId: 'sub-371-9b06', submittedAt: '2026-11-11T20:20:00Z', files: [file('fil-hw371-9b06')] },
    'stu-9b07': { status: 'marked', late: true, submissionId: 'sub-371-9b07', submittedAt: '2026-11-13T07:00:00Z', files: [file('fil-hw371-9b07')], score: 5, feedback: 'Show all your steps.', feedbackByUserId: 'u-301' },
    'stu-9b08': { status: 'submitted', late: false, submissionId: 'sub-371-9b08', submittedAt: '2026-11-12T04:50:00Z', files: [file('fil-hw371-9b08')] },
    'stu-1041': {
      status: 'marked',
      late: false,
      submissionId: 'sub-371-1041',
      submittedAt: '2026-11-12T05:10:00Z',
      files: [file('fil-hw371')],
      score: 9,
      feedback: 'Very clean work. Check exercise 7 — simplify the final radical.',
      feedbackByUserId: 'u-301',
    },
  },
  'hw-368': {
    'stu-1041': {
      status: 'marked',
      late: true,
      submissionId: 'sub-368-1041',
      submittedAt: '2026-11-14T16:20:00Z',
      files: [file('fil-hw368')],
      score: 14,
      feedback: 'Bon travail, mais attention aux accords.',
      feedbackByUserId: 'u-303',
    },
  },
  'hw-503': { 'stu-3188': { status: 'todo' } },
  'hw-501': {
    'stu-3188': {
      status: 'marked',
      late: false,
      submissionId: 'sub-501-3188',
      submittedAt: '2026-11-11T16:05:00Z',
      files: [file('fil-hw501')],
      score: 9,
      feedback: 'Neat and careful. Well done Maya!',
      feedbackByUserId: 'u-309',
    },
  },
  'hw-369': {
    'stu-1041': {
      status: 'marked',
      late: false,
      submissionId: 'sub-369-1041',
      submittedAt: '2026-11-12T05:30:00Z',
      files: [file('fil-hw369')],
      score: 17,
      feedback: 'Good method; units missing in Q3.',
      feedbackByUserId: 'u-305',
    },
  },
};
