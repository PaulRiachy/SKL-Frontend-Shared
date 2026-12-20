// §6f Messaging (docs/reference/spec-messaging.md #24–#27, spec-screens.md #08/#09).
// Teachers ↔ students and parents only (no office channels in v1). Live updates come over the
// SignalR hub /hubs/chat (api/signalr.ts). Empty values are null, never omitted (ADR-027).
import type { IsoInstant, Uuid } from './common';

export type ConversationPartyRole = 'teacher' | 'student' | 'parent';

export interface ConversationParty {
  userId: Uuid;
  /** Server label ("Ms. Khoury"): shown as-is. */
  name: string;
  role: ConversationPartyRole;
  /** Server label: the teacher's subject ("Mathematics"), or a student's/parent's class line. */
  detail: string;
  /** Teachers: the subject code that colours the avatar (not in the spec example: ours, ADR-028). null otherwise. */
  subjectCode?: string | null;
}

/** The student a thread is about. Teachers and parents get it; students get it too (themselves). */
export interface ConversationAbout {
  studentId: Uuid;
  name: string;
  /** Not in the #08 example: null when the server leaves it out (ADR-028). */
  className?: string | null;
}

export interface ConversationLast {
  text: string;
  at: IsoInstant;
  isMine: boolean;
}

export interface ConversationSummary {
  conversationId: Uuid;
  with: ConversationParty;
  about?: ConversationAbout | null;
  /** null only for a thread with no messages yet (ADR-028). */
  last?: ConversationLast | null;
  unread: number;
}

/** A person the caller may start a thread with and has none yet. */
export interface StartableContact {
  userId: Uuid;
  name: string;
  /** Server label ("Arabic"). */
  subject: string;
  /** Colours the avatar (ours, ADR-028). */
  subjectCode?: string | null;
}

/** GET /conversations?studentId=&page= */
export interface ConversationsPage {
  /** Newest activity first. */
  items: ConversationSummary[];
  canStart: StartableContact[];
  total: number;
}

export interface ConversationsQuery {
  /** Parents: the active child (required). Students and teachers leave it out. */
  studentId?: Uuid;
  page?: number;
}

/** POST /conversations */
export interface StartConversationRequest {
  withUserId: Uuid;
  /** Required for parents and teachers. */
  studentId?: Uuid;
  /** The first message (1–2000 characters). */
  text: string;
}

/** 201: the new thread, or the existing one with that person. */
export interface StartConversationResponse {
  conversationId: Uuid;
}

export interface ChatMessageSender {
  userId: Uuid;
  name: string;
}

export interface ChatMessage {
  id: Uuid;
  from: ChatMessageSender;
  isMine: boolean;
  text: string;
  at: IsoInstant;
}

/** GET /conversations/{id}/messages?before=&after=&limit= */
export interface MessagesPage {
  /** Oldest first once through `oldestFirst()` (the backend sends newest first). */
  items: ChatMessage[];
  /** Cursor for older messages: null at the start of the thread. */
  nextBefore?: string | null;
}

export interface MessagesQuery {
  /** Older than this cursor (the previous page's `nextBefore`). */
  before?: string;
  /** Newer than this message time (catch-up after a reconnect). */
  after?: IsoInstant;
  /** Default 50. */
  limit?: number;
}

/** POST /conversations/{id}/messages (Idempotency-Key header). */
export interface SendMessageRequest {
  text: string;
}

export interface SendMessageResponse {
  id: Uuid;
  at: IsoInstant;
}

/** Spec #27: 1–2000 characters. */
export const MESSAGE_MAX_LENGTH = 2000;
/** Spec #27: 429 above 30 per minute. */
export const MESSAGE_RATE_PER_MINUTE = 30;

// ---- SignalR /hubs/chat payloads (assumed shapes, ADR-028) ----------------------------------------

/** Flat, as the backend sends it (API-DRIFT §9 C51): no `message` wrapper and no `isMine`. */
export interface ReceiveMessageEvent {
  conversationId: Uuid;
  id: Uuid;
  from: ChatMessageSender;
  text: string;
  at: IsoInstant;
}

export interface ConversationReadEvent {
  conversationId: Uuid;
  readerUserId: Uuid;
  readAt: IsoInstant;
}

export interface BadgesChangedEvent {
  reason?: string;
  conversationId?: Uuid;
  notificationId?: Uuid;
}

export interface ChatHubEvents {
  ReceiveMessage: ReceiveMessageEvent;
  ConversationRead: ConversationReadEvent;
  BadgesChanged: BadgesChangedEvent;
}

export type ChatHubEventName = keyof ChatHubEvents;
