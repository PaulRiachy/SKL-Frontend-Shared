// §6f Messaging handlers (spec-messaging.md #24–#27, spec-screens #08/#09, ADR-028).
// Teachers ↔ students and parents only. S → a teacher of their class; P → a teacher of the child
// (studentId required); T → a student of their class or a linked parent (studentId required).
// Opening a thread (no cursor) sets last_read_at and emits ConversationRead + BadgesChanged.
// A send is stored, broadcast as ReceiveMessage, replayed for the same Idempotency-Key, and limited
// to 30 per minute (429 RATE_LIMITED). When a student or parent sends, the teacher "replies" ~2 s later
// over the mock hub (API-LAYER §4).
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type { MockResult } from '../../api/transport/mockRegistry';
import type {
  ChatMessage,
  ConversationParty,
  ConversationSummary,
  ConversationsPage,
  MessagesPage,
  SendMessageResponse,
  StartConversationResponse,
  StartableContact,
} from '../../api/types/messaging';
import { MESSAGE_MAX_LENGTH, MESSAGE_RATE_PER_MINUTE } from '../../api/types/messaging';
import { withCaller } from '../auth';
import { mockClock } from '../clock';
import { db, find, nextId } from '../db';
import { mockHub } from '../realtime';
import { listOrEmpty } from '../scenarios';
import { MOCK_REPLY_TEXT } from '../seed/messaging';
import type { SeedConversation } from '../seed/messaging';
import type { SeedStudent, SeedUser } from '../seed/types';
import { accessStudent, intParam, staffShortName } from './access';

const PAGE_SIZE = 20;
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;
const RATE_WINDOW_MS = 60_000;

// ---- helpers --------------------------------------------------------------------------------------

const membersOf = (c: SeedConversation): string[] => [c.teacherUserId, c.memberUserId];

function isParticipant(user: SeedUser, c: SeedConversation): boolean {
  return membersOf(c).includes(user.id);
}

/** Messages from the other side after the caller's last_read_at. */
export function unreadFor(userId: string, c: SeedConversation): number {
  const readAt = c.readAt[userId] ?? '';
  return c.messages.filter(m => m.fromUserId !== userId && m.at > readAt).length;
}

/** A student's messages badge: the unread count over their threads. */
export function studentUnreadMessages(userId: string): number {
  return db.conversations.filter(c => c.memberUserId === userId).reduce((n, c) => n + unreadFor(userId, c), 0);
}

/** A parent's messages badge for one child. */
export function parentUnreadMessages(userId: string, studentId: string): number {
  return db.conversations
    .filter(c => c.memberUserId === userId && c.studentId === studentId)
    .reduce((n, c) => n + unreadFor(userId, c), 0);
}

/** A teacher's messages badge: every thread they are in. */
export function teacherUnreadMessages(userId: string): number {
  return db.conversations.filter(c => c.teacherUserId === userId).reduce((n, c) => n + unreadFor(userId, c), 0);
}

/** Teachers of a class with the subject they teach it (one row per teacher, first subject wins). */
function teachersOfClass(classId: string): { teacherId: string; subjectCode: string }[] {
  const seen = new Set<string>();
  return db.teachingAssignments.filter(a => a.classId === classId && !seen.has(a.teacherId) && seen.add(a.teacherId));
}

function subjectName(code: string): string {
  return find.subject(code)?.name ?? code;
}

function otherParty(user: SeedUser, c: SeedConversation): ConversationParty {
  if (user.id !== c.teacherUserId) {
    return {
      userId: c.teacherUserId,
      name: staffShortName(c.teacherUserId),
      role: 'teacher',
      detail: subjectName(c.subjectCode),
    };
  }
  const member = find.user(c.memberUserId);
  const student = find.student(c.studentId);
  const isStudent = !!member?.roles.includes('student') && member.studentId === c.studentId;
  return {
    userId: c.memberUserId,
    name: member?.fullName ?? '',
    role: isStudent ? 'student' : 'parent',
    detail: isStudent ? (find.class(student?.classId ?? '')?.name ?? '') : `Parent of ${student?.firstName ?? ''}`,
  };
}

function toSummary(user: SeedUser, c: SeedConversation): ConversationSummary {
  const student = find.student(c.studentId);
  const last = c.messages[c.messages.length - 1];
  return {
    conversationId: c.id,
    with: otherParty(user, c),
    about: student
      ? { studentId: student.id, name: student.fullName, className: find.class(student.classId)?.name ?? null }
      : null,
    last: last ? { text: last.text, at: last.at, isMine: last.fromUserId === user.id } : null,
    unread: unreadFor(user.id, c),
  };
}

