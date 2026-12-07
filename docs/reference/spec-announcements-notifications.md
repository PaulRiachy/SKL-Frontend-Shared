# 6e. Announcements and notifications (Combined Spec v2.0 §6e)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` §6 (rules verbatim). Registry keys are our proposal for `src/api/endpoints.ts` (API-LAYER §1). The PDF is the authority.
Paths are relative to /api/v1. Full request/response examples: see spec-screens.md (screen #NN).

| # | Registry key | Method | Path | Roles | Tag | Request → response · rules | Screens |
|---|---|---|---|---|---|---|---|
| 19 | announcements.list | GET | /announcements?studentId=&mine=&page=&pageSize= | S P T | CHANGED | {items:[{id, by:{name, detail}, scope: school\|class, audienceLabel, tag?, badge?{label, tone}, isHighlighted, title, body, attachments[{fileId, name}], cta?{label, targetScreen}, status: published\|scheduled, at}], total} . S: school + own class. P: union over all children. T: school + their classes; mine=true = "Sent by me", scheduled posts included. Published only for S/P. | #10 |
| 20 | announcements.create | POST | /announcements | T | CHANGED | {title, body, audience:{classIds[], includeStudents, includeParents}, attachmentFileIds[], scheduledAt?} → 201 {id, status, recipientCount, publishedAt} . 403 when the audience includes a class not assigned. Files are uploaded first (PDF/JPG/PNG). | #11 |
| 21 | notifications.list | GET | /notifications?page=&pageSize= | S P T | | {unread, items:[{id, type, title, text, studentId?, studentFirstName?, target:{screen, params}, read, at}], hasMore} . One row per recipient, written when the push is sent. | #05 |
| 22 | notifications.markRead | POST | /notifications/{id}/read | S P T | | 204, idempotent. P: the app switches child when studentId is not the active child. | #05 |
| 23 | notifications.markAllRead | POST | /notifications/read-all | S P T | | 204. Invalidate the notifications and badges queries. | #05 |
