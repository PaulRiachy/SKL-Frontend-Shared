// Agenda seed (spec #72, prototype S `agenda` @1936, data @985–1021): lesson topics per class and period,
// agenda notes, conduct remarks and parent signatures for 9–27 Nov 2026 (EB9 B / Omar). Periods themselves
// come from the timetable pattern (seed/timetable.ts), so agenda and timetable always agree.
// Earlier school days of the term are "history": the handler lists their periods (no topic) and signs
// them with the primary guardian's generated signature, up to AUTO_SIGNED_THROUGH.
// Topics, notes and remarks are teacher-written server text: they stay in the language they were written in.

/** classId → date → topic per period (index 0 = P1); null = not logged (yet). */
export const AGENDA_TOPICS: Record<string, Record<string, (string | null)[]>> = {
  'cls-eb9b': {
    '2026-11-09': [
      'القواعد: المفعول المطلق',
      'Ch.3 Radicals — quiz corrections',
      'Unit 3 — Reading: “My Lebanon” (intro)',
      'Ch.2 The nervous system — neurons',
      'Le Petit Prince, ch.1–5 — discussion',
      'Lebanon’s regions',
      'Volleyball — serves',
    ],
    '2026-11-10': [
      'Density — mass and volume',
      'Ch.3 Radicals — rationalising denominators',
      'Grammaire : les accords du participe passé',
      'نص «الأرز» — شرح المفردات',
      'Grammar — the passive voice',
      'Civics — Lebanon’s institutions',
      'Reflexes — lab preparation',
    ],
    '2026-11-11': [
      'Le Petit Prince, ch.6 — lecture',
      'Density of liquids',
      'Writing — a descriptive paragraph',
      'Ch.2 The reflex arc',
      'Ch.3 Radicals — practice exercises',
      'Geography — Lebanon’s rivers',
      'التعبير الكتابي: وصف مكان',
    ],
    '2026-11-12': [
      'القواعد: الحال',
      'Vocabulary — Unit 3',
      'Ch.4 Thales’ theorem',
      'Dictée préparée',
      'Measuring density (lab)',
      'Reflex arc — exercises',
      'Volleyball — match',
    ],
    '2026-11-13': [
      'Le Petit Prince, ch.6–8',
      'Ch.4 Thales’ theorem — exercises',
      'نص «الأرز» — أسئلة الفهم',
      'History — independence of 1943',
      'Reading — “My Lebanon”, part 2',
      'Density — exercises',
      'Revision — the nervous system',
    ],
    // Today (09:41): P1–P2 are logged, P3–P7 are "Later today".
    '2026-11-16': ['القواعد: التمييز', 'Ch.4 Thales’ theorem — converse', null, null, null, null, null],
  },
  // EB6 A (Maya): made up, the last two school days (to sign, C25) and this morning (C24).
  'cls-eb6a': {
    '2026-11-12': [
      'Parts of a flower — labelling',
      'Reading — “The old cedar”, part 1',
      'Dictée préparée',
      'Decimals — place value',
      'تعبير: وصف فصل الشتاء',
      'L’imparfait — leçon',
      'Cedar collage — colours',
    ],
    '2026-11-13': [
      'Plant cells — wall, membrane, nucleus',
      'Reading — “The old cedar”',
      'Dictée préparée — corrections',
      'Decimals — comparing and ordering',
      'قراءة: في القرية',
      'L’imparfait — exercices',
      'Cedar collage — finishing',
    ],
    '2026-11-16': ['القواعد: الفعل والفاعل', 'Fractions — equivalent fractions', null, null, null, null, null],
  },
};

/** Lessons with class materials: classId → date → period → {lessonId, materials}. Prototype MAT_LESSONS. */
export const AGENDA_LESSONS: Record<string, Record<string, Record<number, { lessonId: string; materials: number }>>> = {
  'cls-eb9b': {
    '2026-11-09': { 6: { lessonId: 'les-67', materials: 2 } },
    '2026-11-10': { 2: { lessonId: 'les-71', materials: 2 } },
    '2026-11-11': { 4: { lessonId: 'les-74', materials: 2 } },
    '2026-11-12': { 3: { lessonId: 'les-76', materials: 2 }, 5: { lessonId: 'les-77', materials: 2 } },
    '2026-11-13': { 1: { lessonId: 'les-79', materials: 1 } },
    '2026-11-16': { 2: { lessonId: 'les-82', materials: 2 } },
  },
};

