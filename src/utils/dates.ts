// Dates (ARCHITECTURE §9, CONVENTIONS "Data rules").
// - Instants arrive as UTC ISO strings ending in Z and are shown in Asia/Beirut.
// - School dates ('YYYY-MM-DD') and bell times ('HH:mm') are Beirut-local already: shown as they are.
// - Arabic uses the Levantine month names (كانون الثاني … كانون الأول) and Latin digits.
import type { Locale } from 'date-fns';
import { ar, enUS, fr } from 'date-fns/locale';
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';
import { isoLTR } from '../i18n/isoLTR';
import type { Language } from '../i18n/languages';

export const SCHOOL_TZ = 'Asia/Beirut';

/** 'YYYY-MM-DD', a date in the school calendar (DateOnly in the spec). */
export type SchoolDate = string;
/** A UTC ISO instant ('2026-11-16T07:41:00Z'), a school date, or a Date. */
export type DateInput = Date | string;

export const LEVANTINE_MONTHS = [
  'كانون الثاني',
  'شباط',
  'آذار',
  'نيسان',
  'أيار',
  'حزيران',
  'تموز',
  'آب',
  'أيلول',
  'تشرين الأول',
  'تشرين الثاني',
  'كانون الأول',
] as const;

/** date-fns Arabic with Levantine months (the default `ar` uses يناير, فبراير …). */
export const arLevant: Locale = {
  ...ar,
  code: 'ar-LB',
  localize: {
    ...ar.localize,
    month: month => LEVANTINE_MONTHS[month],
  },
};

const locales: Record<Language, Locale> = { en: enUS, ar: arLevant, fr };

const SCHOOL_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const BELL_TIME_RE = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

export function isSchoolDate(value: unknown): value is SchoolDate {
  return typeof value === 'string' && SCHOOL_DATE_RE.test(value);
}

/** Converts any input to an instant. A school date becomes noon in Beirut (safe from DST edges). */
export function toInstant(input: DateInput): Date {
  if (input instanceof Date) {
    return input;
  }
  if (isSchoolDate(input)) {
    return fromZonedTime(`${input}T12:00:00`, SCHOOL_TZ);
  }
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) {
    throw new RangeError(`Invalid date: ${input}`);
  }
  return d;
}

/** The instant of a Beirut wall-clock time: `beirutInstant('2026-11-20', '14:30')`. */
export function beirutInstant(day: SchoolDate, time: string): Date {
  return fromZonedTime(`${day}T${time.slice(0, 5)}:00`, SCHOOL_TZ);
}

/** The Beirut calendar day of an input, as 'YYYY-MM-DD'. School dates pass through unchanged. */
export function beirutDay(input: DateInput): SchoolDate {
  return isSchoolDate(input) ? input : formatInTimeZone(toInstant(input), SCHOOL_TZ, 'yyyy-MM-dd');
}

export type DayStyle = 'short' | 'medium' | 'long' | 'dayMonth' | 'dayMonthYear' | 'weekday' | 'weekdayShort' | 'weekdayMonth' | 'monthYear';

const dayPatterns: Record<DayStyle, string> = {
  short: 'd MMM', // 16 Nov
  medium: 'EEE d MMM', // Mon 16 Nov
  long: 'EEEE d MMMM yyyy', // Monday 16 November 2026
  dayMonth: 'd MMMM', // 16 November
  dayMonthYear: 'd MMMM yyyy', // 14 March 2012 (a date of birth)
  weekday: 'EEEE', // Monday
  weekdayShort: 'EEE', // Mon
  weekdayMonth: 'EEE MMM', // Wed Nov
  monthYear: 'MMMM yyyy', // November 2026
};

/** Arabic has no month abbreviations: short styles use the full Levantine name. */
const arabicPatterns: Partial<Record<DayStyle, string>> = {
  short: 'd MMMM',
  medium: 'EEEE d MMMM',
  weekdayShort: 'EEEE',
  weekdayMonth: 'EEEE',
};

/** Formats a day in Beirut: 'Mon 16 Nov' · 'lun. 16 nov.' · 'الاثنين 16 تشرين الثاني'. */
export function formatDay(input: DateInput, lang: Language, style: DayStyle = 'medium'): string {
  const pattern = (lang === 'ar' && arabicPatterns[style]) || dayPatterns[style];
  return formatInTimeZone(toInstant(input), SCHOOL_TZ, pattern, { locale: locales[lang] });
}

