// Permission slips (parent-app.html `slips` @1617, extracted in C26). Omar has two to answer (spec #96 example),
// Maya one, plus one signed in October.
import type { Locale } from '../../api/types/common';
import type { SlipStatus } from '../../api/types/slips';

type Tr = Record<Locale, string>;

export interface SeedSlip {
  slipId: string;
  studentId: string;
  title: Tr;
  eventWindow: Tr;
  details: Tr;
  fee: number | null;
  /** Title of the fee item a signed slip creates. */
  feeTitle: Tr | null;
  deadline: string;
  status: SlipStatus;
  signedAt: string | null;
  signedBy: string | null;
  feeId: string | null;
}

const pending = { status: 'pending' as const, signedAt: null, signedBy: null, feeId: null };

const MEDIA = {
  title: {
    en: 'Photo & media consent 2026–2027',
    fr: 'Autorisation photos et médias 2026–2027',
    ar: 'الموافقة على الصور والنشر 2026–2027',
  },
  eventWindow: { en: 'Whole school year', fr: 'Toute l’année scolaire', ar: 'طوال السنة الدراسية' },
  details: {
    en: 'Allow the school to publish photos and videos of your child from school events on the Al-Arz website and social media pages.',
    fr: 'Autoriser l’école à publier des photos et vidéos de votre enfant prises lors des événements scolaires sur le site d’Al-Arz et ses réseaux sociaux.',
    ar: 'السماح للمدرسة بنشر صور وفيديوهات لولدكم من نشاطات المدرسة على موقع الأرز وصفحاته على مواقع التواصل.',
  },
  fee: null,
  feeTitle: null,
  deadline: '2026-11-30',
};

export const SLIPS: SeedSlip[] = [
  {
    slipId: 'slip-s1',
    studentId: 'stu-1041',
    title: {
      en: 'EB9 field trip — National Museum of Beirut',
      fr: 'Sortie EB9 — Musée national de Beyrouth',
      ar: 'رحلة EB9 — المتحف الوطني في بيروت',
    },
    eventWindow: { en: 'Wed 9 Dec · 08:30–13:30', fr: 'Mer. 9 déc. · 08:30–13:30', ar: 'الأربعاء 9 كانون الأول · 08:30–13:30' },
    details: {
      en: "Guided visit of the museum's archaeology collection with Ms. Salameh. Departure by school bus at 08:30, back at school by 13:30. Bring a packed lunch and water.",
      fr: 'Visite guidée de la collection d’archéologie du musée avec Mme Salameh. Départ en bus scolaire à 08:30, retour à l’école à 13:30. Prévoir un pique-nique et de l’eau.',
      ar: 'زيارة مع دليل لمجموعة الآثار في المتحف برفقة السيدة سلامة. الانطلاق بباص المدرسة عند 08:30 والعودة إلى المدرسة عند 13:30. يُرجى إحضار غداء وماء.',
    },
    fee: 15,
    feeTitle: { en: 'National Museum of Beirut', fr: 'Musée national de Beyrouth', ar: 'المتحف الوطني في بيروت' },
    deadline: '2026-12-04',
    ...pending,
  },
  { slipId: 'slip-s2', studentId: 'stu-1041', ...MEDIA, ...pending },
  {
    slipId: 'slip-s3',
    studentId: 'stu-3188',
    title: { en: 'EB6 visit — Jeita Grotto', fr: 'Visite EB6 — Grotte de Jeita', ar: 'زيارة EB6 — مغارة جعيتا' },
    eventWindow: { en: 'Thu 10 Dec · 08:30–14:00', fr: 'Jeu. 10 déc. · 08:30–14:00', ar: 'الخميس 10 كانون الأول · 08:30–14:00' },
    details: {
      en: 'Visit of the upper and lower grottos with Ms. Abi Nader, as part of the sciences unit on water and rocks. Warm jacket and comfortable shoes recommended.',
      fr: 'Visite des grottes supérieure et inférieure avec Mme Abi Nader, dans le cadre de l’unité de sciences sur l’eau et les roches. Veste chaude et chaussures confortables conseillées.',
      ar: 'زيارة المغارتين العليا والسفلى برفقة السيدة أبي نادر، ضمن وحدة العلوم عن المياه والصخور. يُنصح بسترة دافئة وحذاء مريح.',
    },
    fee: 20,
    feeTitle: { en: 'Jeita Grotto', fr: 'Grotte de Jeita', ar: 'مغارة جعيتا' },
    deadline: '2026-12-04',
    ...pending,
  },
  {
    slipId: 'slip-s4',
    studentId: 'stu-3188',
    ...MEDIA,
    status: 'signed',
    signedAt: '2026-10-12T16:20:00Z',
    signedBy: 'Fadi Haddad',
    feeId: null,
  },
];
