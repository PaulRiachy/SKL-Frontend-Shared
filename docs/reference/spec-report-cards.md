# 6j. Report cards (Combined Spec v2.0 §6j)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` §6 (rules verbatim). Registry keys are our proposal for `src/api/endpoints.ts` (API-LAYER §1). The PDF is the authority.
Paths are relative to /api/v1. Full request/response examples: see spec-screens.md (screen #NN).

| # | Registry key | Method | Path | Roles | Tag | Request → response · rules | Screens |
|---|---|---|---|---|---|---|---|
| 49 | reportCards.forStudent | GET | /students/{studentId}/report-cards | S P | | {current:{termId, term, locked, releaseOn}, items: [{reportCardId, term, year, class, average, mention, rank?, classSize?, conduct, acknowledged? (P), acknowledgedBy?, acknowledgedAt?}]} . "Notify me" = a local notification on the phone. | #16 |
| 50 | reportCards.detail | GET | /report-cards/{reportCardId} | S P T | CHANGED | S/P: the released snapshot {school, student, term, year, class, version, subjects:[{name, teacher, mark, classAverage, comment}], generalAverage, rank?, classSize?, mention, attendance, conduct, effort, homeroom:{name, comment}, coordinator, coordinatorApproved, acknowledged? (P)} . T: the working bulletin with status , isHomeroom , attendance numbers, subjects[].counted , subjectComment , homeroomComment . | #17 |
| 51 | reportCards.pdf | GET | /report-cards/{reportCardId}/pdf | S P T | CHANGED | → {url, expiresAt, name, sizeBytes} . S/P: official PDF after release. T: a draft-watermarked PDF until approval (this replaces the teacher preview-pdf ). 503 if rendering timed out; retry. | #17 |
| 52 | reportCards.acknowledge | POST | /report-cards/{reportCardId}/acknowledge | P | | {signerName, confirmedRead: true} → {acknowledged, acknowledgedBy, acknowledgedAt} . 409 already acknowledged; 422 not released. | #18 |
| 53 | reportCards.forClass | GET | /classes/{classId}/report-cards?termId= | T | | Checklist {isHomeroom, commentsDueAt, releaseAt, summary: {draft, commented, submitted, approved, total}, students:[{reportCardId, studentId, fullName, generalAvg, rank, classSize, mention, status}]} . | #56 |
| 54 | reportCards.updateComments | PATCH | /report-cards/{reportCardId}/comments | T H | CHANGED | {subjectId, subjectComment?, homeroomComment?, conduct?, effort?} . homeroomComment , conduct and effort are homeroom only (403 otherwise). 409 once submitted or approved. Conduct/effort were added because no source let the homeroom teacher set the term conduct grade. | #57 |
| 55 | reportCards.submit | POST | /report-cards/{reportCardId}/submit | T H | CHANGED | No body (the comments are already saved). → {status: submitted, submittedAt, coordinatorNotified} . 422 blank comment or a subject without published marks; 409 already submitted. | #57 |

Workflow: draft → commented → submitted (teacher) → approved (coordinator, CMS) → released on the release date. A released card is frozen as jsonb in report_cards.snapshot ; a correction issues version 2. Before release, students and parents get 403 REPORT_CARD_LOCKED ; there is no preview. Two PDFs per version: with rank (parents, teachers) and without rank (students when the setting is off), stored under reportCardId + version + rank\|norank .
