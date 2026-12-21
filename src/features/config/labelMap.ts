// Which app text each CMS label changes (ADR-070). The CMS (SKL-Admin, "Labels, menus & shortcuts") saves
// `labels.screens.<screen>.<key>`; the apps speak i18n keys. One table joins the two, so the screens keep
// calling t() and never read the CMS.
// A target is an i18n path, or:
//   '^path'            replaces only the words in front of the first value ("Hi, {{name}} 👋" → "Welcome, {{name}} 👋");
//   'path|% · {{x}}'   writes the text into a template (% = the CMS text).
// Labels whose CMS text is demo data ("Week of 16 Nov", "2 unread", "Omar Haddad · EB9 B") have no target: the app
// shows the real date, count or name there, and the CMS saves a screen's untouched samples with every edit.
import type { Role } from '../../theme/roleThemes';

export type LabelTargets = Record<string, Record<string, string | string[]>>;

const EVERYONE: LabelTargets = {
  login: {
    schoolName: 'auth.school',
    title: 'auth.greeting',
    subtitle: 'auth.subtitle',
    emailLabel: 'auth.email',
    emailPlaceholder: 'auth.emailPlaceholder',
    passwordLabel: 'auth.password',
    passwordPlaceholder: 'auth.passwordPlaceholder',
    forgotPasswordText: 'auth.forgot',
    signInButton: 'auth.submit',
    footerText: 'auth.footer',
  },
  // Its email label and placeholder are the sign-in screen's own (one text in the app).
  'forgot-password': {
    forgotTitle: 'auth.forgotTitle',
    forgotSubtitle: 'auth.forgotBody',
    sendButton: 'auth.forgotSend',
    backButton: 'auth.backToSignIn',
    confirmationTitle: 'auth.forgotSentTitle',
    resetTitle: 'auth.resetTitle',
    passwordLabel: 'auth.newPassword',
    confirmLabel: 'auth.confirmPassword',
    resetButton: 'auth.resetSubmit',
  },
  home: { quickAccessTitle: 'home.quickAccess.title', profileButton: 'home.profile' },
  drawer: { logout: 'drawer.logout' },
  timetable: { title: 'timetable.title', now: 'timeline.now', break: 'timetable.break', join: 'timeline.join' },
  'class-materials': {
    title: 'materials.title',
    lesson: 'materials.tabs.lessons',
    revision: 'materials.tabs.revision',
    textbooks: 'materials.tabs.textbooks',
  },
  'material-viewer': { download: 'materials.download' },
  messages: { title: 'messaging.title', new: 'messaging.newMessage', empty: 'messaging.emptyTitle' },
  chat: { message: 'messaging.placeholder', send: 'messaging.send' },
  notifications: { title: 'notifications.title', read: 'notifications.markAll' },
  'school-news': { title: 'news.title', subtitle: 'news.subtitle' },
  calendar: { title: 'calendar.title', upcoming: 'calendar.upcoming' },
  settings: {
    title: 'settings.title',
    notifications: 'settings.notifications',
    push: 'settings.notify.push',
    email: 'settings.notify.email',
    grades: 'settings.notify.grades',
    homework: 'settings.notify.homework',
    attendance: 'settings.notify.attendance',
    fees: 'settings.notify.fees',
    announcements: 'settings.notify.announcements',
    messages: 'settings.notify.messages',
    preferences: 'settings.preferences',
    language: 'settings.language',
    appearance: 'settings.appearance',
    security: 'settings.security',
    biometrics: 'settings.biometrics',
  },
  'help-support': {
    title: ['help.title', 'settings.help', 'common.helpSupport'],
    phone: 'help.phone',
    email: 'help.email',
    call: 'help.call',
    faq: 'help.faqs',
  },
  profile: { email: 'profile.email', phone: 'profile.phone', children: 'profile.children' },
  'edit-profile': {
    title: ['profile.edit.title', 'settings.editHint'],
    name: 'profile.edit.fullName',
    save: 'profile.edit.save',
  },
  'change-password': {
    title: 'settings.changePassword',
    current: 'settings.password.current',
    new: 'settings.password.new',
    confirm: 'settings.password.confirm',
    save: 'settings.password.submit',
  },
};

