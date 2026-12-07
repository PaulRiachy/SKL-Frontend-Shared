# 6o. Conduct notes (Combined Spec v2.0 §6o)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` §6 (rules verbatim). Registry keys are our proposal for `src/api/endpoints.ts` (API-LAYER §1). The PDF is the authority.
Paths are relative to /api/v1. Full request/response examples: see spec-screens.md (screen #NN).

| # | Registry key | Method | Path | Roles | Tag | Request → response · rules | Screens |
|---|---|---|---|---|---|---|---|
| 87 | conduct.forStudent | GET | /students/{studentId}/conduct-notes?termId= | S P | | {term, grade, gradeBy, summary:{positive, concern, warning}, items:[{id, type, category, text, by:{name, role}, date, parentNotified, acknowledged? (P), replySent? (P)}]} . The summary covers the whole term; chips filter on the phone. Feeds the Home "positive note" card and the agenda remarks. | #20 |
| 88 | conduct.forClass | GET | /conduct-notes?classId=&termId= | T | | The teacher's own notes, plus all staff notes for homeroom students. Same item shape plus studentId, studentName, acknowledged, replySent . | #70 |
| 89 | conduct.create | POST | /conduct-notes | T | | {studentId, type: positive\|concern\|warning\|detention, category, text, notifyParent} → 201. notifyParent defaults to off for positive and on for the others. | #71 |
| 90 | conduct.acknowledge | POST | /conduct-notes/{id}/acknowledge | P | | 204, idempotent. 400 for a positive note. | #20 |
| 91 | conduct.reply | POST | /conduct-notes/{id}/reply | P | | {text} (1–1000) → 201 {conversationId, messageId} . Posts into the conversation with the author about this child and acknowledges the note. Only offered when the author is a teacher (no office chats in v1). | #21 |

Note: §5.4 screens 70 and 71 tag GET /conduct-notes?classId=&termId= and POST /conduct-notes as CHANGED; §6o shows no tags.
