// Teacher exams, invigilation seed (spec #57–#67, prototype teacher-app.html `examsT`, `duties`, paperStatus; C37).
// Ms. Khoury (u-301) teaches Maths in EB9 B, EB9 A and S1 B. Exam answers have no data source (open item O-1).
import type { ApprovalState, GradingMode, PaperStatus, SwapStatus, TeacherExamStatus, TeacherExamType } from '../../api/types/exams';

export interface SeedTeacherExam {
  id: string;
  teacherId: string;
  classId: string;
  termId: string;
  title: string;
  type: TeacherExamType;
  questionCount: number;
  status: TeacherExamStatus;
  date: string | null;
  gradingMode: GradingMode;
  files: { fileId: string; name: string }[];
  /** C44: the CMS review of a published exam. */
  reviewedAt?: string | null;
  reviewApproved?: boolean | null;
  rejectionReason?: string | null;
}

export const TEACHER_EXAMS: SeedTeacherExam[] = [
  { id: 'texam-1', teacherId: 'u-301', classId: 'cls-eb9b', termId: 'term-1', title: 'Quiz — Radicals', type: 'mcq', questionCount: 10, status: 'graded', date: '2026-11-05', gradingMode: 'auto', files: [], reviewedAt: '2026-11-03T09:00:00Z', reviewApproved: true },
  { id: 'texam-2', teacherId: 'u-301', classId: 'cls-eb9a', termId: 'term-1', title: 'Quiz — Radicals', type: 'mcq', questionCount: 10, status: 'published', date: '2026-11-13', gradingMode: 'auto', files: [], reviewedAt: '2026-11-11T09:30:00Z', reviewApproved: false, rejectionReason: 'Question 4 has two correct answers.' },
  { id: 'texam-3', teacherId: 'u-301', classId: 'cls-eb9b', termId: 'term-1', title: '1st term exam', type: 'mixed', questionCount: 20, status: 'draft', date: '2026-11-30', gradingMode: 'autoAndManual', files: [{ fileId: 'file-texam-3', name: 'maths_eb9_T1_exam.pdf' }, { fileId: 'file-texam-3k', name: 'maths_eb9_T1_key.pdf' }] },
];

export interface SeedPaperTask {
  teacherId: string;
  examSessionItemId: string;
  title: string;
  dueDate: string;
  status: PaperStatus;
  reviewer: string | null;
  rejectionReason: string | null;
}

export const PAPER_TASKS: SeedPaperTask[] = [
  { teacherId: 'u-301', examSessionItemId: 'ex-meb9', title: 'Maths EB9 exam paper', dueDate: '2026-11-23', status: 'pending', reviewer: 'Mrs. Nada Frem', rejectionReason: null },
  { teacherId: 'u-301', examSessionItemId: 'ex-s1pc', title: 'S1 Physics & Chemistry exam paper', dueDate: '2026-11-25', status: 'rejected', reviewer: 'Mrs. Nada Frem', rejectionReason: 'The answer key is missing question 6.' },
];

export interface SeedDuty {
  dutyId: string;
  teacherId: string;
  termId: string;
  date: string;
  start: string;
  end: string;
  exam: string;
  room: string;
  coInvigilator: string | null;
}

export const DUTIES: SeedDuty[] = [
  { dutyId: 'duty-1', teacherId: 'u-301', termId: 'term-1', date: '2026-11-26', start: '08:00', end: '10:00', exam: 'EB9 French', room: 'Hall A', coInvigilator: 'Ms. Lara Zein' },
  { dutyId: 'duty-2', teacherId: 'u-301', termId: 'term-1', date: '2026-11-30', start: '08:00', end: '10:00', exam: 'EB9 Mathematics', room: 'Hall A', coInvigilator: 'Mr. Karim Aoun' },
  { dutyId: 'duty-3', teacherId: 'u-301', termId: 'term-1', date: '2026-12-02', start: '10:30', end: '12:00', exam: 'S1 Physics & Chemistry', room: 'Room 207', coInvigilator: 'Ms. Rita Salameh' },
  // Colleagues' duties (C44): what a swap can be exchanged for.
  { dutyId: 'duty-4', teacherId: 'u-302', termId: 'term-1', date: '2026-12-01', start: '08:00', end: '10:00', exam: 'EB9 Arabic', room: 'Room 105', coInvigilator: 'Ms. Hala Nasr' },
  { dutyId: 'duty-5', teacherId: 'u-302', termId: 'term-1', date: '2026-12-03', start: '10:30', end: '12:00', exam: 'EB8 History', room: 'Hall B', coInvigilator: 'Mr. Elie Rahme' },
  { dutyId: 'duty-6', teacherId: 'u-303', termId: 'term-1', date: '2026-12-04', start: '08:00', end: '10:00', exam: 'EB9 English', room: 'Hall A', coInvigilator: 'Ms. Dana Karam' },
];

export interface SeedSwap {
  id: string;
  /** The requester's duty. */
  dutyId: string;
  requesterId: string;
  replacementDutyId: string;
  replacementTeacherId: string;
  reason: string;
  status: SwapStatus;
  colleagueApproval: ApprovalState;
  coordinatorApproval: ApprovalState;
  revision: number;
  requestedAt: string;
  colleagueDecidedAt: string | null;
  resolvedAt: string | null;
}

/** One request waiting for Ms. Khoury (u-301): Mr. Itani offers duty-4 for her duty-3. */
export const SWAPS: SeedSwap[] = [
  {
    id: 'swap-in-1',
    dutyId: 'duty-4',
    requesterId: 'u-302',
    replacementDutyId: 'duty-3',
    replacementTeacherId: 'u-301',
    reason: 'Dentist appointment on 1 December morning.',
    status: 'pending',
    colleagueApproval: 'pending',
    coordinatorApproval: 'pending',
    revision: 1,
    requestedAt: '2026-11-20T08:00:00Z',
    colleagueDecidedAt: null,
    resolvedAt: null,
  },
];