/**
 * 24-hour 'HH:mm'. Instants are converted to Beirut; bell times ('08:05' or '08:05:00') are
 * shown as they are. Wrap with isoLTR() when it sits inside Arabic text.
 */
export function formatTime(input: DateInput): string {
  if (typeof input === 'string' && BELL_TIME_RE.test(input)) {
    return input.slice(0, 5);
  }
  return formatInTimeZone(toInstant(input), SCHOOL_TZ, 'HH:mm');
}

/**
 * '08:05 – 08:55'. Arabic gets an LTR isolate: inside RTL text the bidi algorithm would
 * otherwise show the range backwards ('08:55 – 08:05').
 */
export function formatTimeRange(start: DateInput, end: DateInput, lang: Language): string {
  const text = `${formatTime(start)} – ${formatTime(end)}`;
  return lang === 'ar' ? isoLTR(text) : text;
}

/** Adds whole days to a school date (calendar arithmetic, no time zone involved). */
export function addSchoolDays(date: SchoolDate, days: number): SchoolDate {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Whole days from one school date to another (both 'YYYY-MM-DD'; no time zone involved). Home's next
 *  exam and the exam countdown (#19). */
export function daysBetween(from: SchoolDate, to: SchoolDate): number {
  const ms = (d: string) => {
    const [y, m, day] = d.split('-').map(Number);
    return Date.UTC(y, m - 1, day);
  };
  return Math.round((ms(to) - ms(from)) / 86_400_000);
}

/** 0 = Monday … 6 = Sunday. */
export function weekdayIndex(date: SchoolDate): number {
  const [y, m, d] = date.split('-').map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

/** True when the input falls on the same Beirut day as `now`. */
export function isToday(input: DateInput, now: Date): boolean {
  return beirutDay(input) === beirutDay(now);
}

export type RelativeDay = 'yesterday' | 'today' | 'tomorrow';

/** 'today' / 'yesterday' / 'tomorrow' (keys under common.*), or undefined for other days. */
export function relativeDay(input: DateInput, now: Date): RelativeDay | undefined {
  const day = beirutDay(input);
  const today = beirutDay(now);
  if (day === today) {
    return 'today';
  }
  if (day === addSchoolDays(today, -1)) {
    return 'yesterday';
  }
  if (day === addSchoolDays(today, 1)) {
    return 'tomorrow';
  }
  return undefined;
}

export interface Week {
  /** Monday. */
  start: SchoolDate;
  /** Sunday. */
  end: SchoolDate;
  /** Monday … Sunday. */
  days: SchoolDate[];
}

/** The Monday-to-Sunday week (Beirut) that contains the input. */
export function weekOf(input: DateInput): Week {
  const day = beirutDay(input);
  const start = addSchoolDays(day, -weekdayIndex(day));
  const days = Array.from({ length: 7 }, (_, i) => addSchoolDays(start, i));
  return { start, end: days[6], days };
}

export type Ago =
  | { unit: 'justNow' }
  | { unit: 'minutes' | 'hours'; count: number }
  | { unit: 'yesterday' }
  | { unit: 'date'; date: SchoolDate };

/**
 * How long ago an instant was, for feeds ("20 min ago", "3 h ago", "Yesterday", else the day).
 * Under a minute → justNow; same Beirut day → minutes/hours; the day before → yesterday. Future
 * instants (clock skew) count as justNow. Words live under `common.ago.*`.
 */
export function agoOf(input: DateInput, now: Date): Ago {
  const at = toInstant(input);
  const minutes = Math.floor((now.getTime() - at.getTime()) / 60_000);
  if (minutes < 1) {
    return { unit: 'justNow' };
  }
  if (beirutDay(at) === beirutDay(now)) {
    return minutes < 60 ? { unit: 'minutes', count: minutes } : { unit: 'hours', count: Math.floor(minutes / 60) };
  }
  if (relativeDay(at, now) === 'yesterday') {
    return { unit: 'yesterday' };
  }
  return { unit: 'date', date: beirutDay(at) };
}
