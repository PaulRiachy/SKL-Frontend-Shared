# 6n. Class materials and library (Combined Spec v2.0 §6n)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` §6 (rules verbatim). Registry keys are our proposal for `src/api/endpoints.ts` (API-LAYER §1). The PDF is the authority.
Paths are relative to /api/v1. Full request/response examples: see spec-screens.md (screen #NN).

| # | Registry key | Method | Path | Roles | Tag | Request → response · rules | Screens |
|---|---|---|---|---|---|---|---|
| 79 | materials.forStudent | GET | /students/{studentId}/materials?view=&subjectId=&before= | S P | CHANGED | view = lessons\|revision\|textbooks . lessons: {missed: [{date, reason, lessons[]}], availableSubjects[], groups:[{lessonId, date, period, subject, teacher, lesson, absent, items[]}], nextBefore} (20 lessons per page). revision: groups by subject. textbooks: items. Item: {materialId, fileId?, title, kind: boardPhoto\|pdf\|slides\|video\|link, category: lesson\|pastPaper\|summary\|studyResource\|textbook, contentType, sizeBytes, pages?, durationSec?, url? (link), isNew} . isNew is per viewer (a parent's views are separate from the student's). | #27 |
| 80 | materials.markViewed | POST | /materials/{materialId}/views | S P T | | 204, idempotent ( ON CONFLICT DO NOTHING ). Sent on open (video: on play; link: on tap; offline copy: when back online). Only student views count for "Seen by"; teacher previews are not sent. | #28 |
| 81 | materials.forClass | GET | /classes/{classId}/materials | T | | {items:[{id, title, kind, section, lessonId, date, period, fileId?, url?, hidden, seenCount, totalStudents}]} . All three sections at once; tabs filter on the phone. | #27 |
| 82 | materials.create | POST | /materials | T | CHANGED | {classId, date, period, section: lesson\|revision\|textbook, kind, category?, title, fileId? \| url?, notify} → 201. Used by Lesson log and Class materials. JSON with a fileId (no multipart). | #67 |
| 83 | materials.update | PATCH | /materials/{materialId} | T | | Any of {title, section, hidden} (rename, move to Revision, hide/show). | #68 |
| 84 | materials.remove | DELETE | /materials/{materialId} | T | | 204. Students and parents lose access. | #68 |
| 85 | materials.views | GET | /materials/{materialId}/views | T | CHANGED | Seen by: {seenCount, totalStudents, students:[{studentId, name, seen, firstSeenAt}]} . | #69 |
| 86 | library.forStudent | GET | /students/{studentId}/library | S | | {digital:[{bookId, title, author, fileId}]} . Digital books only in v1; no loans or renewals. | #29 |
