# 6i. Grades and gradebook (Combined Spec v2.0 §6i)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` §6 (rules verbatim). Registry keys are our proposal for `src/api/endpoints.ts` (API-LAYER §1). The PDF is the authority.
Paths are relative to /api/v1. Full request/response examples: see spec-screens.md (screen #NN).

| # | Registry key | Method | Path | Roles | Tag | Request → response · rules | Screens |
|---|---|---|---|---|---|---|---|
| 39 | grades.forStudent | GET | /students/{studentId}/grades?termId= | S P T | | {generalAverage, mention, rank?, classSize?, deltaFromLastTerm, trend[], subjects:[{subjectId, name, code, teacher, average, mention, marks, coefficient}]} . Rank is omitted for S when the setting is off. | #14 |
| 40 | grades.subject | GET | /students/{studentId}/grades/{subjectId}?termId= | S P T | | {subject, teacher, average, mention, assessments: [{assessmentId, name, type, weightPct, date, score, max, outOf20}]} . Published only. | #15 |
| 41 | gradebook.forClass | GET | /classes/{classId}/gradebook?termId= | T | | {isTermLocked, classAvg, mention, publishedCount, totalCount, assessments:[{id, title, type, maxScore, weightPct, status: draft\|published, avg, source: manual\|exam}], students:[{studentId, fullName, termAvg, mention, breakdown[]}]} . Both tabs and the student breakdown sheet use this one response. | #51 |
| 42 | gradebook.createAssessment | POST | /classes/{classId}/assessments | T | | {title, type: quiz\|test\|homework\|project\|exam, termId, maxScore, weightPct} → 201 draft. 409 term locked or duplicate title; 422 total weight > 100%. | #53 |
| 43 | gradebook.assessment | GET | /assessments/{id} | T | | {…, classAverage, gradedCount, totalStudents, scores: [{studentId, fullName, score, isAbsent, feedback}]} . | #54 |
| 44 | gradebook.updateAssessment | PATCH | /assessments/{id} | T | | Any of {title, type, termId, maxScore, weightPct} . 422 if max is below an existing score or weight > 100%; 409 locked. | #53 |
| 45 | gradebook.deleteAssessment | DELETE | /assessments/{id} | T | | 204. Drafts only (409 otherwise). | #53 |
| 46 | gradebook.setScore | PUT | /assessments/{id}/scores/{studentId} | T | | {score, isAbsent, feedback} → {updatedAssessmentAvg, updatedStudentTermAvg, mention} . 422 out of range; 409 locked or concurrent edit (xmin). | #55 |
| 47 | gradebook.publish | POST | /assessments/{id}/publish | T | | {publish: true\|false} → {status, publishedAt, notificationsQueued} . 422 no scores; 409 report cards locked. Publishing triggers the averages job and "Grades posted" pushes. | #54 |
| 48 | gradebook.export | GET | /assessments/{id}/export?format=csv | T | CHANGED | → {url, expiresAt, name} (pre-signed CSV link, no streamed bytes). | #54 |

Averages are stored, not calculated per request. On publish (or a score change on published work) a job recomputes subject_term_averages (weighted by weightPct , out of 20, published only) and term_averages (coefficientweighted), plus rank with RANK() OVER (PARTITION BY class_id, term_id ORDER BY average DESC) . Mentions (from a table): ≥16 Excellent, ≥14 Very good, ≥12 Good, ≥10 Pass, <10 Below pass. An empty score = not marked; absent ≠ 0.