function toMessage(user: SeedUser, m: SeedConversation['messages'][number]): ChatMessage {
  const from = find.user(m.fromUserId);
  const name = from?.roles.includes('teacher') ? staffShortName(m.fromUserId) : (from?.fullName ?? '');
  return { id: m.id, from: { userId: m.fromUserId, name }, isMine: m.fromUserId === user.id, text: m.text, at: m.at };
}

/** Strictly after every earlier send, so order and unread counts survive the pinned mock clock. */
function nextAt(c: SeedConversation): string {
  const now = mockClock.now().getTime();
  const lastHere = c.messages.length ? Date.parse(c.messages[c.messages.length - 1].at) + 1000 : 0;
  const lastAny = db.lastMessageAt ? Date.parse(db.lastMessageAt) + 1000 : 0;
  const at = new Date(Math.max(now, lastHere, lastAny)).toISOString().replace('.000Z', 'Z');
  db.lastMessageAt = at;
  return at;
}

function checkText(text: unknown): MockResult<never> | string {
  const t = typeof text === 'string' ? text.trim() : '';
  if (!t) {
    return problem(400, 'INVALID_FIELDS', 'The message is empty', { text: ['Required'] });
  }
  if (t.length > MESSAGE_MAX_LENGTH) {
    return problem(400, 'MESSAGE_TOO_LONG', `At most ${MESSAGE_MAX_LENGTH} characters`, { text: ['Too long'] });
  }
  return t;
}

/** 30 sends per minute per user (wall clock: the mock clock is pinned). */
function rateLimited(userId: string): boolean {
  const now = Date.now();
  const recent = (db.messageSendLog[userId] ?? []).filter(t => now - t < RATE_WINDOW_MS);
  db.messageSendLog[userId] = recent;
  return recent.length >= MESSAGE_RATE_PER_MINUTE;
}

function post(c: SeedConversation, fromUserId: string, text: string): SeedConversation['messages'][number] {
  const m = { id: nextId('msg'), fromUserId, text, at: nextAt(c) };
  c.messages.push(m);
  c.readAt[fromUserId] = m.at;
  const recipients = membersOf(c);
  for (const uid of recipients) {
    const viewer = find.user(uid);
    if (viewer) {
      const msg = toMessage(viewer, m);
      mockHub.emitTo([uid], 'ReceiveMessage', { conversationId: c.id, id: msg.id, from: msg.from, text: msg.text, at: msg.at });
    }
  }
  mockHub.emitTo(
    recipients.filter(u => u !== fromUserId),
    'BadgesChanged',
    { reason: 'message', conversationId: c.id },
  );
  return m;
}

/** The teacher answers a student or parent after the mock delay (only while the thread still exists). */
function scheduleReply(c: SeedConversation, senderId: string): void {
  if (senderId === c.teacherUserId) {
    return;
  }
  mockHub.later(() => {
    if (db.conversations.includes(c)) {
      post(c, c.teacherUserId, MOCK_REPLY_TEXT);
    }
  });
}

type Counterpart = { ok: true; teacherUserId: string; memberUserId: string; student: SeedStudent; subjectCode: string } | { ok: false; error: MockResult<never> };

/** Who the caller may start a thread with (spec #25 rules). */
function counterpart(user: SeedUser, withUserId: string, studentId: string | undefined): Counterpart {
  const notTeacher = { ok: false as const, error: problem(403, 'NOT_A_TEACHER_OF_CLASS', 'You can only message teachers of the class') };
  if (user.roles.includes('teacher') && !(studentId && user.roles.includes('parent') && accessStudent(user, studentId).ok)) {
    const student = studentId ? find.student(studentId) : undefined;
    if (!student) {
      return { ok: false, error: problem(400, 'INVALID_FIELDS', 'studentId is required', { studentId: ['Required'] }) };
    }
    const subject = db.teachingAssignments.find(a => a.teacherId === user.id && a.classId === student.classId);
    const target = find.user(withUserId);
    const linked =
      !!target &&
      (target.studentId === student.id ||
        db.guardianLinks.some(l => l.parentUserId === target.id && l.studentId === student.id));
    if (!subject || !linked) {
      return { ok: false, error: problem(403, 'NOT_LINKED', 'Not a student of your class or a linked parent') };
    }
    return { ok: true, teacherUserId: user.id, memberUserId: withUserId, student, subjectCode: subject.subjectCode };
  }
  let student: SeedStudent | undefined;
  if (user.roles.includes('parent')) {
    if (!studentId) {
      return { ok: false, error: problem(400, 'INVALID_FIELDS', 'studentId is required for parents', { studentId: ['Required'] }) };
    }
    const access = accessStudent(user, studentId);
    if (!access.ok) {
      return access;
    }
    student = access.student;
  } else {
    student = user.studentId ? find.student(user.studentId) : undefined;
    if (!student || (studentId && studentId !== student.id)) {
      return { ok: false, error: problem(403, 'NOT_LINKED', 'Not your student record') };
    }
  }
  const t = teachersOfClass(student.classId).find(a => a.teacherId === withUserId);
  return t ? { ok: true, teacherUserId: t.teacherId, memberUserId: user.id, student, subjectCode: t.subjectCode } : notTeacher;
}

