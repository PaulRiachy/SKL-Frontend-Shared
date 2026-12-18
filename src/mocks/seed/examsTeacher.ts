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
  hasAnswerKey: boolean;
}

export const TEACHER_EXAMS: SeedTeacherExam[] = [
  { id: 'texam-1', teacherId: 'u-301', classId: 'cls-eb9b', termId: 'term-1', title: 'Quiz — Radicals', type: 'mcq', questionCount: 10, status: 'graded', date: '2026-11-05', gradingMode: 'auto', files: [], hasAnswerKey: true },
  { id: 'texam-2', teacherId: 'u-301', classId: 'cls-eb9a', termId: 'term-1', title: 'Quiz — Radicals', type: 'mcq', questionCount: 10, status: 'published', date: '2026-11-13', gradingMode: 'auto', files: [], hasAnswerKey: true },
  { id: 'texam-3', teacherId: 'u-301', classId: 'cls-eb9b', termId: 'term-1', title: '1st term exam', type: 'mixed', questionCount: 20, status: 'draft', date: '2026-11-30', gradingMode: 'autoAndManual', files: [{ fileId: 'file-texam-3', name: 'maths_eb9_T1_exam.pdf' }], hasAnswerKey: true },
];

export interface SeedPaperTask {
  teacherId: string;
  examSessionItemId: string;
  title: string;
  dueDate: string;
  status: PaperStatus;
  reviewer: string | null;
}

export const PAPER_TASKS: SeedPaperTask[] = [
  { teacherId: 'u-301', examSessionItemId: 'ex-meb9', title: 'Maths EB9 exam paper', dueDate: '2026-11-23', status: 'toUpload', reviewer: 'Mrs. Nada Frem' },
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
];

export interface SeedSwap {
  id: string;
  dutyId: string;
  teacherId: string;
  replacementTeacherId: string;
  reason: string;
  status: SwapStatus;
  colleagueApproval: ApprovalState;
  coordinatorApproval: ApprovalState;
}

export const SWAPS: SeedSwap[] = [];
