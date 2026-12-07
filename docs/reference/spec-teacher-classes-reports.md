# 6s. Teacher classes and reports (Combined Spec v2.0 §6s)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` §6 (rules verbatim). Registry keys are our proposal for `src/api/endpoints.ts` (API-LAYER §1). The PDF is the authority.
Paths are relative to /api/v1. Full request/response examples: see spec-screens.md (screen #NN).

| # | Registry key | Method | Path | Roles | Tag | Request → response · rules | Screens |
|---|---|---|---|---|---|---|---|
| 107 | teacherClasses.list | GET | /teachers/me/classes?filter=&termId= | T | CHANGED | filter = today\|all\|{gradeCode} . {termLabel, totalAssigned, classes:[{classId, subjectCode, subjectName, group, gradeCode, room, nextTime, nextPeriod, studentsCount, isHomeroom, publishedAssessments, classAvg, mention}]} . The gradebook class list is merged in here. | #48 |
| 108 | teacherClasses.detail | GET | /classes/{classId}?date= | T | | {…, stats:{classAvg, attendanceRate, assignmentsCount}, students:[{studentId, fullName, rollNumber, todayAttendance}]} . The roster is also used by New conduct note and the reminder pickers. | #49 |
| 109 | reports.teacher | GET | /teachers/me/reports?termId=&classId= | T | | {attendanceByClass[], gradeDistribution[], studentPerformance:[{studentId, fullName, average, mention, rank}]} . | #79 |
| 110 | reports.export | GET | /teachers/me/reports/export?termId=&classId= | T | CHANGED | → {url, expiresAt, name} (PDF link). | #79 |
