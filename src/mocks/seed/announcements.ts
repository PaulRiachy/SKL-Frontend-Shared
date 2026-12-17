// School news seed (prototype S `news` @1809; spec-screens #10 example ann-31). The 4 prototype cards
// come first, at times that read "20 min ago / Yesterday / 2 days ago / 3 days ago" against the mock
// clock (Mon 16 Nov 2026, 07:41Z). The prototype has no attachments, CTA or highlight: ann-28..ann-26 add
// them from the spec shape. Older generated posts give EB9 B a second page (pageSize 20). ann-40 is a
// scheduled teacher post that students and parents must never see.
// No native imports (the Postman export loads this in Node).
import type { AnnouncementBadge, AnnouncementCta, AnnouncementStatus } from '../../api/types/announcements';

export interface SeedAnnouncementFile {
  fileId: string;
  name: string;
  contentType: string;
  /** Demo PDF pages (PDFs only). */
  pages?: number;
  sizeBytes: number;
}

export interface SeedAnnouncement {
  id: string;
  /** A teacher user id, or `office` for the administration. */
  byUserId: string;
  /** "Maths EB9 B"; empty for the administration. */
  detail: string;
  /** null = the whole school. */
  classId: string | null;
  /** Teacher posts to several classes (C36, ADR-044): the classes after the first. */
  moreClassIds?: string[];
  /** Teacher posts: who in those classes gets it. Default: both. */
  toStudents?: boolean;
  toParents?: boolean;
  tag: string | null;
  badge: AnnouncementBadge | null;
  isHighlighted: boolean;
  title: string;
  body: string;
  files: SeedAnnouncementFile[];
  cta: AnnouncementCta | null;
  status: AnnouncementStatus;
  at: string;
}

const base = {
  tag: null,
  badge: null,
  isHighlighted: false,
  files: [],
  cta: null,
  status: 'published' as const,
};

const HANDCRAFTED: SeedAnnouncement[] = [
  {
    ...base,
    id: 'ann-31',
    byUserId: 'u-301',
    detail: 'Maths EB9 B',
    classId: 'cls-eb9b',
    title: 'Radicals quiz results are in 📊',
    body: 'Class average 14.3/20. Corrections due Monday.',
    at: '2026-11-16T07:21:00Z',
  },
  {
    ...base,
    id: 'ann-30',
    byUserId: 'office',
    detail: '',
    classId: null,
    tag: 'School',
    title: 'Independence Day ceremony — Friday 20 November 🇱🇧',
    body: 'Flag raising and the national anthem at 8:00 in the playground. Full school uniform please.',
    cta: { label: 'Open calendar', targetScreen: 'calendar' },
    at: '2026-11-15T09:00:00Z',
  },
  {
    ...base,
    id: 'ann-29',
    byUserId: 'office',
    detail: '',
    classId: null,
    badge: { label: 'Weather', tone: 'warning' },
    isHighlighted: true,
    title: 'Storm alert ⛈️',
    body: 'If the Ministry closes schools due to the storm, Thursday’s classes move online. Check the app by 6:30am.',
    at: '2026-11-14T15:30:00Z',
  },
  {
    ...base,
    id: 'ann-28',
    byUserId: 'u-306',
    detail: 'Life & Earth Sciences',
    classId: 'cls-eb9b',
    title: 'Lab safety reminder 🧪',
    body: 'Bring your lab coats for Wednesday’s practical.',
    files: [
      { fileId: 'fil-ann-28a', name: 'Lab safety rules.pdf', contentType: 'application/pdf', pages: 2, sizeBytes: 310_000 },
      { fileId: 'fil-ann-28b', name: 'Lab layout.png', contentType: 'image/png', sizeBytes: 180_000 },
    ],
    at: '2026-11-13T11:00:00Z',
  },
  {
    ...base,
    id: 'ann-27',
    byUserId: 'office',
    detail: '',
    classId: null,
    tag: 'Exams',
    title: '1st term exam timetable published',
    body: 'Exams run from 25 November to 4 December. Check your seat number in the app.',
    files: [{ fileId: 'fil-ann-27', name: 'Exam timetable EB9.pdf', contentType: 'application/pdf', pages: 1, sizeBytes: 220_000 }],
    cta: { label: 'Exam timetable', targetScreen: 'examTimetable' },
    at: '2026-11-11T08:00:00Z',
  },
  {
    ...base,
    id: 'ann-26',
    byUserId: 'u-311',
    detail: 'Français EB6 A',
    classId: 'cls-eb6a',
    title: 'Dictée de vendredi',
    body: 'Révisez les mots de la liste 4. La dictée aura lieu vendredi en P2.',
    at: '2026-11-12T10:00:00Z',
  },
  {
    ...base,
    id: 'ann-40',
    byUserId: 'u-301',
    detail: 'Maths EB9 B',
    classId: 'cls-eb9b',
    status: 'scheduled',
    title: 'Revision session before the maths exam',
    body: 'Optional revision session on Monday 23 November at 14:30 in Room 204.',
    at: '2026-11-20T06:00:00Z',
  },
];

/** Older posts: alternate school-wide and EB9 B so Omar's feed has 23 rows (2 pages of 20). */
const OLDER_TITLES = [
  ['Parent–teacher meetings', 'Book a slot with your teachers from the app before 30 November.'],
  ['Library opening hours', 'The library is open until 16:00 on weekdays from this week.'],
  ['Football tournament', 'Inter-class football tournament on Saturday. Sign up with Mr. Aoun.'],
  ['Photo day', 'Class photos are taken on Tuesday morning. Full uniform please.'],
  ['Geometry homework reminder', 'Exercises 4 to 9 page 112, due Thursday.'],
  ['Book fair', 'The book fair runs all week in the main hall.'],
  ['Science club', 'The science club meets on Wednesdays at 14:30 in Lab 2.'],
  ['Bus route change', 'Route 3 leaves 10 minutes earlier from Monday.'],
  ['Arabic poetry contest', 'Submit your poem to your Arabic teacher before Friday.'],
  ['Health check', 'The school nurse runs eye checks for EB9 this week.'],
  ['Charity drive', 'Bring warm clothes for the winter charity drive.'],
  ['Maths olympiad', 'Selection test for the maths olympiad on 2 December.'],
  ['Canteen menu', 'The new canteen menu is posted on the board.'],
  ['Field trip forms', 'Return the signed field trip forms by Wednesday.'],
  ['Welcome back', 'Welcome to the 2026–2027 school year!'],
  ['Uniform reminder', 'Winter uniform starts on 1 November.'],
  ['Computer lab rules', 'No food or drinks in the computer lab.'],
  ['Debate club', 'The debate club is looking for new members.'],
] as const;

const OLDER: SeedAnnouncement[] = OLDER_TITLES.map(([title, body], i) => {
  const school = i % 2 === 0;
  // From 10 Nov backwards, one per day.
  const at = new Date(Date.UTC(2026, 10, 10 - i, 8, 0, 0)).toISOString();
  return {
    ...base,
    id: `ann-${String(i + 1).padStart(2, '0')}`,
    byUserId: school ? 'office' : 'u-301',
    detail: school ? '' : 'Maths EB9 B',
    classId: school ? null : 'cls-eb9b',
    title,
    body,
    at,
  };
});

export const ANNOUNCEMENTS: SeedAnnouncement[] = [...HANDCRAFTED, ...OLDER];
