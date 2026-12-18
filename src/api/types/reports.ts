// §6s Teacher reports (docs/reference/spec-teacher-classes-reports.md #109 #110, spec-screens #79; C37, ADR-045).
// Row shapes are ours: the spec lists the three arrays without fields.
import type { Uuid } from './common';

export interface ReportsQuery {
  termId?: Uuid;
  /** Omitted = all the teacher's classes. */
  classId?: Uuid;
}

export interface AttendanceByClass {
  classId: Uuid;
  className: string;
  /** 0–100. */
  rate: number;
}

export interface GradeBand {
  /** e.g. "16–20". */
  label: string;
  count: number;
}

export interface StudentPerformance {
  studentId: Uuid;
  fullName: string;
  /** Out of 20; null before the first published mark. */
  average?: number | null;
  mention?: string | null;
  rank: number;
}

export interface TeacherReports {
  attendanceByClass: AttendanceByClass[];
  gradeDistribution: GradeBand[];
  studentPerformance: StudentPerformance[];
}

export interface ReportExport {
  url: string;
  expiresAt: string;
  name: string;
}