/** Finds or opens the thread, stores the message and lets the teacher answer. */
function deliver(user: SeedUser, who: Extract<Counterpart, { ok: true }>, text: string): { conversationId: string; messageId: string } {
  let c = db.conversations.find(
    x => x.teacherUserId === who.teacherUserId && x.memberUserId === who.memberUserId && x.studentId === who.student.id,
  );
  if (!c) {
    c = {
      id: nextId('cnv'),
      teacherUserId: who.teacherUserId,
      memberUserId: who.memberUserId,
      studentId: who.student.id,
      subjectCode: who.subjectCode,
      messages: [],
      readAt: {},
    };
    db.conversations.push(c);
  }
  (db.messageSendLog[user.id] ??= []).push(Date.now());
  const m = post(c, user.id, text);
  scheduleReply(c, user.id);
  return { conversationId: c.id, messageId: m.id };
}

/** A parent's message to a teacher about a child, sent from another screen (conduct reply #91): the same rules and
 *  limit as Messages. */
export function messageTeacher(
  parent: SeedUser,
  teacherUserId: string,
  studentId: string,
  text: string,
): { ok: true; conversationId: string; messageId: string } | { ok: false; error: MockResult<never> } {
  const who = counterpart(parent, teacherUserId, studentId);
  if (!who.ok) {
    return who;
  }
  if (rateLimited(parent.id)) {
    return { ok: false, error: problem(429, 'RATE_LIMITED', 'Too many messages, wait a minute') };
  }
  return { ok: true, ...deliver(parent, who, text) };
}

// ---- handlers -------------------------------------------------------------------------------------

