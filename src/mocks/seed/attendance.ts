// Attendance seed (spec #68, prototype S `attendance` @1946, TERM_ATT/attRows @1639): term counts and recent
// days per student and term. The numbers match home (seed/state.ts: 97 %, 1 late, 1 excused) and the report
// card line "32 / 33 days · 1 late · 1 excused absence". Parent pending alerts follow the spec #25 example.
import type { AttendanceAlert, AttendanceDay } from '../../api/types/attendance';

export interface SeedAttendanceTerm {
  daysAttended: number;
  schoolDays: number;
  rate: number;
  late: number;
  absent: number;
  excused: number;
  pendingAlerts: AttendanceAlert[];
  /** Newest first. */
  days: AttendanceDay[];
}

/** studentId → termId → term. */
export const ATTENDANCE: Record<string, Record<string, SeedAttendanceTerm>> = {
  'stu-1041': {
    'term-1': {
      daysAttended: 32,
      schoolDays: 33,
      rate: 97,
      late: 1,
      absent: 0,
      excused: 1,
      pendingAlerts: [
        {
          attendanceRecordId: 'att-8841',
          date: '2026-11-12',
          status: 'late',
          period: 1,
          subject: 'Arabic',
          minutesLate: 12,
          excuseStatus: 'pending',
        },
      ],
      days: [
        { date: '2026-11-16', status: 'present', note: null },
        { date: '2026-11-13', status: 'present', note: null },
        { date: '2026-11-12', status: 'late', note: 'arrived 08:05' },
        { date: '2026-11-11', status: 'present', note: null },
        { date: '2026-11-10', status: 'present', note: null },
        { date: '2026-11-09', status: 'present', note: null },
        { date: '2026-11-06', status: 'excused', note: null },
        { date: '2026-11-05', status: 'present', note: null },
      ],
    },
  },
  'stu-3188': {
    'term-1': {
      daysAttended: 32,
      schoolDays: 33,
      rate: 97,
      late: 0,
      absent: 0,
      excused: 1,
      pendingAlerts: [],
      days: [
        { date: '2026-11-16', status: 'present', note: null },
        { date: '2026-11-13', status: 'present', note: null },
        { date: '2026-11-12', status: 'present', note: null },
        { date: '2026-11-11', status: 'present', note: null },
        { date: '2026-11-10', status: 'excused', note: null },
        { date: '2026-11-09', status: 'present', note: null },
      ],
    },
  },
};
