# 6h. Homework (Combined Spec v2.0 §6h)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` §6 (rules verbatim). Registry keys are our proposal for `src/api/endpoints.ts` (API-LAYER §1). The PDF is the authority.
Paths are relative to /api/v1. Full request/response examples: see spec-screens.md (screen #NN).

| # | Registry key | Method | Path | Roles | Tag | Request → response · rules | Screens |
|---|---|---|---|---|---|---|---|
| 30 | homework.forStudent | GET | /students/{studentId}/homework?termId= | S P | | {counts:{todo, missing, submitted, marked}, items: [{homeworkId, title, subject, teacher, teacherUserId, dueAt, status, submittedAt?, late?, score?, maxScore?, feedback?, feedbackBy?, reminderSentAt?, redo?:{reason, at}}]} . Load the term once; the chips filter on the phone. Status is calculated in one SQL CASE: none + past due → missing; none → todo; submitted; marked. | #12 |
| 31 | homework.detail | GET | /homework/{homeworkId}?studentId= | S P T | CHANGED | S/P: one homework with instructions , the student's submission , mark and feedback (P passes studentId ). T: {…, totalStudents, submittedCount, lateCount, notSubmittedCount, markedCount, students:[{studentId, fullName, submissionId?, status, late, mark}]} . Opened from Homework, Home, Agenda and push. | #13, #60 |
| 32 | homework.forClass | GET | /classes/{classId}/homework | T | | {items:[{id, title, dueDate, maxMark, submittedCount, markedCount, totalStudents}]} . | #58 |
| 33 | homework.create | POST | /homework | T | | {classId, title, instructions, dueDate, maxMark} → 201. Also called after "Log lesson" when "also create homework" is on (default due date = 3 school days later, worked out on the phone). | #59 |
| 34 | homework.handIn | POST | /homework/{homeworkId}/submissions | S | | Header Idempotency-Key ; {fileIds:[…]} → 201 {submissionId, status: submitted, late, submittedAt} . One hand-in: 409 ALREADY_SUBMITTED . Late is accepted and flagged, and the teacher is pushed. Unique (homework_id, student_id) WHERE archived_at IS NULL . | #13 |
| 35 | homework.studentSubmission | GET | /homework/{homeworkId}/students/{studentId} | T | | One student's row: {submissionId?, status, late, maxMark, mark, feedback, files:[{fileId, name, contentType}], history:[archived hand-ins]} . Files open through /files/{id} . | #61 |
| 36 | homework.review | PUT | /submissions/{submissionId}/review | T | | {mark, feedback} (0..max, decimals allowed) → {status: marked, returnedAt} . Can be updated later. Student and parent are notified. | #61 |
| 37 | homework.requestRedo | POST | /submissions/{submissionId}/redo | T | NEW | {reason} → 200. Archives the hand-in ( archived_at , kept in history), so the student status goes back to todo or missing with redo.reason . The student and parents are notified. The student can hand in once more. | #61 |
| 38 | homework.remind | POST | /homework/{homeworkId}/reminders | T | | {studentIds?, notifyStudent, notifyParent} (omit studentIds = everyone pending) → 202 {studentCount} . Sets reminderSentAt , which shows as "Reminder sent to your parent". 409 none pending, 429 limit. | #60 |

Note: §5.4 screen 12 tags GET /students/{studentId}/homework as CHANGED; §6h shows no tag.
