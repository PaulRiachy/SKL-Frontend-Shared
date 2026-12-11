// Story/test fixtures for C56: Tue 10 Nov (signed, remarks, homework) and today (later today chips).
import type { AgendaDay } from '../../../api/types/agenda';

export const signedDay: AgendaDay = {
  date: '2026-11-10',
  status: 'signed',
  periods: [
    { period: 1, subject: 'Physics & Chemistry', subjectCode: 'Ph', teacher: 'Mr. Aoun', topic: 'Density — mass and volume', lessonId: null, materials: null, laterToday: null },
    { period: 2, subject: 'Mathematics', subjectCode: 'M', teacher: 'Ms. Khoury', topic: 'Ch.3 Radicals — rationalising denominators', lessonId: 'les-71', materials: 2, laterToday: null },
    { period: 4, subject: 'Arabic', subjectCode: 'Ar', teacher: 'Mr. Itani', topic: 'نص «الأرز» — شرح المفردات', lessonId: null, materials: null, laterToday: null },
  ],
  homeworkGiven: [{ homeworkId: 'hw-371', title: 'Exercises p.84 — Radicals', due: '2026-11-12', status: 'marked', subject: 'Mathematics', subjectCode: 'M', late: null }],
  homeworkDue: [{ homeworkId: 'hw-366', title: "Map exercise — Lebanon's regions", due: '2026-11-10', status: 'missing', subject: 'History, Geography & Civics', subjectCode: 'Hi', late: null }],
  notes: ['Bring the geometry set on Thursday'],
  remarks: [
    { by: 'Ms. Salameh', type: 'concern', text: 'Map exercise not handed in.' },
    { by: 'Ms. Khoury', type: 'positive', text: 'Excellent explanation of rationalising denominators to the class.' },
  ],
  signature: { signer: 'Fadi Haddad', signedAt: '2026-11-10T17:50:00Z', imageFileId: 'fil-sig-v2', note: null },
};

export const todayDay: AgendaDay = {
  date: '2026-11-16',
  status: 'unsigned',
  periods: [
    { period: 1, subject: 'Arabic', subjectCode: 'Ar', teacher: 'Mr. Itani', topic: 'القواعد: التمييز', lessonId: null, materials: null, laterToday: null },
    { period: 2, subject: 'Mathematics', subjectCode: 'M', teacher: 'Ms. Khoury', topic: 'Ch.4 Thales’ theorem — converse', lessonId: 'les-82', materials: 2, laterToday: null },
    { period: 3, subject: 'English', subjectCode: 'En', teacher: 'Ms. Zein', laterToday: true, topic: null, lessonId: null, materials: null },
    { period: 4, subject: 'Life & Earth Sciences', subjectCode: 'Bi', teacher: 'Dr. Rahal', laterToday: true, topic: null, lessonId: null, materials: null },
  ],
  homeworkGiven: [{ homeworkId: 'hw-418', title: 'Factorisation problems', due: '2026-11-23', status: 'todo', subject: 'Mathematics', subjectCode: 'M', late: null }],
  homeworkDue: [],
  notes: ['1st term exams start Thu 26 Nov — timetable in the app'],
  remarks: [],
  signature: null,
};
