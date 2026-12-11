// CMS navigation per role: drawer groups and quick-access tiles, copied from the prototype drawers
// (al-arz-school/*-app.html, extracted in C07) with the blueprint unification (blueprint-foundations
// "Drawer"): group labels for every role; teacher "Inbox & announcements" → Messages + School news, plus
// Notifications. Keys are route keys the apps map; icons are lucide names.
import type { Role } from '../../theme/roleThemes';
import type { BadgeKey, CmsNavItem, QuickAccessConfig, SidebarGroup } from '../../api/types/config';
import type { Locale } from '../../api/types/common';

export const CMS_VERSION = 42;

/** Accent per role (blueprint tokens; the server sends it as data). */
export const ROLE_ACCENT: Record<Role, string> = {
  student: '#0F9D8F',
  parent: '#E8663D',
  teacher: '#5B4BDB',
};

type Tr = [en: string, fr: string, ar: string];

/** Labels in [en, fr, ar]. */
const L: Record<string, Tr> = {
  home: ['Home', 'Accueil', 'الرئيسية'],
  agenda: ['Agenda', 'Agenda', 'المفكرة'],
  materials: ['Class materials', 'Supports de cours', 'مواد الصف'],
  timetable: ['Timetable', 'Emploi du temps', 'الجدول الأسبوعي'],
  homework: ['Homework', 'Devoirs', 'الفروض'],
  examTimetable: ['Exam timetable', 'Calendrier des examens', 'جدول الامتحانات'],
  grades: ['Grades', 'Notes', 'العلامات'],
  reportCards: ['Report cards', 'Bulletins', 'الشهادات المدرسية'],
  conduct: ['Conduct notes', 'Notes de conduite', 'ملاحظات السلوك'],
  attendance: ['Attendance', 'Présences', 'الحضور'],
  library: ['Library', 'Bibliothèque', 'المكتبة'],
  calendar: ['Calendar', 'Calendrier', 'التقويم'],
  messages: ['Messages', 'Messages', 'الرسائل'],
  notifications: ['Notifications', 'Notifications', 'الإشعارات'],
  news: ['School news', "Actualités de l'école", 'أخبار المدرسة'],
  fees: ['Fees', 'Frais', 'الأقساط'],
  feesPayments: ['Fees & payments', 'Frais et paiements', 'الأقساط والمدفوعات'],
  settings: ['Settings', 'Paramètres', 'الإعدادات'],
  help: ['Help & support', 'Aide et assistance', 'المساعدة والدعم'],
  meetings: ['Parent–teacher meetings', 'Réunions parents–professeurs', 'لقاءات الأهل والمعلمين'],
  slips: ['Permission slips', "Autorisations de sortie", 'أذونات الرحلات'],
  documents: ['Document requests', 'Demandes de documents', 'طلبات المستندات'],
  profile: ['My profile', 'Mon profil', 'ملفي الشخصي'],
  children: ['My children', 'Mes enfants', 'أولادي'],
  childProfile: ['Child profile', "Profil de l'enfant", 'ملف الولد'],
  classes: ['My classes', 'Mes classes', 'صفوفي'],
  gradebook: ['Gradebook', 'Carnet de notes', 'سجل العلامات'],
  homeworkReview: ['Homework review', 'Correction des devoirs', 'مراجعة الفروض'],
  lessonLog: ['Lesson log', 'Cahier de textes', 'سجل الدروس'],
  exams: ['Exams', 'Examens', 'الامتحانات'],
  reports: ['Reports', 'Rapports', 'التقارير'],
  announce: ['Announce', 'Annoncer', 'إعلان'],
  // Short tile labels
  qExams: ['Exams', 'Examens', 'الامتحانات'],
  qReportCard: ['Report card', 'Bulletin', 'الشهادة'],
  qConduct: ['Conduct', 'Conduite', 'السلوك'],
  qAlerts: ['Alerts', 'Alertes', 'التنبيهات'],
  qChildren: ['Children', 'Enfants', 'الأولاد'],
  qMeetings: ['Meetings', 'Réunions', 'اللقاءات'],
  qSlips: ['Slips', 'Autorisations', 'الأذونات'],
  qDocuments: ['Documents', 'Documents', 'المستندات'],
  qClasses: ['Classes', 'Classes', 'الصفوف'],
  qHomework: ['Homework', 'Devoirs', 'الفروض'],
  qExamDates: ['Exam dates', "Dates d'examens", 'مواعيد الامتحانات'],
  qInbox: ['Inbox', 'Boîte de réception', 'البريد الوارد'],
  // Group headings
  gAcademics: ['Academics', 'Scolarité', 'الدراسة'],
  gTeaching: ['Teaching', 'Enseignement', 'التدريس'],
  gCommunication: ['Communication', 'Communication', 'التواصل'],
  gSchoolLife: ['School life', 'Vie scolaire', 'الحياة المدرسية'],
  gAccount: ['Account', 'Compte', 'الحساب'],
};

