# 6l. Attendance (Combined Spec v2.0 §6l)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` §6 (rules verbatim). Registry keys are our proposal for `src/api/endpoints.ts` (API-LAYER §1). The PDF is the authority.
Paths are relative to /api/v1. Full request/response examples: see spec-screens.md (screen #NN).

| # | Registry key | Method | Path | Roles | Tag | Request → response · rules | Screens |
|---|---|---|---|---|---|---|---|
| 68 | attendance.forStudent | GET | /students/{studentId}/attendance?termId= | S P T | | {daysAttended, schoolDays, rate, late, absent, excused, pendingAlerts? (P):[{attendanceRecordId, date, status, period, subject, minutesLate, excuseStatus}], days: [{date, status, note?}]} . | #25 |
| 69 | attendance.rollCall | GET | /classes/{classId}/attendance?date=&period= | T | | {alreadySubmitted, entries:[{studentId, fullName, rollNumber, status: present\|late\|absent\|null}]} . | #50 |
| 70 | attendance.saveRollCall | PUT | /classes/{classId}/attendance?date=&period= | T | NEW | {entries:[{studentId, status, minutesLate?}]} → 200. Saves roll call (the teacher spec could read it but had no save). Absent and late trigger the parent attendance alert. 422 for a future period. | #50 |
| 71 | attendance.excuse | POST | /attendance-records/{id}/excuse | P | CHANGED | {reasonCode?: trafficTransportDelay\|medicalAppointment\|familyReason, note?, fileId?} (at least one; note ≤ 500) → {excuseStatus: submitted} . Can be sent again while pending; 409 EXCUSE_ALREADY_REVIEWED . | #26 |

Teachers take roll call per period ( attendance_records : student, date, period, status). The day status is derived: absent = absent in every period; late = late in the first period; excused = an absence or late arrival the office accepted. Rate = (present + late) / school days.
