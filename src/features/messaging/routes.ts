// #09 Chat is a detail route of the `messages` drawer key (createRoleDrawer `{ root, details }`).
export const CHAT_ROUTE = 'messages.chat';

export interface ChatContact {
  userId: string;
  name: string;
  /** Subject or class line under the name. */
  detail: string;
  subjectCode?: string | null;
}

/** Params of #08 (the `messages` root): opens the chat with this teacher, an existing thread or a new one (C24). */
export interface MessagesRouteParams {
  teacherUserId?: string;
}

export interface ChatRouteParams {
  /** null = no thread yet: the first send starts it (#25). */
  conversationId: string | null;
  contact: ChatContact;
  /** Parents and teachers: the student the thread is about. */
  studentId?: string;
}