const LOCALE_INDEX: Record<Locale, number> = { en: 0, fr: 1, ar: 2 };

export function cmsLabel(labelKey: string, locale: Locale): string {
  return L[labelKey]?.[LOCALE_INDEX[locale]] ?? labelKey;
}

/** [key, icon, labelKey, badgeKey?]; sortOrder comes from the position. */
type Row = [key: string, icon: string, labelKey: string, badgeKey?: BadgeKey];
interface GroupDef {
  key: string;
  labelKey?: string;
  rows: Row[];
}

const SIDEBAR: Record<Role, GroupDef[]> = {
  student: [
    { key: 'main', rows: [['home', 'house', 'home']] },
    {
      key: 'academics',
      labelKey: 'gAcademics',
      rows: [
        ['agenda', 'notebook-tabs', 'agenda', 'agenda'],
        ['materials', 'book-open', 'materials'],
        ['timetable', 'calendar-days', 'timetable'],
        ['homework', 'book', 'homework'],
        ['examTimetable', 'clipboard-list', 'examTimetable'],
        ['grades', 'chart-column', 'grades'],
        ['reportCards', 'file-text', 'reportCards'],
        ['conduct', 'star', 'conduct'],
        ['attendance', 'circle-check', 'attendance'],
      ],
    },
    {
      key: 'communication',
      labelKey: 'gCommunication',
      rows: [
        ['messages', 'message-circle', 'messages', 'messages'],
        ['notifications', 'bell', 'notifications', 'notifications'],
        ['news', 'newspaper', 'news'],
      ],
    },
    {
      key: 'schoolLife',
      labelKey: 'gSchoolLife',
      rows: [
        ['library', 'library', 'library'],
        ['calendar', 'calendar', 'calendar'],
        ['fees', 'wallet', 'fees'],
      ],
    },
    {
      key: 'account',
      labelKey: 'gAccount',
      rows: [
        ['settings', 'settings', 'settings'],
        ['help', 'circle-help', 'help'],
      ],
    },
  ],
  parent: [
    { key: 'main', rows: [['home', 'house', 'home']] },
    {
      key: 'academics',
      labelKey: 'gAcademics',
      rows: [
        ['agenda', 'notebook-tabs', 'agenda', 'agendaUnsigned'],
        ['attendance', 'circle-check', 'attendance'],
        ['grades', 'chart-column', 'grades'],
        ['materials', 'book-open', 'materials', 'newMaterials'],
        ['reportCards', 'file-text', 'reportCards', 'unackedReportCards'],
        ['homework', 'book', 'homework', 'missingHomework'],
        ['examTimetable', 'clipboard-list', 'examTimetable'],
        ['timetable', 'calendar-days', 'timetable'],
        ['conduct', 'star', 'conduct', 'unackedConductNotes'],
      ],
    },
    {
      key: 'communication',
      labelKey: 'gCommunication',
      rows: [
        ['messages', 'message-circle', 'messages', 'messages'],
        ['notifications', 'bell', 'notifications', 'notifications'],
        ['news', 'newspaper', 'news'],
        ['meetings', 'users', 'meetings'],
      ],
    },
    {
      key: 'schoolLife',
      labelKey: 'gSchoolLife',
      rows: [
        ['calendar', 'calendar', 'calendar'],
        ['slips', 'file-signature', 'slips', 'pendingSlips'],
        ['fees', 'wallet', 'feesPayments'],
        ['documents', 'file-badge', 'documents'],
      ],
    },
    {
      key: 'account',
      labelKey: 'gAccount',
      rows: [
        ['profile', 'user', 'profile'],
        ['children', 'baby', 'children'],
        ['childProfile', 'id-card', 'childProfile'],
        ['settings', 'settings', 'settings'],
        ['help', 'circle-help', 'help'],
      ],
    },
  ],
  teacher: [
    { key: 'main', rows: [['home', 'house', 'home']] },
    {
      key: 'teaching',
      labelKey: 'gTeaching',
      rows: [
        ['classes', 'layout-grid', 'classes'],
        ['gradebook', 'chart-column', 'gradebook'],
        ['reportCards', 'file-text', 'reportCards', 'reportCardsPending'],
        ['homeworkReview', 'book', 'homeworkReview', 'toGrade'],
        ['agenda', 'notebook-tabs', 'agenda', 'agendaUnsigned'],
        ['lessonLog', 'notebook-text', 'lessonLog', 'lessonLogMissing'],
        ['conduct', 'shield-check', 'conduct'],
        ['examTimetable', 'calendar-range', 'examTimetable'],
        ['exams', 'clipboard-list', 'exams'],
        ['timetable', 'clock', 'timetable'],
        ['materials', 'folder', 'materials'],
        ['reports', 'chart-column', 'reports'],
      ],
    },
    {
      key: 'communication',
      labelKey: 'gCommunication',
      rows: [
        ['messages', 'message-circle', 'messages', 'messages'],
        ['news', 'newspaper', 'news'],
        ['notifications', 'bell', 'notifications', 'notifications'],
      ],
    },
    { key: 'schoolLife', labelKey: 'gSchoolLife', rows: [['calendar', 'calendar', 'calendar']] },
    {
      key: 'account',
      labelKey: 'gAccount',
      rows: [
        ['settings', 'settings', 'settings'],
        ['help', 'circle-help', 'help'],
      ],
    },
  ],
};