export function registerMessagingHandlers(): void {
  registerMockHandler(endpoints.messaging.conversations, req =>
    withCaller<ConversationsPage>(req, user => {
      const studentId = req.query.studentId ? String(req.query.studentId) : undefined;
      const page = intParam(req.query.page, 1);
      if (page === null) {
        return problem(400, 'INVALID_FIELDS', 'page must be a positive integer', { page: ['Invalid'] });
      }
      const asParent = user.roles.includes('parent') && (!user.roles.includes('teacher') || !!studentId);
      let threads: SeedConversation[];
      let canStart: StartableContact[] = [];
      if (asParent) {
        const access = accessStudent(user, studentId);
        if (!access.ok) {
          return studentId ? access.error : problem(400, 'INVALID_FIELDS', 'studentId is required for parents');
        }
        threads = db.conversations.filter(c => c.memberUserId === user.id && c.studentId === access.student.id);
        canStart = contactsFor(access.student, threads);
      } else if (user.roles.includes('teacher')) {
        // Teachers start threads from a class roster (C29), so canStart stays empty here.
        threads = db.conversations.filter(c => c.teacherUserId === user.id);
      } else {
        const student = user.studentId ? find.student(user.studentId) : undefined;
        if (!student || (studentId && studentId !== student.id)) {
          return problem(403, 'NOT_LINKED', 'Not your student record');
        }
        threads = db.conversations.filter(c => c.memberUserId === user.id);
        canStart = contactsFor(student, threads);
      }
      const sorted = listOrEmpty(req, threads)
        .map(c => toSummary(user, c))
        .sort((a, b) => (b.last?.at ?? '').localeCompare(a.last?.at ?? ''));
      return {
        body: {
          items: sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
          canStart,
          total: sorted.length,
        },
      };
    }),
  );

  registerMockHandler(
    endpoints.messaging.startConversation,
    req =>
      withCaller<StartConversationResponse>(req, user => {
        const text = checkText(req.body?.text);
        if (typeof text !== 'string') {
          return text;
        }
        const who = counterpart(user, String(req.body?.withUserId ?? ''), req.body?.studentId);
        if (!who.ok) {
          return who.error;
        }
        if (rateLimited(user.id)) {
          return problem(429, 'RATE_LIMITED', 'Too many messages, wait a minute');
        }
        return { status: 201, body: { conversationId: deliver(user, who, text).conversationId } };
      }),
    { onErrorScenario: () => problem(403, 'NOT_A_TEACHER_OF_CLASS', 'You can only message teachers of the class') },
  );

  registerMockHandler(endpoints.messaging.messages, req =>
    withCaller<MessagesPage>(req, user => {
      const c = db.conversations.find(x => x.id === String(req.path.id ?? ''));
      if (!c) {
        return problem(404, 'NOT_FOUND', 'Unknown conversation');
      }
      if (!isParticipant(user, c)) {
        return problem(403, 'NOT_A_PARTICIPANT', 'You are not in this conversation');
      }
      const limit = intParam(req.query.limit, DEFAULT_LIMIT);
      if (limit === null) {
        return problem(400, 'INVALID_FIELDS', 'limit must be a positive integer', { limit: ['Invalid'] });
      }
      const all = listOrEmpty(req, c.messages);
      const before = req.query.before ? String(req.query.before) : undefined;
      const after = req.query.after ? String(req.query.after) : undefined;
      if (after) {
        return { body: { items: all.filter(m => m.at > after).map(m => toMessage(user, m)), nextBefore: null } };
      }
      let end = all.length;
      if (before) {
        end = all.findIndex(m => m.id === before);
        if (end < 0) {
          return problem(400, 'INVALID_FIELDS', 'Unknown cursor', { before: ['Invalid'] });
        }
      }
      const start = Math.max(0, end - Math.min(limit, MAX_LIMIT));
      const items = all.slice(start, end);
      if (!before) {
        markRead(user, c);
      }
      return { body: { items: items.map(m => toMessage(user, m)), nextBefore: start > 0 && items.length ? items[0].id : null } };
    }),
  );

  registerMockHandler(
    endpoints.messaging.send,
    req =>
      withCaller<SendMessageResponse>(req, user => {
        const c = db.conversations.find(x => x.id === String(req.path.id ?? ''));
        if (!c) {
          return problem(404, 'NOT_FOUND', 'Unknown conversation');
        }
        if (!isParticipant(user, c)) {
          return problem(403, 'NOT_A_PARTICIPANT', 'You are not in this conversation');
        }
        const key = req.headers['idempotency-key'];
        const scope = key ? `${user.id}|POST|/conversations/${c.id}/messages|${key}` : undefined;
        const replay = scope ? db.idempotency[scope] : undefined;
        if (replay) {
          return replay as MockResult<SendMessageResponse>;
        }
        const text = checkText(req.body?.text);
        if (typeof text !== 'string') {
          return text;
        }
        if (rateLimited(user.id)) {
          return problem(429, 'RATE_LIMITED', 'Too many messages, wait a minute');
        }
        (db.messageSendLog[user.id] ??= []).push(Date.now());
        const m = post(c, user.id, text);
        scheduleReply(c, user.id);
        const result = { status: 201, body: { id: m.id, at: m.at } };
        if (scope) {
          db.idempotency[scope] = result;
        }
        return result;
      }),
    { onErrorScenario: () => problem(429, 'RATE_LIMITED', 'Too many messages, wait a minute') },
  );
}

function contactsFor(student: SeedStudent, threads: SeedConversation[]): StartableContact[] {
  const taken = new Set(threads.map(c => c.teacherUserId));
  return teachersOfClass(student.classId)
    .filter(t => !taken.has(t.teacherId))
    .map(t => ({ userId: t.teacherId, name: staffShortName(t.teacherId), subject: subjectName(t.subjectCode), subjectCode: t.subjectCode }));
}

function markRead(user: SeedUser, c: SeedConversation): void {
  const last = c.messages[c.messages.length - 1];
  const hadUnread = unreadFor(user.id, c) > 0;
  if (!last || (c.readAt[user.id] ?? '') >= last.at) {
    return;
  }
  c.readAt[user.id] = last.at;
  mockHub.emitTo(membersOf(c), 'ConversationRead', { conversationId: c.id, readerUserId: user.id, readAt: last.at });
  if (hadUnread) {
    mockHub.emitTo([user.id], 'BadgesChanged', { reason: 'read', conversationId: c.id });
  }
}
