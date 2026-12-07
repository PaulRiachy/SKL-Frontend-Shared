# 6c. Home (Combined Spec v2.0 §6c)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` §6 (rules verbatim). Registry keys are our proposal for `src/api/endpoints.ts` (API-LAYER §1). The PDF is the authority.
Paths are relative to /api/v1. Full request/response examples: see spec-screens.md (screen #NN).

| # | Registry key | Method | Path | Roles | Tag | Request → response · rules | Screens |
|---|---|---|---|---|---|---|---|
| 15 | home.student | GET | /students/{studentId}/home | S P | CHANGED | S: {student, termAverage, homeworkDue, nextExam, cards: [newMaterials, agenda, attendance, positiveNote]} . P adds kpis{attendancePct, termAverage} , forChild[] (NEXT_EXAM, AGENDA_UNSIGNED, CLASS_MATERIALS, MISSING_HOMEWORK, PERMISSION_SLIP, MEETING, UNREAD_NOTIFICATIONS), recentActivity[] , feesSummary . Stored numbers only, one SQL round trip. "Now" and "Rest of today" come from the timetable query. | #04 |
| 16 | home.teacher | GET | /teachers/me/home?date= | T | | {termLabel, teacher, kpis:{classesToday, totalStudents, toGrade, newMessages}, todaysClasses[{classId, period, time, room, studentsCount, attendanceSubmitted}], needsAttention[{type, title, classId}]} . | #04 |
