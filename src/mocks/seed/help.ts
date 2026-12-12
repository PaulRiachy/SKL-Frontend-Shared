// Help & support (parent-app.html `help` @2859 and its I18N entries @983–991, extracted in C07).
import type { Locale } from '../../api/types/common';
import type { HelpContent, HelpFaq } from '../../api/types/help';

type Tr = Record<Locale, string>;

const SCHOOL: Record<'name' | 'location' | 'officeHours', Tr> = {
  name: { en: 'Al-Arz School', fr: 'École Al-Arz', ar: 'مدرسة الأرز' },
  location: { en: 'Achrafieh, Beirut', fr: 'Achrafieh, Beyrouth', ar: 'الأشرفية، بيروت' },
  officeHours: { en: 'Mon–Fri 07:30–14:30', fr: 'Lun–ven 07:30–14:30', ar: 'الاثنين–الجمعة 07:30–14:30' },
};

const FAQS: { id: string; q: Tr; a: Tr }[] = [
  {
    id: 'pay-fees',
    q: {
      en: 'How do I pay tuition and bus fees?',
      fr: 'Comment payer la scolarité et le bus ?',
      ar: 'كيف أدفع القسط المدرسي ورسوم الباص؟',
    },
    a: {
      en: 'A parent opens Fees & payments in the Parent app and pays by card — or pays at the Finance Office (Mon–Fri 07:30–14:00). Amounts are in USD and every payment gets a receipt.',
      fr: 'Un parent ouvre Frais et paiements dans l’app Parent et paie par carte — ou règle au service financier (lun–ven 07:30–14:00). Les montants sont en USD et chaque paiement donne lieu à un reçu.',
      ar: 'يفتح أحد الوالدين الأقساط والمدفوعات في تطبيق الأهل ويدفع بالبطاقة — أو يدفع في المكتب المالي (الاثنين–الجمعة 07:30–14:00). المبالغ بالدولار الأميركي ويُعطى إيصال عن كل دفعة.',
    },
  },
  {
    id: 'report-absence',
    q: {
      en: 'How do I report an absence or late arrival?',
      fr: 'Comment signaler une absence ou un retard ?',
      ar: 'كيف أبلغ عن غياب أو تأخّر؟',
    },
    a: {
      en: 'A parent calls the school before 08:00, or opens Attendance in the Parent app and taps “Add reason”. Absences of more than two days need a medical report handed to the school nurse.',
      fr: "Un parent appelle l'école avant 08:00, ou ouvre Présences dans l'app Parent et appuie sur « Ajouter un motif ». Les absences de plus de deux jours nécessitent un certificat médical remis à l'infirmière.",
      ar: 'يتصل أحد الوالدين بالمدرسة قبل الساعة 08:00، أو يفتح الحضور في تطبيق الأهل ويضغط على «إضافة سبب». يحتاج الغياب لأكثر من يومين إلى تقرير طبي يُسلَّم إلى ممرضة المدرسة.',
    },
  },
  {
    id: 'brevet-registration',
    q: {
      en: 'When and how is Brevet registration done?',
      fr: "Quand et comment se fait l'inscription au Brevet ?",
      ar: 'متى وكيف يتم التسجيل في الشهادة المتوسطة (البريفيه)؟',
    },
    a: {
      en: 'The school registers all EB9 students for the official Brevet exams with the Ministry of Education (MEHE). The Registrar will ask for an individual civil registry extract (إخراج قيد) and two passport photos — the deadline is announced in School news.',
      fr: "L'école inscrit tous les élèves d'EB9 aux examens officiels du Brevet auprès du ministère de l'Éducation (MEHE). Le secrétariat demandera un extrait d'état civil individuel (إخراج قيد) et deux photos d'identité — la date limite est annoncée dans les actualités de l'école.",
      ar: 'تسجّل المدرسة جميع طلاب EB9 في الامتحانات الرسمية للشهادة المتوسطة (البريفيه) لدى وزارة التربية والتعليم العالي. سيطلب قلم المدرسة إخراج قيد فردي وصورتين شمسيتين — ويُعلَن الموعد النهائي في أخبار المدرسة.',
    },
  },
  {
    id: 'cant-log-in',
    q: {
      en: "I can't log in to the app",
      fr: "Je n'arrive pas à me connecter",
      ar: 'لا أستطيع تسجيل الدخول إلى التطبيق',
    },
    a: {
      en: "Use the email address you gave the school at registration and tap “Forgot?” on the sign-in screen. If it still doesn't work, contact the IT office at it@alarz.edu.lb.",
      fr: "Utilisez l'adresse e-mail donnée à l'école lors de l'inscription et appuyez sur « Oublié ? » sur l'écran de connexion. Si le problème persiste, contactez le service informatique à it@alarz.edu.lb.",
      ar: 'استخدم البريد الإلكتروني الذي أعطيته للمدرسة عند التسجيل واضغط على «نسيت كلمة المرور؟» في شاشة تسجيل الدخول. إذا استمرت المشكلة، تواصل مع قسم المعلوماتية على it@alarz.edu.lb.',
    },
  },
];

/** supportCategories null: the handler fills them in for teachers. */
export function helpContent(locale: Locale): HelpContent {
  const faqs: HelpFaq[] = FAQS.map((f, i) => ({ id: f.id, question: f.q[locale], answer: f.a[locale], sortOrder: i + 1 }));
  return {
    school: {
      name: SCHOOL.name[locale],
      location: SCHOOL.location[locale],
      officeHours: [SCHOOL.officeHours[locale]],
      phone: '+9611200450',
      email: 'info@alarz.edu.lb',
    },
    faqs,
    supportCategories: null,
  };
}
