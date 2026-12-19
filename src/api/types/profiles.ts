// §6r Student profile (docs/reference/spec-profiles.md #103, spec-screens.md #33 #40).
// The parent-only actions: #104 medical update request, #105/#106 authorised pickups (C28, ADR-036).
import type { IsoDate } from './common';

/** `contacts[]` and `emergencyContacts[]`: `fullName`, relationship and phone (C42; was `name`). */
export interface ProfileContact {
  fullName: string;
  /** Server label: "Father". */
  relationship: string;
  /** E.164. */
  phone: string;
}

export interface StudentHealth {
  /** null when the school has not recorded it (the local backend sends null). */
  dateOfBirth: IsoDate | null;
  bloodType?: string | null;
  allergies: string[] | null;
  medicalNotes?: string | null;
}

export interface AuthorizedPickup {
  pickupId: string;
  fullName: string;
  relationship: string;
  phone: string;
}

/** Our assumption (ADR-036): `submitted` until the nurse picks it up in the CMS; closed requests are not returned. */
export type MedicalUpdateStatus = 'submitted' | 'inReview';

/** An open request waiting for the nurse (#104). The backend sends no date (C42). */
export interface MedicalUpdateRequest {
  requestId: string;
  status: MedicalUpdateStatus;
}

/** POST /students/{studentId}/medical-update-requests (#104). 409 MEDICAL_REVIEW_OPEN when one is open. */
export interface RequestMedicalUpdate {
  requestType: 'profileReview';
}

/** 201 body of #104: {"requestId": "med-001", "status": "submitted"}. */
export interface MedicalUpdateCreated {
  requestId: string;
  status: MedicalUpdateStatus;
}

/** POST /students/{studentId}/authorized-pickups (#105). 400 field errors, 409 PICKUP_DUPLICATE. */
export interface AddPickupRequest {
  fullName: string;
  /** Free text the parent types: "Aunt". */
  relationship: string;
  /** E.164. */
  phone: string;
}

/** 201 body of #105: {"pickupId": "pk-3", "fullName": "Joanna Haddad"}. */
export interface PickupCreated {
  pickupId: string;
  fullName: string;
}

/** The longest name or relationship the app sends (ours, ADR-036). */
export const PICKUP_TEXT_MAX = 80;

/** GET /students/{studentId}/profile. One response; the health and pickup parts go to parents only. */
export interface StudentProfile {
  fullName: string;
  studentNo: string;
  /** Server label: "EB9 B · Brevet class". */
  class: string;
  homeroom: string;
  /** null before the first published mark. */
  termAverage?: number | null;
  /** Left out before the first school day. */
  attendanceRate?: number | null;
  /** Server label: "Brevet · June 2027". null for classes without an official exam. */
  officialExam?: string | null;
  email: string;
  phone?: string | null;
  /** Sent as null (or left out) when the school has none on file. */
  contacts?: ProfileContact[] | null;
  address?: string | null;
  /** Parents only. */
  health?: StudentHealth | null;
  /** Parents only. */
  emergencyContacts?: ProfileContact[] | null;
  /** Parents only. */
  authorizedPickups?: AuthorizedPickup[] | null;
  /** Parents only. */
  medicalUpdateRequest?: MedicalUpdateRequest | null;
}