/** Student and Parent. */
const FAMILY: LabelTargets = {
  home: { averageTitle: 'home.kpi.average', nextExamTitle: 'home.cards.nextExam' },
  agenda: {
    title: 'agenda.title',
    covered: 'agenda.covered',
    later: 'agenda.laterToday',
    homework: 'agenda.homework',
    notes: 'agenda.notes',
    sign: 'agenda.sign.action',
    pending: ['agenda.status.unsigned', 'agenda.legend.unsigned'],
  },
  'class-materials': { all: 'materials.allSubjects', missed: 'materials.missedTitle' },
  homework: {
    title: 'homework.title',
    todo: ['homework.chips.todo', 'homework.section.todo', 'common.homework.todo'],
    missing: ['homework.chips.missing', 'homework.section.missing', 'common.homework.missing'],
    submitted: ['homework.chips.submitted', 'homework.section.submitted', 'common.homework.submitted'],
    marked: 'common.homework.marked',
    returned: ['homework.chips.marked', 'homework.section.marked'],
    all: 'homework.chips.all',
    handin: 'homework.sheet.submit',
  },
  'exam-timetable': {
    title: ['exams.title', 'home.cards.examTimetable'],
    next: 'exams.nextExam',
    add: 'exams.addAll',
    byDay: 'exams.tabs.upcoming',
    completed: 'exams.tabs.done',
  },
  grades: {
    title: 'grades.title',
    subtitle: 'grades.subtitle',
    average: 'grades.generalAverage',
    progress: 'grades.progress',
    bySubject: 'grades.bySubject',
    details: 'grades.tapForDetail',
  },
  'report-cards': { title: 'reportCards.title', notify: 'reportCards.notifyMe' },
  'report-card': { download: 'reportCards.detail.downloadPdf', sign: 'reportCards.sign.title' },
  'conduct-notes': {
    title: 'conduct.title',
    grade: 'conduct.gradeEyebrow',
    positive: ['conduct.tile.positive', 'conduct.filter.positive'],
    concerns: ['conduct.tile.concern', 'conduct.filter.concern'],
    warnings: ['conduct.tile.warning', 'conduct.filter.warning'],
    all: 'conduct.filter.all',
    ack: 'conduct.acknowledge',
    reply: 'conduct.reply',
  },
  attendance: {
    title: 'attendance.title',
    subtitle: 'attendance.subtitle',
    rate: 'attendance.rate',
    recent: 'attendance.recentDays',
    present: 'common.attendance.present',
    late: 'common.attendance.late',
    absent: 'common.attendance.absent',
    excused: 'common.attendance.excused',
    reason: 'attendance.reason.give',
  },
  library: { title: 'library.title', subtitle: 'library.subtitle', read: 'library.read' },
  fees: {
    title: 'fees.title',
    balance: 'fees.outstanding',
    notice: 'fees.managedTitle',
    invoices: 'fees.invoices',
    history: 'fees.history',
    outstanding: 'fees.tab.due',
    pay: 'fees.payAll|% · {{amount}}',
    note: 'fees.footer',
  },
  'payment-history': { receipt: 'fees.receipt.title', paid: 'fees.paid' },
};

const BY_ROLE: Record<Role, LabelTargets> = {
  student: {
    home: {
      greeting: '^home.greeting',
      homeworkDueTitle: 'home.kpi.homework',
      nowNextTitle: 'home.today.rest',
      newMaterialsTitle: '^home.cards.newMaterials',
      positiveNoteTitle: 'home.cards.positiveNote|% · {{by}}',
    },
    agenda: { intro: 'agenda.intro' },
    'class-materials': { intro: 'materials.intro' },
    profile: { title: 'profile.title' },
  },
  parent: {
    home: {
      greeting: '^home.parent.greeting',
      switchButton: 'home.parent.switch',
      attendanceTitle: 'home.parent.attendance',
      forChildTitle: '^home.parent.forChild',
      recentActivityTitle: 'home.parent.recent',
      feesTitle: 'home.parent.feesDue|% · {{amount}}',
    },
    profile: { title: ['profile.title', 'profile.myTitle'] },
    'child-switcher': {
      title: 'home.child.switchTitle',
      selected: 'home.child.selected',
      average: 'home.child.average|{{value}} %',
    },
    'child-profile': {
      title: 'childProfile.title',
      switch: 'childProfile.switchChild',
      health: 'childProfile.health',
      dob: 'childProfile.dateOfBirth',
      blood: 'childProfile.bloodType',
      allergies: 'childProfile.allergies',
      medical: 'childProfile.medicalNotes',
      update: 'childProfile.updateMedical',
      contacts: 'childProfile.emergency',
      pickup: 'childProfile.pickups',
    },
    'authorise-person': {
      title: 'childProfile.form.title',
      name: 'childProfile.form.fullName',
      relation: 'childProfile.form.relationship',
      phone: 'childProfile.form.phone',
      save: 'childProfile.form.submit',
    },
    meetings: { title: 'meetings.title', book: 'meetings.book' },
    'permission-slips': {
      title: 'slips.title',
      pending: 'slips.status.pending',
      decline: 'slips.decline',
      sign: 'slips.review',
      deadline: '^slips.signBy',
    },
    'document-requests': {
      title: 'documents.title',
      subtitle: 'documents.subtitle',
      new: 'documents.new',
      requests: 'documents.yours',
    },
    checkout: {
      title: 'fees.checkout.title',
      total: 'fees.checkout.amountDue',
      pay: 'fees.checkout.pay|% · {{amount}}',
    },
  },
  teacher: {
    home: {
      greeting: '^home.teacher.greeting',
      toGradeTitle: 'home.teacher.kpi.toGrade',
      todayClassesTitle: 'home.teacher.today',
      attentionTitle: 'home.teacher.attention',
    },
    profile: { title: 'profile.title' },
    'my-classes': { title: 'teacherClasses.title' },
    'class-detail': { students: 'classDetail.students', roll: 'classDetail.action.attendance' },
    'roll-call': {
      title: ['rollCall.title', 'rollCall.pickTitle'],
      present: 'common.attendance.present',
      late: 'common.attendance.late',
      absent: 'common.attendance.absent',
    },
    gradebook: {
      title: 'gradebook.title',
      assessment: 'gradebook.tabAssessments',
      students: 'gradebook.tabStudents',
      new: ['gradebook.newAssessment', 'gradebook.sheet.newTitle'],
    },
    'assessment-detail': { publish: 'gradebook.detail.publish' },
    'report-card-checklist': {
      title: 'reportCardsTeacher.title',
      draft: ['reportCardsTeacher.tileDraft', 'reportCardsTeacher.statusDraft'],
    },
    'bulletin-editor': {
      title: 'reportCardsTeacher.editor.title',
      submit: 'reportCardsTeacher.editor.submit',
      save: 'reportCardsTeacher.editor.save',
    },
    'homework-review': {
      title: 'homeworkReview.title',
      subtitle: 'homeworkReview.subtitle',
      new: ['homeworkReview.new', 'homeworkReview.sheet.newTitle'],
    },
    'homework-detail': {
      title: 'homeworkReview.detail.title',
      missing: 'homeworkReview.detail.missing',
      review: 'homeworkReview.detail.tagReview',
    },
    'class-agenda': { title: 'classAgenda.title', new: ['classAgenda.add', 'classAgenda.addSheet.title'] },
    'lesson-log': { title: 'lessonLog.title', new: 'lessonLog.new' },
    'conduct-notes': { title: 'conductTeacher.title' },
    announcements: { new: ['news.new', 'announce.title'], publish: 'announce.publish' },
    exams: { title: 'examsT.title', new: ['examsT.create', 'examsT.sheet.title'] },
    'exam-timetable': { title: 'invig.title' },
    'my-invigilation': { title: 'invig.tabs.mine' },
    'upload-exam-paper': { title: 'invig.upload.title', submit: 'invig.upload.submit' },
    'exam-detail': { publish: 'examsT.detail.publish|% · {{group}}' },
    'exam-grading': { title: 'examsT.grading.title' },
    reports: {
      title: 'reportsT.title',
      attendance: 'reportsT.attendance',
      grades: 'reportsT.distribution',
      export: 'reportsT.export',
    },
  },
};

