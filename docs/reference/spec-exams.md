# 6k. Exam timetable, invigilation and teacher exams (Combined Spec v2.0 §6k)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` §6 (rules verbatim). Registry keys are our proposal for `src/api/endpoints.ts` (API-LAYER §1). The PDF is the authority.
Paths are relative to /api/v1. Full request/response examples: see spec-screens.md (screen #NN).

| # | Registry key | Method | Path | Roles | Tag | Request → response · rules | Screens |
|---|---|---|---|---|---|---|---|
| 56 | exams.timetable | GET | /exam-timetable?studentId=&termId= | S P T | CHANGED | S/P: {session, from, to, nextExam, items: [{examSessionItemId, subject, date, start, end, room, seat, syllabus}], completed:[{name, date, result, outOf20}], rules:[{title, description}], official: [{name, month}], note?} . T: {items:[{id, subject, date, start, end, classes[], room, isInvigilator}]} . "Add to calendar" and "Remind me" are local. | #19 |
| 57 | invigilation.mine | GET | /teachers/me/invigilations?termId= | T | | {paperTasks:[{examSessionItemId, title, dueDate, status, reviewer}], duties:[{dutyId, date, start, end, exam, room, coInvigilator, swap?}]} . | #72 |
| 58 | exams.uploadPaper | POST | /exam-timetable/{itemId}/paper | T (author) | CHANGED | {paperFileId, answerKeyFileId} (PDF, uploaded through /files ) → 201 {status: awaitingReview} . 409 already submitted. | #73 |
| 59 | invigilation.swapCandidates | GET | /invigilations/{dutyId}/swap-candidates | T | | {items:[{teacherId, name}]} . | #74 |
| 60 | invigilation.requestSwap | POST | /invigilations/{dutyId}/swap-requests | T | | {replacementTeacherId, reason} → 201 {id, status: pending, colleagueApproval, coordinatorApproval} . | #74 |
| 61 | invigilation.updateSwap | PUT | /swap-requests/{id} | T (owner) | | {replacementTeacherId, reason} ; pending only; resets both approvals. | #74 |
| 62 | exams.list | GET | /exams?termId= | T | | {items:[{id, className, title, type: mcq\|essay\|mixed, questionCount, status: draft\|published\|graded, date}]} . | #75 |
| 63 | exams.create | POST | /exams | T | | {classId, title, type, questionCount, termId, date?, fileIds?[]} → 201 draft. The exam document is uploaded through /files (purpose examPaper ). | #76 |
| 64 | exams.detail | GET | /exams/{id} | T | | {…, gradingMode: auto\|manual\|autoAndManual, files[]} . | #77 |
| 65 | exams.publish | POST | /exams/{id}/publish | T | | Submits the exam to the administration; it then shows in the CMS. 409 not draft; 422 missing questions or answer key. | #77 |
| 66 | exams.autoGrade | POST | /exams/{id}/auto-grade | T | | MCQ only; marks from stored answers → {status: graded} . See open item O-1. | #78 |
| 67 | exams.submissions | GET | /exams/{id}/submissions | T | | {submissions:[{id, studentId, status, answers: [{questionId, answer, maxScore, score}]}]} . See open item O-1. | #78 |

Rows 62–67 are in a separate sub-table titled: "Teacher exams module (kept: 7 actions, uploaded by teachers and seen by the administration)".

The 7th action, "View results", opens GET /classes/{classId}/gradebook (6i), where the exam appears as an assessment with source: exam .
