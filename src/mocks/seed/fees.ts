// Fee items (student-app.html `sfees` @1683, parent-app.html `fees` @1439 + I18N, extracted in C21).
// The unpaid totals match STUDENT_STATS.feesSummary (guarded by seed.test.ts): Omar 1,770, Maya 1,160.
import type { Locale } from '../../api/types/common';
import type { FeeCategory, FeeStatus, PaymentMethod, SavedCard } from '../../api/types/fees';

type Tr = Record<Locale, string>;

export interface SeedFee {
  feeId: string;
  studentId: string;
  category: FeeCategory;
  title: Tr;
  detail: Tr;
  amount: number;
  dueDate: string;
  status: FeeStatus;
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
const unpaid = { status: 'unpaid' as const, paidOn: null, receiptId: null, method: null };

export const FEES: SeedFee[] = [
  { feeId: 'fee-0', studentId: 'stu-1041', category: 'tuition', title: TUITION_2, detail: same('2026–2027'), amount: 1450, dueDate: '2026-12-15', ...unpaid },
  {
    feeId: 'fee-1',
    studentId: 'stu-1041',
    category: 'bus',
    title: { en: 'School bus — 1st term', fr: 'Bus scolaire — 1er trimestre', ar: 'الباص المدرسي — الفصل الأول' },
    detail: {
      en: 'Bus 7 · Achrafieh – Sassine – Badaro',
      fr: 'Bus 7 · Achrafieh – Sassine – Badaro',
      ar: 'الباص 7 · الأشرفية – ساسين – بدارو',
    },
    amount: 320,
    dueDate: '2026-11-30',
    ...unpaid,
  },
  {
    feeId: 'fee-2',
    studentId: 'stu-1041',
    category: 'tuition',
    title: TUITION_1,
    detail: same('2026–2027'),
    amount: 1450,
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
    category: 'activities',
    title: { en: 'Art & activities fee', fr: "Frais d'arts et d'activités", ar: 'رسم الفنون والنشاطات' },
    detail: { en: 'Annual', fr: 'Annuel', ar: 'سنوي' },
    amount: 60,
    dueDate: '2026-11-30',
    ...unpaid,
  },
  {
    feeId: 'fee-6',
    studentId: 'stu-3188',
    category: 'tuition',
    title: TUITION_1,
    detail: same('2026–2027'),
    amount: 1100,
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
    dueDate: '2026-09-15',
    status: 'paid',
    paidOn: '2026-09-14',
    receiptId: 'rcpt-1259',
    method: 'omt',
  },
];

/** Parent user → saved cards (spec #30 example). */
export const SAVED_CARDS: Record<string, SavedCard[]> = {
  'u-201': [{ savedCardId: 'card-4242', brand: 'visa', last4: '4242', expiryMonth: 8, expiryYear: 2028, isDefault: true }],
};