/** 4 × 2 per page (prototype `initQuick`: per = 8, repeat(4, 1fr)). */
const QUICK_ACCESS: Record<Role, Row[]> = {
  student: [
    ['materials', 'book-open', 'materials'],
    ['agenda', 'notebook-tabs', 'agenda', 'agenda'],
    ['timetable', 'calendar-days', 'timetable'],
    ['homework', 'book', 'homework'],
    ['examTimetable', 'clipboard-list', 'qExams'],
    ['grades', 'chart-column', 'grades'],
    ['reportCards', 'file-text', 'qReportCard'],
    ['conduct', 'star', 'qConduct'],
    ['attendance', 'circle-check', 'attendance'],
    ['library', 'library', 'library'],
    ['calendar', 'calendar', 'calendar'],
    ['messages', 'message-circle', 'messages', 'messages'],
    ['notifications', 'bell', 'qAlerts', 'notifications'],
    ['fees', 'wallet', 'fees'],
  ],
  parent: [
    ['children', 'baby', 'qChildren'],
    ['agenda', 'notebook-tabs', 'agenda', 'agendaUnsigned'],
    ['reportCards', 'file-text', 'reportCards', 'unackedReportCards'],
    ['homework', 'book', 'homework', 'missingHomework'],
    ['examTimetable', 'clipboard-list', 'qExams'],
    ['materials', 'book-open', 'materials', 'newMaterials'],
    ['messages', 'message-circle', 'messages', 'messages'],
    ['meetings', 'users', 'qMeetings'],
    ['slips', 'file-signature', 'qSlips', 'pendingSlips'],
    ['timetable', 'calendar-days', 'timetable'],
    ['conduct', 'star', 'qConduct', 'unackedConductNotes'],
    ['fees', 'wallet', 'fees'],
    ['documents', 'file-badge', 'qDocuments'],
    ['calendar', 'calendar', 'calendar'],
    ['attendance', 'circle-check', 'attendance'],
  ],
  teacher: [
    ['classes', 'layout-grid', 'qClasses'],
    ['gradebook', 'chart-column', 'gradebook'],
    ['attendance', 'circle-check', 'attendance'],
    ['homeworkReview', 'book', 'qHomework', 'toGrade'],
    ['reportCards', 'file-text', 'reportCards', 'reportCardsPending'],
    ['agenda', 'notebook-tabs', 'agenda', 'agendaUnsigned'],
    ['lessonLog', 'notebook-text', 'lessonLog', 'lessonLogMissing'],
    ['conduct', 'shield-check', 'qConduct'],
    ['examTimetable', 'calendar-range', 'qExamDates'],
    ['announce', 'megaphone', 'announce'],
    ['messages', 'inbox', 'qInbox', 'messages'],
    ['calendar', 'calendar', 'calendar'],
    ['reports', 'chart-column', 'reports'],
    ['exams', 'clipboard-list', 'exams'],
    ['timetable', 'clock', 'timetable'],
    ['materials', 'folder', 'materials'],
  ],
};

function item([key, icon, labelKey, badgeKey]: Row, index: number, locale: Locale): CmsNavItem {
  return { key, icon, label: cmsLabel(labelKey, locale), sortOrder: index + 1, isEnabled: true, badgeKey: badgeKey ?? null };
}

export function sidebarFor(role: Role, locale: Locale): SidebarGroup[] {
  return SIDEBAR[role].map(g => ({
    key: g.key,
    label: g.labelKey ? cmsLabel(g.labelKey, locale) : null,
    items: g.rows.map((r, i) => item(r, i, locale)),
  }));
}

export function quickAccessFor(role: Role, locale: Locale): QuickAccessConfig {
  return {
    columns: 4,
    rowsPerPage: 2,
    alignment: 'start',
    items: QUICK_ACCESS[role].map((r, i) => item(r, i, locale)),
  };
}