/** "Notes for parents" (agenda notes, spec #75): classId → date → notes. */
export const AGENDA_NOTES: Record<string, Record<string, string[]>> = {
  'cls-eb9b': {
    '2026-11-09': ['Photo & media consent form — please sign in the app'],
    '2026-11-10': ['Bring the geometry set on Thursday'],
    '2026-11-11': ['Parent–teacher meetings Wed 18 Nov, 15:00–18:00 — book a slot'],
    '2026-11-13': ['Independence Day ceremony Fri 20 Nov — full school uniform'],
    '2026-11-16': ['1st term exams start Thu 26 Nov — timetable in the app'],
    '2026-11-18': ['Parent–teacher meetings today, 15:00–18:00'],
    '2026-11-20': ['Independence Day ceremony — full school uniform'],
    '2026-11-26': ['1st term exams begin — French, 08:00–10:00, Hall A'],
  },
};

/** Notes about one student (e.g. a late arrival): studentId → date → notes. */
export const AGENDA_STUDENT_NOTES: Record<string, Record<string, string[]>> = {
  'stu-1041': { '2026-11-12': ['Omar arrived late to P1 (08:05)'] },
};

/** Conduct remarks shown in the agenda: studentId → date → remarks. */
export const AGENDA_REMARKS: Record<string, Record<string, { by: string; type: 'positive' | 'concern'; text: string }[]>> = {
  'stu-1041': {
    '2026-11-10': [
      { by: 'Ms. Salameh', type: 'concern', text: 'Map exercise not handed in.' },
      { by: 'Ms. Khoury', type: 'positive', text: 'Excellent explanation of rationalising denominators to the class.' },
    ],
    '2026-11-13': [{ by: 'Mr. Nehme', type: 'positive', text: 'Helped organise the Independence Day rehearsal.' }],
  },
  // Her notes in seed/conduct.ts (C24).
  'stu-3188': {
    '2026-11-09': [{ by: 'Ms. Abi Nader', type: 'concern', text: 'Talking during the French dictation after two reminders.' }],
    '2026-11-13': [
      { by: 'Administration', type: 'concern', text: 'Detention on Friday 20 November, 14:30–15:30, for repeated disruption in class.' },
    ],
  },
};

export interface SeedAgendaSignature {
  signerUserId: string;
  signer: string;
  signedAt: string;
  /** Which seeded image (seed/signatures.ts)… */
  variant?: 1 | 2 | 3 | 4;
  /** …or the PNG the parent uploaded (agenda.sign, C25). */
  fileId?: string;
  note?: string;
}

/** studentId → date → signature (prototype AG_SIGS; 20:15 Beirut = 18:15Z in November). */
export const AGENDA_SIGNATURES: Record<string, Record<string, SeedAgendaSignature>> = {
  'stu-1041': {
    '2026-11-09': { signerUserId: 'u-201', signer: 'Fadi Haddad', signedAt: '2026-11-09T18:15:00Z', variant: 1 },
    '2026-11-10': {
      signerUserId: 'u-201',
      signer: 'Fadi Haddad',
      signedAt: '2026-11-10T17:50:00Z',
      variant: 2,
      note: 'Omar will hand in the map tomorrow. Sorry.',
    },
    '2026-11-11': { signerUserId: 'u-201', signer: 'Fadi Haddad', signedAt: '2026-11-11T19:05:00Z', variant: 3 },
    '2026-11-12': {
      signerUserId: 'u-201',
      signer: 'Fadi Haddad',
      signedAt: '2026-11-12T18:30:00Z',
      variant: 4,
      note: 'Late this morning because of traffic on the Ring.',
    },
    // 13 Nov (Fri) and today are not signed yet.
  },
};

/** Days up to this date with no seeded signature are signed by the primary guardian (generated history).
 *  Omar: the seeded weeks start on 9 Nov. Maya: Thu 12 and Fri 13 Nov are left to sign, for "Sign all" (C25). */
export const AUTO_SIGNED_THROUGH: Record<string, string> = {
  'stu-1041': '2026-11-06',
  'stu-3188': '2026-11-11',
};

/** Seeded signature image ids, one per variant (seed/signatures.ts). */
export const signatureFileId = (variant: 1 | 2 | 3 | 4): string => `fil-sig-v${variant}`;
