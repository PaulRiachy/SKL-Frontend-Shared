// Number formatting (ARCHITECTURE §3): marks out of 20, mentions, USD, attendance letters.
// Screens show the values the API sends (CONVENTIONS "Data rules"); these helpers only format them.
import { isoLTR } from '../i18n/isoLTR';
import type { Language } from '../i18n/languages';

/**
 * Number locales. Arabic uses the English pattern (Latin digits, '.' decimal), as Lebanese
 * Arabic report cards and fee slips do; Intl's Arabic would give '15,5' or Arabic-Indic digits.
 */
const numberLocale: Record<Language, string> = { en: 'en-US', ar: 'en-US', fr: 'fr-FR' };

const numberFormats = new Map<string, Intl.NumberFormat>();
function numberFormat(lang: Language, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `${lang}|${JSON.stringify(options)}`;
  let nf = numberFormats.get(key);
  if (!nf) {
    nf = new Intl.NumberFormat(numberLocale[lang], options);
    numberFormats.set(key, nf);
  }
  return nf;
}

/** A plain number: '15.5' (en, ar) · '15,5' (fr). Up to 2 decimals. */
export function formatNumber(value: number, lang: Language, maxDecimals = 2): string {
  return numberFormat(lang, { maximumFractionDigits: maxDecimals }).format(value);
}

/** Averages always show one decimal, like the prototype's toFixed(1): '16.0' · '16,0' (C17). */
export function formatAverage(value: number, lang: Language): string {
  return numberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value);
}

/** Marks are out of 20 by default: '15.5/20' · '15,5/20'. Arabic wraps it in an LTR isolate. */
export function formatMark(score: number, lang: Language, max = 20): string {
  const text = `${formatNumber(score, lang)}/${formatNumber(max, lang)}`;
  return lang === 'ar' ? isoLTR(text) : text;
}

/** Mentions as the API sends them (lowerCamelCase enum, CONVENTIONS "Naming"). */
export const MENTIONS = ['excellent', 'veryGood', 'good', 'pass', 'belowPass'] as const;
export type Mention = (typeof MENTIONS)[number];

/**
 * The backend writes mentions as labels ("Very good", "Below pass", C41); older mocks and pushes use the enum.
 * Both map to the enum so screens can translate; a label we don't know gives null (the row shows no mention).
 */
export function parseMention(raw: string | null | undefined): Mention | null {
  if (!raw) {
    return null;
  }
  const key = raw.replace(/[\s_-]/g, '').toLowerCase();
  return MENTIONS.find(m => m.toLowerCase() === key) ?? null;
}

const MENTION_WIRE: Record<Mention, string> = { excellent: 'Excellent', veryGood: 'Very good', good: 'Good', pass: 'Pass', belowPass: 'Below pass' };

/** The label the backend sends for a mention (mocks only). */
export function mentionWire(mention: Mention | null): string | null {
  return mention ? MENTION_WIRE[mention] : null;
}

/** i18n key for a mention: t(mentionKey(m)). */
export function mentionKey(mention: Mention): `common.mention.${Mention}` {
  return `common.mention.${mention}`;
}

/**
 * The spec's mention table (≥16 Excellent, ≥14 Very good, ≥12 Good, ≥10 Pass, else Below pass).
 * For mock handlers and seeds ONLY: screens display the `mention` the API returns.
 */
export function mentionFor(average: number): Mention {
  if (average >= 16) {
    return 'excellent';
  }
  if (average >= 14) {
    return 'veryGood';
  }
  if (average >= 12) {
    return 'good';
  }
  if (average >= 10) {
    return 'pass';
  }
  return 'belowPass';
}

/**
 * USD amounts: '$1,770' · '1 770 $' (fr) · Arabic keeps '$1,770' in an LTR isolate.
 * Cents are shown only when the amount has them.
 */
export function formatUSD(amount: number, lang: Language): string {
  // Built by hand: Hermes (Android) ignores currencyDisplay 'narrowSymbol' and prints '$US' in French.
  const decimals = Number.isInteger(amount) ? 0 : 2;
  const digits = numberFormat(lang, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(
    Math.abs(amount),
  );
  const sign = amount < 0 ? '-' : '';
  if (lang === 'fr') {
    const NBSP = '\u00a0'; // keeps '1 770' and '$' on one line
    return `${sign}${digits}${NBSP}$`;
  }
  const text = `${sign}$${digits}`;
  return lang === 'ar' ? isoLTR(text) : text;
}

/** Attendance statuses (spec enum). */
export const ATTENDANCE_STATUSES = ['present', 'late', 'absent', 'excused'] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

/** i18n key for the one-letter code: en P/L/A/E · fr P/R/A/E · ar ح/م/غ/ب (prototype ATT_L). */
export function attendanceLetterKey(status: AttendanceStatus): `common.attendance.letter.${AttendanceStatus}` {
  return `common.attendance.letter.${status}`;
}

/** File sizes like the prototype: '520 KB', '2.4 MB' (decimal units, as the spec's sizeBytes examples). */
export function formatBytes(bytes: number, lang: Language): string {
  if (bytes >= 1_000_000) {
    return `${formatNumber(bytes / 1_000_000, lang, bytes >= 10_000_000 ? 0 : 1)} MB`;
  }
  return `${formatNumber(Math.max(1, Math.round(bytes / 1000)), lang, 0)} KB`;
}

/** Video lengths: '04:50', '41:12', '1:02:05'. Always LTR digits (wrap with isoLTR in Arabic text). */
export function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(sec).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
