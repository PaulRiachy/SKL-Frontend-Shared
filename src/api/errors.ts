// ProblemDetails → AppError (API-LAYER §3, spec §3). One mapper for the http and mock transports.
import type { ProblemDetails } from './types/common';

/**
 * - `http`: the server answered with a non-2xx status (ProblemDetails when it can).
 * - `offline`: the request never reached the server (fetch TypeError).
 * - `timeout`: no answer within the request timeout.
 * - `validation`: refused on the phone before sending (e.g. a file over the upload limit).
 * - `unknown`: anything else (e.g. a 2xx with a body that isn't JSON).
 * A caller's own abort is NOT an AppError: the AbortError is re-thrown so TanStack treats it as a cancel.
 */
export type AppErrorKind = 'http' | 'offline' | 'timeout' | 'validation' | 'unknown';

export interface AppErrorInit {
  kind: AppErrorKind;
  status?: number;
  code?: string;
  title?: string;
  detail?: string;
  errors?: Record<string, string[]>;
  traceId?: string;
  cause?: unknown;
}

export class AppError extends Error {
  readonly kind: AppErrorKind;
  readonly status?: number;
  readonly code?: string;
  readonly title?: string;
  readonly detail?: string;
  readonly errors?: Record<string, string[]>;
  readonly traceId?: string;
  readonly cause?: unknown;
  /** Brand checked by `isAppError` (instanceof is unreliable across transpiled Error subclasses). */
  readonly isAppError = true;

  constructor(init: AppErrorInit) {
    super(init.title ?? init.code ?? `${init.kind}${init.status ? ` ${init.status}` : ''}`);
    Object.setPrototypeOf(this, AppError.prototype);
    this.name = 'AppError';
    this.kind = init.kind;
    this.status = init.status;
    this.code = init.code;
    this.title = init.title;
    this.detail = init.detail;
    this.errors = init.errors;
    this.traceId = init.traceId;
    this.cause = init.cause;
  }
}

export function isAppError(e: unknown): e is AppError {
  return typeof e === 'object' && e !== null && (e as { isAppError?: unknown }).isAppError === true;
}

/**
 * After a request that changes something: no answer, a server fault or anything unexpected, so it may or may not have
 * gone through. `offline` counts too: fetch fails the same way when the connection drops after sending.
 */
export function isOutcomeUnknown(e: unknown): boolean {
  return !isAppError(e) || (e.kind !== 'validation' && (e.kind !== 'http' || (e.status ?? 0) >= 500));
}

/** The session ended (refresh failed or a 401 after the retry). Mapped to `errors.UNAUTHORIZED`. */
export const SESSION_EXPIRED = 'SESSION_EXPIRED';

