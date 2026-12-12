// §6r Student profile (docs/reference/spec-profiles.md #103, spec-screens.md #33 #40).
// The parent-only actions (#104–#106: medical update, pickups) are typed in C28.
import type { IsoDate, IsoInstant, Uuid } from './common';

/** The spec elides this shape ("contacts": [ … ]): name, relationship and phone are our assumption (ADR-029). */
export interface ProfileContact {
  name: string;
  /** Server label: "Father". */
  relationship: string;
  /** E.164. */
  phone: string;
}

export interface StudentHealth {
  dateOfBirth: IsoDate;
  bloodType: string | null;
  allergies: string[];
  medicalNotes: string | null;
}

export interface AuthorizedPickup {
  pickupId: Uuid;
  fullName: string;
  relationship: string;
  phone: string;
}

/** An open request waiting for the nurse (#104). The spec gives no shape: confirm in C28. */
export interface MedicalUpdateRequest {
  id: Uuid;
  status: string;
  requestedAt: IsoInstant;
}

/** GET /students/{studentId}/profile. One response; the health and pickup parts go to parents only. */
export interface StudentProfile {
  fullName: string;
  studentNo: string;
  /** Server label: "EB9 B · Brevet class". */
  class: string;
  homeroom: string;
  /** null before the first published mark. */
  termAverage: number | null;
  attendanceRate: number;
  /** Server label: "Brevet · June 2027". null for classes without an official exam. */
  officialExam: string | null;
  email: string;
  phone: string | null;
  contacts: ProfileContact[];
  address: string | null;
  /** Parents only. */
  health: StudentHealth | null;
  /** Parents only. */
  emergencyContacts: ProfileContact[] | null;
  /** Parents only. */
  authorizedPickups: AuthorizedPickup[] | null;
  /** Parents only. */
  medicalUpdateRequest: MedicalUpdateRequest | null;
}
