// Messaging seed (prototype S `chats` @1974 / `chatroom` @1979, data @1662–1673; spec-screens #08/#09 cnv-88).
// Teachers only (spec §6f, v1): the prototype's class group and classmate threads are left out.
// Omar (u-1041) has Ms. Khoury (1 unread, the spec example) and Mr. Daccache (read). Fadi (u-201) has a
// thread with Ms. Khoury about Omar and one with Ms. Abi Nader about Maya so the parent app (C24) and the teacher inbox (C29) have data.
// Times are UTC (Beirut = UTC+2): "09:12" in the prototype is 07:12Z on Mon 16 Nov 2026.
// No native imports (the Postman export loads this in Node).

export interface SeedChatMessage {
  id: string;
  fromUserId: string;
  text: string;
  at: string;
}

export interface SeedConversation {
  id: string;
  teacherUserId: string;
  /** The student or parent on the other side. */
  memberUserId: string;
  /** The student the thread is about. */
  studentId: string;
  /** The subject that links teacher and class (detail line, avatar colour). */
  subjectCode: string;
  /** Oldest first. */
  messages: SeedChatMessage[];
  /** userId → last_read_at (spec #26). Messages from others after it are unread. */
  readAt: Record<string, string>;
}

export const CONVERSATIONS: SeedConversation[] = [
  {
    id: 'cnv-88',
    teacherUserId: 'u-301',
    memberUserId: 'u-1041',
    studentId: 'stu-1041',
    subjectCode: 'M',
    messages: [
      { id: 'msg-81', fromUserId: 'u-1041', text: 'Miss, is the radicals quiz on Thursday or Friday?', at: '2026-11-10T14:05:00Z' },
      { id: 'msg-82', fromUserId: 'u-301', text: 'Thursday, period 2. Revise exercises 4 to 9.', at: '2026-11-10T14:31:00Z' },
      { id: 'msg-83', fromUserId: 'u-1041', text: 'Merci Miss!', at: '2026-11-10T14:33:00Z' },
      { id: 'msg-1', fromUserId: 'u-301', text: 'Hi Omar — great work on the radicals quiz, 18/20! 🎉', at: '2026-11-16T07:10:00Z' },
      { id: 'msg-2', fromUserId: 'u-1041', text: 'Merci Miss! When are corrections due?', at: '2026-11-16T07:12:00Z' },
      { id: 'msg-3', fromUserId: 'u-301', text: 'By Monday. Keep it up!', at: '2026-11-16T07:12:30Z' },
    ],
    readAt: { 'u-1041': '2026-11-16T07:12:00Z', 'u-301': '2026-11-16T07:12:30Z' },
  },
  {
    id: 'cnv-90',
    teacherUserId: 'u-303',
    memberUserId: 'u-1041',
    studentId: 'stu-1041',
    subjectCode: 'Fr',
    messages: [
      { id: 'msg-91', fromUserId: 'u-303', text: 'Bonjour Omar, n’oublie pas la rédaction pour jeudi !', at: '2026-11-15T16:20:00Z' },
    ],
    readAt: { 'u-1041': '2026-11-15T18:02:00Z', 'u-303': '2026-11-15T16:20:00Z' },
  },
  {
    id: 'cnv-95',
    teacherUserId: 'u-301',
    memberUserId: 'u-201',
    studentId: 'stu-1041',
    subjectCode: 'M',
    messages: [
      { id: 'msg-951', fromUserId: 'u-201', text: 'Good morning Ms. Khoury, how is Omar doing in maths this term?', at: '2026-11-13T06:45:00Z' },
      { id: 'msg-952', fromUserId: 'u-301', text: 'Very well! He scored 18/20 on the radicals quiz.', at: '2026-11-13T09:02:00Z' },
    ],
    readAt: { 'u-201': '2026-11-13T06:45:00Z', 'u-301': '2026-11-13T09:02:00Z' },
  },
  {
    id: 'cnv-97',
    teacherUserId: 'u-311',
    memberUserId: 'u-201',
    studentId: 'stu-3188',
    subjectCode: 'Fr6',
    messages: [
      { id: 'msg-971', fromUserId: 'u-201', text: 'Bonjour Ms. Abi Nader, does Maya need anything for the dictation?', at: '2026-11-12T15:30:00Z' },
      { id: 'msg-972', fromUserId: 'u-311', text: 'Bonjour! Just her red notebook, please.', at: '2026-11-13T12:20:00Z' },
    ],
    readAt: { 'u-201': '2026-11-12T15:30:00Z', 'u-311': '2026-11-13T12:20:00Z' },
  },
];

/** The fake teacher reply after a student or parent sends (API-LAYER §4, ~2 s later). */
export const MOCK_REPLY_TEXT = 'Thanks for your message, I’ll get back to you after class.';
