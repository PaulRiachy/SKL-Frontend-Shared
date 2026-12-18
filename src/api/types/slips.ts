// §6q Permission slips (docs/reference/spec-parent-services.md #96 #97, spec-screens.md #42 #43). Parents only.
import type { IsoDate, IsoInstant, Uuid } from './common';
import type { FeeStatus } from './fees';

export type SlipStatus = 'pending' | 'signed' | 'declined';
export type SlipDecision = Exclude<SlipStatus, 'pending'>;

export interface PermissionSlip {
  slipId: Uuid;
  /** Server labels: title, when ("Wed 9 Dec · 08:30–13:30") and details. */
  title: string;
  eventWindow: string;
  details: string;
  /** USD. null = free. */
  fee?: number | null;
  /** The last day to answer (422 afterwards). */
  deadline: IsoDate;
  status: SlipStatus;
  /** True once the deadline has passed: the slip can't be answered any more (PAST_DEADLINE). */
  isPastDeadline?: boolean;
  /** Answered slips. Assumed to be filled in for declined ones too. */
  signedAt?: IsoInstant | null;
  signedBy?: string | null;
  /** The fee item a signed paid slip created (#92). */
  feeId?: Uuid | null;
}

export interface StudentSlips {
  /** Slips still waiting for an answer. */
  pendingCount: number;
  items: PermissionSlip[];
}

/** #97. Declining sends the decision alone. The spec has no signature image here (ADR-034). */
export type SlipResponseRequest =
  | { decision: 'signed'; signerName: string; confirmedConsent: true; emergencyPhone?: string; parentNote?: string }
  | { decision: 'declined' };

export interface CreatedFee {
  feeId: Uuid;
  title?: string | null;
  amountUsd: number;
  dueDate: IsoDate;
  status: FeeStatus;
}

export interface SlipResponseResult {
  status: SlipDecision;
  signedAt?: IsoInstant | null;
  signedBy?: string | null;
  /** Omitted for a free or declined slip. */
  createdFee?: CreatedFee | null;
}

export interface SlipResponseQuery {
  studentId: Uuid;
}
