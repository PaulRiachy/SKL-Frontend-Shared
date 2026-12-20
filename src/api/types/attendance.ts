// §6l Attendance (docs/reference/spec-attendance.md #68, spec-screens.md #25). Term rate, counts, recent
// days; parents also get pending late/absence alerts. Day status is derived on the server from the
// per-period roll call (absent = every period, late = late in period 1, excused = accepted by the office).
import type { IsoDate, IsoInstant, Uuid } from './common';

export interface AttendanceQuery {
  /** Default: the active term. */
  termId?: Uuid;
}

export type AttendanceStatus = 'present' | 'late' | 'absent' | 'excused';

/** `approved` is final; a `rejected` excuse can be sent again (backend rule, C41). */
export type ExcuseStatus = 'pending' | 'submitted' | 'approved' | 'rejected';

export interface AttendanceAlert {
  attendanceRecordId: Uuid;
  date: IsoDate;
  status: AttendanceStatus;
  period: number;
  subject: string;
  minutesLate?: number | null;
  /** The backend omits it on pendingAlerts: `useAttendance` fills in `pending`. */
  excuseStatus?: ExcuseStatus;
}

/** A day in the list. `notRecorded`: no roll call was taken that day (the backend sends it; the app leaves such days out). */
export type AttendanceDayStatus = AttendanceStatus | 'notRecorded';

export interface AttendanceDay {
  date: IsoDate;
  status: AttendanceDayStatus;
  note?: string | null;
}

/** The office's answer to one excuse (C41, API-DRIFT §6). */
export interface AttendanceExcuseDecision {
  decisionId: Uuid;
  attendanceRecordId: Uuid;
  date: IsoDate;
  period: number;
  status: ExcuseStatus;
  reviewedAt: IsoInstant;
}

export interface AttendanceSummary {
  daysAttended: number;
  schoolDays: number;
  /** Percent, (present + late) / school days. Left out before any school day has passed. */
  rate?: number | null;
  late: number;
  absent: number;
  excused: number;
  /** Parents only. */
  pendingAlerts?: AttendanceAlert[] | null;
  /** Newest first. */
  days: AttendanceDay[];
  /** Parents: the office's answers to excuses already sent. */
  excuseDecisions?: AttendanceExcuseDecision[] | null;
}

export type ExcuseReason = 'trafficTransportDelay' | 'medicalAppointment' | 'familyReason';

/** Spec #71: note up to 500 characters. */
export const EXCUSE_NOTE_MAX = 500;

/** #71, parents: at least one of the three. Can be sent again until the office has reviewed it. */
export interface ExcuseRequest {
  reasonCode?: ExcuseReason;
  note?: string;
  /** POST /files, purpose `excuse` (a doctor's note). */
  fileId?: Uuid;
}

export interface ExcuseResponse {
  attendanceRecordId?: Uuid | null;
  excuseStatus: ExcuseStatus;
}

// ---- Roll call (#69 GET, #70 PUT; teachers; spec-screens #50, ADR-038) -----------------------------

/** Both roll-call calls: one class, one date, one period (1-based bell number). */
export interface RollCallQuery {
  date: IsoDate;
  period: number;
}

/**
 * The spec lists present | late | absent (+ null = not taken). We also let the teacher mark `excused`
 * (blueprint C26 P/L/A/E, prototype `e`): ADR-038, to confirm with the backend.
 */
export type RollCallStatus = 'present' | 'late' | 'absent' | 'excused';

export interface RollCallEntry {
  studentId: Uuid;
  fullName: string;
  rollNumber: number;
  /** null = not taken yet for this period. */
  status?: RollCallStatus | null;
  /** Only when status is `late` (ADR-038: the GET example has none; we read it back if sent). */
  minutesLate?: number | null;
}

export interface RollCallResponse {
  alreadySubmitted: boolean;
  entries: RollCallEntry[];
}

export interface SaveRollCallEntry {
  studentId: Uuid;
  status: RollCallStatus;
  /** Late only. */
  minutesLate?: number;
}

/** #70: 422 for a future period, 403 CLASS_NOT_ASSIGNED. Absent and late raise the parent alert. */
export interface SaveRollCallRequest {
  entries: SaveRollCallEntry[];
}

export interface SaveRollCallResponse {
  saved: number;
  /** Ours (ADR-038): parent alerts this save raised (students newly late or absent). Absent → neutral toast. */
  alertsSent?: number;
}

/** Minutes-late stepper bounds (ours, ADR-038). */
export const MINUTES_LATE_MIN = 1;
export const MINUTES_LATE_MAX = 60;
export const MINUTES_LATE_DEFAULT = 5;
