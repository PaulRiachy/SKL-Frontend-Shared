# 6f. Messaging (teachers ↔ students and parents only) (Combined Spec v2.0 §6f)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` §6 (rules verbatim). Registry keys are our proposal for `src/api/endpoints.ts` (API-LAYER §1). The PDF is the authority.
Paths are relative to /api/v1. Full request/response examples: see spec-screens.md (screen #NN).

| # | Registry key | Method | Path | Roles | Tag | Request → response · rules | Screens |
|---|---|---|---|---|---|---|---|
| 24 | messaging.conversations | GET | /conversations?studentId=&page= | S P T | CHANGED | {items:[{conversationId, with:{userId, name, role, detail}, about?:{studentId, name, className}, last: {text, at, isMine}, unread}], canStart:[{userId, name, subject}], total} . P: filtered to the active child, with that child's teachers who have no thread in canStart . T: all their threads (students and parents). | #08 |
| 25 | messaging.startConversation | POST | /conversations | S P T | | {withUserId, studentId?, text} → 201 {conversationId} (returns the existing one if found). S → a teacher of their class. P → a teacher of the child ( studentId required). T → a student of their class or a linked parent ( studentId required). Otherwise 403. | #08 |
| 26 | messaging.messages | GET | /conversations/{id}/messages?before=&after=&limit= | participant | | {items:[{id, from:{userId, name}, isMine, text, at}], nextBefore} . Opening the thread sets last_read_at and emits ConversationRead . | #09 |
| 27 | messaging.send | POST | /conversations/{id}/messages | participant | | Header Idempotency-Key ; {text} (1–2000 chars) → 201 {id, at} . Stored, then broadcast over SignalR, then pushed to members who are offline. 429 above 30 per minute. | #09 |

SignalR: /hubs/chat , one group per conversation. Events: ReceiveMessage , ConversationRead , BadgesChanged .
