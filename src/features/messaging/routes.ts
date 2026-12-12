// #09 Chat is a detail route of the `messages` drawer key (createRoleDrawer `{ root, details }`).
export const CHAT_ROUTE = 'messages.chat';

export interface ChatContact {
  userId: string;
  name: string;
  /** Subject or class line under the name. */
  detail: string;
  subjectCode: string | null;
}

export interface ChatRouteParams {
  /** null = no thread yet: the first send starts it (#25). */
  conversationId: string | null;
  contact: ChatContact;
  /** Parents and teachers: the student the thread is about. */
  studentId?: string;
}
