// §6l Attendance (docs/reference/spec-attendance.md #68, spec-screens.md #25). Term rate, counts, recent
// days; parents also get pending late/absence alerts. Day status is derived on the server from the
// per-period roll call (absent = every period, late = late in period 1, excused = accepted by the office).
import type { IsoDate, Uuid } from './common';

export interface AttendanceQuery {
  /** Default: the active term. */
  termId?: Uuid;
}

export type AttendanceStatus = 'present' | 'late' | 'absent' | 'excused';

export type ExcuseStatus = 'pending' | 'submitted' | 'accepted' | 'rejected';

export interface AttendanceAlert {
  attendanceRecordId: Uuid;
  date: IsoDate;
  status: AttendanceStatus;
  period: number;
  subject: string;
  minutesLate: number | null;
  excuseStatus: ExcuseStatus;
}

export interface AttendanceDay {
  date: IsoDate;
  status: AttendanceStatus;
  note: string | null;
}

export interface AttendanceSummary {
  daysAttended: number;
  schoolDays: number;
  /** Percent, (present + late) / school days. */
  rate: number;
  late: number;
  absent: number;
  excused: number;
  /** Parents only. */
  pendingAlerts: AttendanceAlert[] | null;
  /** Newest first. */
  days: AttendanceDay[];
}