export function sessionExpiredError(cause?: unknown): AppError {
  return new AppError({ kind: 'http', status: 401, code: SESSION_EXPIRED, cause });
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function asStringRecord(v: unknown): Record<string, string[]> | undefined {
  if (!isRecord(v)) {
    return undefined;
  }
  const out: Record<string, string[]> = {};
  for (const [k, val] of Object.entries(v)) {
    out[k] = Array.isArray(val) ? val.map(String) : [String(val)];
  }
  return out;
}

function str(v: unknown): string | undefined {
  return typeof v === 'string' && v ? v : undefined;
}

/** Parses a non-2xx response. Works for ProblemDetails, plain JSON, HTML proxy pages and empty bodies. */
export function fromResponse(status: number, text: string, headers: Record<string, string> = {}): AppError {
  let problem: Partial<ProblemDetails> = {};
  if (text) {
    try {
      const parsed: unknown = JSON.parse(text);
      if (isRecord(parsed)) {
        problem = {
          title: str(parsed.title),
          detail: str(parsed.detail),
          code: str(parsed.code),
          traceId: str(parsed.traceId),
          errors: asStringRecord(parsed.errors),
        };
      }
    } catch {
      // Not JSON (e.g. an HTML 502 from a proxy): keep the status only.
    }
  }
  return new AppError({
    kind: 'http',
    status,
    code: problem.code,
    title: problem.title,
    detail: problem.detail,
    errors: problem.errors,
    traceId: problem.traceId ?? str(headers['x-trace-id']) ?? str(headers.traceparent),
  });
}

/**
 * Per-field messages of a refused form: the backend sends them as 400 `INVALID_FIELDS` (most modules) or as 422
 * (a few), both with `errors{ field: [message] }`. Undefined for any other error.
 */
export function fieldErrors(e: unknown): Record<string, string[]> | undefined {
  if (!isAppError(e) || e.kind !== 'http' || !e.errors) {
    return undefined;
  }
  return e.status === 400 || e.status === 422 ? e.errors : undefined;
}

/** Codes that have their own `errors.<CODE>` string in i18n/*.json (spec §3 + API-LAYER §3). */
export const KNOWN_ERROR_CODES = [
  'NOT_LINKED',
  'CLASS_NOT_ASSIGNED',
  'ATTENDANCE_FUTURE_PERIOD',
  'ATTENDANCE_NON_SCHOOL_DAY',
  'ATTENDANCE_ROSTER_MISMATCH',
  // Teacher exams, invigilation (C37, ADR-045: our codes)
  'NOT_DRAFT',
  'NOT_PUBLISHED',
  'NOT_MCQ',
  'EXAM_INCOMPLETE',
  'SWAP_PENDING',
  'SWAP_CLOSED',
  // Gradebook (C31, ADR-039: our codes)
  'ASSESSMENT_TITLE_EXISTS',
  'ASSESSMENT_WEIGHT_BUDGET_EXCEEDED',
  'MAX_BELOW_SCORE',
  'NOT_A_DRAFT',
  'SCORE_OUT_OF_RANGE',
  'SCORE_CONFLICT',
  'ASSESSMENT_NO_SCORES',
  'REPORT_CARD_LOCKED',
  // Report cards, teacher side (C32, ADR-040: our codes)
  'NOT_HOMEROOM',
  'REPORT_CARD_INCOMPLETE',
  'MARKS_NOT_PUBLISHED',
  'TERM_LOCKED',
  'ALREADY_SUBMITTED',
  'SLOT_TAKEN_OR_CLASH',
  'EXCUSE_ALREADY_REVIEWED',
  'FIELD_MANAGED_BY_SCHOOL',
  'FILE_TOO_LARGE',
  'FILE_TYPE_NOT_ALLOWED',
  // Homework, teacher side (C33, ADR-041: our codes)
  'NONE_PENDING',
  'HOMEWORK_HAS_SUBMISSIONS',
  'ASSESSMENT_ACTIVE_TERM_REQUIRED',
  // Agenda and lesson log, teacher side (C34, ADR-042: our codes)
  'NOTHING_TO_REMIND',
  'TOO_MANY_REMINDERS',
  'NOT_HOMEROOM',
  'LESSON_NOT_FINISHED',
  'NOTHING_HANDED_IN',
  // Auth (spec §6a, C08).
  'INVALID_CREDENTIALS',
  'ACCOUNT_LOCKED',
  'ACCOUNT_FORBIDDEN',
  'INVALID_CURRENT_PASSWORD',
  'PASSWORD_POLICY',
  'INVALID_RESET_TOKEN',
  // Messaging (spec §6f, C20; our codes, ADR-028).
  'NOT_A_TEACHER_OF_CLASS',
  'NOT_A_PARTICIPANT',
  'MESSAGE_TOO_LONG',
  // Parent signing (C25; our codes, ADR-033).
  'AGENDA_ALREADY_SIGNED',
  'NOTHING_TO_SIGN',
  'ALREADY_ACKNOWLEDGED',
  'NOTE_CLOSED',
  // Paying and permission slips (C26; our codes, ADR-034).
  'PAYMENT_DECLINED',
  'ALREADY_PAID',
  'ALREADY_ANSWERED',
  'PAST_DEADLINE',
  // Contract (C42, API-DRIFT §6)
  'CARD_ALREADY_SAVED',
  'UNSUPPORTED_CARD_BRAND',
  'PAYMENT_IN_PROGRESS',
  'IDEMPOTENCY_KEY_REUSED',
  'IDEMPOTENCY_KEY_REQUIRED',
  'SLIP_CANCELLED',
  'SLIP_CLOSED',
  // Parent–teacher meetings (C27; our codes, ADR-035).
  'BOOKING_CLOSED',
  'EVENT_STARTED',
  // Child profile (C28; our codes, ADR-036).
  'MEDICAL_REVIEW_OPEN',
  'PICKUP_DUPLICATE',
  // Backend contract (C40, API-DRIFT §6)
  'INVALID_SESSION',
  'DEVICE_FORBIDDEN',
  'REFRESH_RETRY_UNAVAILABLE',
  'HOMEWORK_NOT_OPEN',
  'STUDENT_NOT_ENROLLED',
  'EXAM_FORBIDDEN',
  'EXAM_INVALID',
  'EXAM_TERM_NOT_FOUND',
  'EXAM_CONFLICT',
  'EXCUSE_INELIGIBLE',
  'EXCUSE_FILE_INVALID',
  'RECEIPT_UNAVAILABLE',
  'DOCUMENT_NOT_READY',
  'ACADEMIC_CONFIGURATION_UNAVAILABLE',
  'INVALID_FIELDS',
  'NOT_AVAILABLE',
  'REPORT_CARD_ALREADY_ACKNOWLEDGED',
] as const;

/**
 * The i18n key for an error message (`errors.*`). Raw codes are never shown: unknown codes fall back
 * to a status-based message. 5xx screens also show `traceId` as the reference (blueprint C48).
 */
export function errorMessageKey(e: unknown): string {
  if (!isAppError(e)) {
    return 'errors.UNKNOWN';
  }
  switch (e.kind) {
    case 'offline':
      return 'errors.NETWORK';
    case 'timeout':
      return 'errors.TIMEOUT';
    case 'unknown':
      return 'errors.UNKNOWN';
  }
  if (e.code && (KNOWN_ERROR_CODES as readonly string[]).includes(e.code)) {
    return `errors.${e.code}`;
  }
  const status = e.status ?? 0;
  // POST /files answers 413 / 415 without a code (spec §6g).
  // Login answers 423 for a locked account (spec §6a), even without a code.
  if (status === 423) {
    return 'errors.ACCOUNT_LOCKED';
  }
  // Only a payment answers 402 (spec #94: declined or 3-D Secure failed).
  if (status === 402) {
    return 'errors.PAYMENT_DECLINED';
  }
  if (status === 413) {
    return 'errors.FILE_TOO_LARGE';
  }
  if (status === 415) {
    return 'errors.FILE_TYPE_NOT_ALLOWED';
  }
  // The local backend answers a bad upload with 400 and no code (checked live, C51): "File size exceeds the
  // 10 MB limit." / "Only JPG, PNG, PDF, and MP4 files are accepted." (title "Invalid file upload").
  if (status === 400 && e.detail) {
    if (/size exceeds/i.test(e.detail)) {
      return 'errors.FILE_TOO_LARGE';
    }
    if (/files are accepted/i.test(e.detail)) {
      return 'errors.FILE_TYPE_NOT_ALLOWED';
    }
  }
  if (e.kind === 'validation' || status === 400 || status === 422) {
    return 'errors.VALIDATION';
  }
  if (status === 401) {
    return 'errors.UNAUTHORIZED';
  }
  if (status === 403) {
    return 'errors.FORBIDDEN';
  }
  if (status === 404) {
    return 'errors.NOT_FOUND';
  }
  if (status === 429) {
    return 'errors.RATE_LIMITED';
  }
  if (status >= 500) {
    return 'errors.SERVER';
  }
  return 'errors.UNKNOWN';
}

/** Copy for ErrorState (blueprint C48): i18n keys for the title and body, plus the reference for 5xx. */
export interface ErrorStateCopy {
  titleKey: string;
  messageKey: string;
  /** ProblemDetails traceId, shown as the error reference (5xx only). */
  reference?: string;
  /** Which icon fits: no connection, no access, or a general fault. */
  kind: 'offline' | 'forbidden' | 'server' | 'generic';
}

/**
 * Blueprint C48 texts by error: offline → "Check your connection"; 403 / NOT_LINKED → "You don't have
 * access to this"; 5xx → "Something went wrong on our side". The title never shows a raw code.
 */
export function errorStateCopy(e: unknown): ErrorStateCopy {
  if (isAppError(e)) {
    if (e.kind === 'offline') {
      return { kind: 'offline', titleKey: 'states.error.offlineTitle', messageKey: 'errors.NETWORK' };
    }
    const status = e.status ?? 0;
    if (e.kind === 'http' && (status === 403 || e.code === 'NOT_LINKED')) {
      const coded = e.code && e.code !== 'FORBIDDEN' && (KNOWN_ERROR_CODES as readonly string[]).includes(e.code);
      return {
        kind: 'forbidden',
        titleKey: 'states.error.forbiddenTitle',
        messageKey: coded ? `errors.${e.code}` : 'states.error.forbiddenBody',
      };
    }
    if (e.kind === 'http' && status >= 500) {
      return { kind: 'server', titleKey: 'states.error.serverTitle', messageKey: 'errors.SERVER', reference: e.traceId };
    }
  }
  return { kind: 'generic', titleKey: 'errors.titleGeneric', messageKey: errorMessageKey(e) };
}

// ---- aborts -------------------------------------------------------------------------------------

/** Hermes may lack DOMException: an Error named AbortError is what fetch and TanStack check for. */
export function abortError(): Error {
  const e = new Error('Aborted');
  e.name = 'AbortError';
  return e;
}

export function isAbortError(e: unknown): boolean {
  return typeof e === 'object' && e !== null && (e as { name?: unknown }).name === 'AbortError';
}
