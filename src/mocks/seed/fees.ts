// Fee items (student-app.html `sfees` @1683, parent-app.html `fees` @1439 + I18N, extracted in C21).
// The unpaid totals match STUDENT_STATS.feesSummary (guarded by seed.test.ts): Omar 1,770, Maya 1,160.
import type { Locale } from '../../api/types/common';
import type { FeeCategory, PaymentMethod, SavedCard } from '../../api/types/fees';

type Tr = Record<Locale, string>;

export interface SeedFee {
  feeId: string;
  studentId: string;
  category: FeeCategory;
  title: Tr;
  /** Not on the wire any more (C42): kept for the mock's own labels. */
  detail: Tr;
  amount: number;
  /** A part payment (the Finance Office records those): the rest is still due. */
  paidAmount: number;
  dueDate: string;
  /** `partial` and `overdue` are worked out by the handler (paid amount, due date). */
  status: 'unpaid' | 'paid';
  paidOn: string | null;
  receiptId: string | null;
  method: PaymentMethod | null;
}

const same = (s: string): Tr => ({ en: s, fr: s, ar: s });

const TUITION_2: Tr = {
  en: 'Tuition — 2nd instalment',
  fr: 'Frais de scolarité — 2e versement',
  ar: 'القسط المدرسي — الدفعة الثانية',
};
const TUITION_1: Tr = {
  en: 'Tuition — 1st instalment',
  fr: 'Frais de scolarité — 1er versement',
  ar: 'القسط المدرسي — الدفعة الأولى',
};
const BOOKS: Tr = { en: 'Books & uniform', fr: 'Livres et uniforme', ar: 'الكتب والزي المدرسي' };
const unpaid = { paidAmount: 0, status: 'unpaid' as const, paidOn: null, receiptId: null, method: null };

export const FEES: SeedFee[] = [
  { feeId: 'fee-0', studentId: 'stu-1041', category: 'tuition', title: TUITION_2, detail: same('2026–2027'), amount: 1450, dueDate: '2026-12-15', ...unpaid },
  {
    feeId: 'fee-1',
    studentId: 'stu-1041',
    category: 'other',
    title: { en: 'School bus — 1st term', fr: 'Bus scolaire — 1er trimestre', ar: 'الباص المدرسي — الفصل الأول' },
    detail: {
      en: 'Bus 7 · Achrafieh – Sassine – Badaro',
      fr: 'Bus 7 · Achrafieh – Sassine – Badaro',
      ar: 'الباص 7 · الأشرفية – ساسين – بدارو',
    },
    // Part paid at the Finance Office: 120 of 440, so the remaining 320 is what is due (C42).
    amount: 440,
    dueDate: '2026-11-30',
    ...unpaid,
    paidAmount: 120,
  },
  {
    feeId: 'fee-2',
    studentId: 'stu-1041',
    category: 'tuition',
    title: TUITION_1,
    detail: same('2026–2027'),
    amount: 1450,
    paidAmount: 1450,
    dueDate: '2026-10-15',
    status: 'paid',
    paidOn: '2026-10-05',
    receiptId: 'rcpt-1074',
    method: 'card',
  },
  {
    // Paid at the Finance Office: the receipt endpoint covers those payments too (spec #95).
    feeId: 'fee-3',
    studentId: 'stu-1041',
    category: 'books',
    title: BOOKS,
    detail: { en: 'EB9 book list', fr: 'Liste des livres EB9', ar: 'لائحة كتب EB9' },
    amount: 380,
    paidAmount: 380,
    dueDate: '2026-09-15',
    status: 'paid',
    paidOn: '2026-09-14',
    receiptId: 'rcpt-1111',
    method: 'cash',
  },
  { feeId: 'fee-4', studentId: 'stu-3188', category: 'tuition', title: TUITION_2, detail: same('2026–2027'), amount: 1100, dueDate: '2026-12-15', ...unpaid },
  {
    feeId: 'fee-5',
    studentId: 'stu-3188',
    category: 'activity',
    title: { en: 'Art & activities fee', fr: "Frais d'arts et d'activités", ar: 'رسم الفنون والنشاطات' },
    detail: { en: 'Annual', fr: 'Annuel', ar: 'سنوي' },
    amount: 60,
    // Past due on the mock clock (16 Nov): the overdue example.
    dueDate: '2026-11-10',
    ...unpaid,
  },
  {
    feeId: 'fee-6',
    studentId: 'stu-3188',
    category: 'tuition',
    title: TUITION_1,
    detail: same('2026–2027'),
    amount: 1100,
    paidAmount: 1100,
    dueDate: '2026-10-15',
    status: 'paid',
    paidOn: '2026-10-05',
    receiptId: 'rcpt-1222',
    method: 'bankTransfer',
  },
  {
    feeId: 'fee-7',
    studentId: 'stu-3188',
    category: 'books',
    title: BOOKS,
    detail: same('EB6'),
    amount: 290,
    paidAmount: 290,
    dueDate: '2026-09-15',
    status: 'paid',
    paidOn: '2026-09-14',
    receiptId: 'rcpt-1259',
    method: 'omt',
  },
];

/** Parent user → saved cards (spec #30 example). */
export const SAVED_CARDS: Record<string, SavedCard[]> = {
  'u-201': [{ savedCardId: 'card-4242', brand: 'visa', last4: '4242', expMonth: 8, expYear: 2028, cardholderName: 'Fadi Haddad', isDefault: true }],
};