export function labelTargetsFor(role: Role): LabelTargets {
  const out: LabelTargets = {};
  for (const layer of role === 'teacher' ? [EVERYONE, BY_ROLE.teacher] : [EVERYONE, FAMILY, BY_ROLE[role]]) {
    for (const [screen, keys] of Object.entries(layer)) {
      out[screen] = { ...out[screen], ...keys };
    }
  }
  return out;
}

/** CMS screen id → the app's drawer key. */
const DRAWER_FAMILY: Record<string, string> = {
  agenda: 'agenda',
  'class-materials': 'materials',
  timetable: 'timetable',
  homework: 'homework',
  'exam-timetable': 'examTimetable',
  grades: 'grades',
  'report-cards': 'reportCards',
  'conduct-notes': 'conduct',
  attendance: 'attendance',
  messages: 'messages',
  notifications: 'notifications',
  'school-news': 'news',
  library: 'library',
  calendar: 'calendar',
  fees: 'fees',
  meetings: 'meetings',
  'permission-slips': 'slips',
  'document-requests': 'documents',
  profile: 'profile',
  'child-switcher': 'children',
  'child-profile': 'childProfile',
  settings: 'settings',
  'help-support': 'help',
};
const DRAWER_TEACHER: Record<string, string> = {
  'my-classes': 'classes',
  'roll-call': 'attendance',
  gradebook: 'gradebook',
  'report-card-checklist': 'reportCards',
  'homework-review': 'homeworkReview',
  'class-agenda': 'agenda',
  'lesson-log': 'lessonLog',
  'class-materials': 'materials',
  'conduct-notes': 'conduct',
  announcements: 'announce',
  messages: 'messages',
  notifications: 'notifications',
  exams: 'exams',
  'exam-timetable': 'examTimetable',
  timetable: 'timetable',
  calendar: 'calendar',
  reports: 'reports',
  'school-news': 'news',
  profile: 'profile',
  settings: 'settings',
  'help-support': 'help',
};

export function drawerKeysFor(role: Role): Record<string, string> {
  return role === 'teacher' ? DRAWER_TEACHER : DRAWER_FAMILY;
}

/** CMS `drawer` label → the app's drawer groups. */
export const DRAWER_GROUPS: Record<string, string[]> = {
  academics: ['academics', 'teaching'],
  communication: ['communication'],
  services: ['schoolLife'],
  account: ['account'],
};

/** CMS Home shortcut (`<x>Label`, `visible_<x>`, `order_<x>`) → tile key, where the two names differ. */
const TILE_KEYS: Record<Role, Record<string, string>> = {
  student: { exams: 'examTimetable' },
  parent: { exams: 'examTimetable' },
  teacher: { homework: 'homeworkReview', invigilation: 'examTimetable' },
};

export function tileKeyFor(role: Role, shortcut: string): string {
  return TILE_KEYS[role][shortcut] ?? shortcut;
}
