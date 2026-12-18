// §6h Help and support (docs/reference/spec-help.md, spec-screens.md #37 #38).
// Localised by Accept-Language.

export interface HelpSchool {
  name: string;
  location: string;
  /** The table says officeHours[]; the #37 example sends one string. We follow the table. */
  officeHours: string[];
  phone: string;
  email: string;
}

export interface HelpFaq {
  id: string;
  question: string;
  answer: string;
  sortOrder: number;
}

export type SupportCategory = 'account' | 'technical' | 'other';

export interface HelpContent {
  school: HelpSchool;
  faqs: HelpFaq[];
  /** Teachers only (null for students and parents). */
  supportCategories?: SupportCategory[] | null;
}

// #112 (C37): a teacher's support request. 429 when sent too often.
export const SUPPORT_SUBJECT_MAX = 120;
export const SUPPORT_TEXT_MAX = 2000;

export interface SupportRequestBody {
  category: SupportCategory;
  subject: string;
  text: string;
}

export interface SupportRequestResponse {
  id: string;
  status: 'open';
}
