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
  /** Teachers only (omitted for students and parents). */
  supportCategories: SupportCategory[] | null;
}
